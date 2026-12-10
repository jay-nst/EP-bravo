// src/app/api/pulse/agent/route.ts
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { runAgent } from '@/lib/pulse/agent/scenarios';
import { encodeEvent } from '@/lib/pulse/agent/sse';
import type { AgentRequest } from '@/types/pulse';

export const dynamic = 'force-dynamic';

function validSelected(v: unknown): AgentRequest['context']['selected'] {
  if (!v || typeof v !== 'object') return undefined;
  const { lng, lat, title } = v as Record<string, unknown>;
  if (typeof lng !== 'number' || typeof lat !== 'number' || typeof title !== 'string') return undefined;
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) return undefined;
  return { lng, lat, title: title.slice(0, 200) };
}

function clientIp(request: Request): string {
  // 프록시가 덮어쓰지 않으면 이 헤더는 클라이언트가 마음대로 바꿀 수 있다
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`pulse-agent:${clientIp(request)}`, RATE_LIMITS.chat);
  if (!limit.allowed) {
    return Response.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 429 });
  }

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }
  const body = parsed as Partial<AgentRequest>;
  if (typeof body.message !== 'string' || body.message.trim() === '') {
    return Response.json({ error: '질문을 입력해 주세요.' }, { status: 400 });
  }

  const agentReq: AgentRequest = {
    message: body.message.slice(0, 500),
    context: {
      selectedId: typeof body.context?.selectedId === 'string' ? body.context.selectedId.slice(0, 100) : null,
      selected: validSelected(body.context?.selected),
    },
  };

  const encoder = new TextEncoder();
  let closed = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      await runAgent(agentReq, (e) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeEvent(e)));
        } catch {
          closed = true;
        }
      });
      if (!closed) controller.close();
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    },
  });
}

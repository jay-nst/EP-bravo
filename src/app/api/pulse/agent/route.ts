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
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`pulse-agent:${clientIp(request)}`, RATE_LIMITS.chat);
  if (!limit.allowed) {
    return Response.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 429 });
  }

  let body: Partial<AgentRequest>;
  try {
    body = (await request.json()) as Partial<AgentRequest>;
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }
  if (typeof body.message !== 'string' || body.message.trim() === '') {
    return Response.json({ error: '질문을 입력해 주세요.' }, { status: 400 });
  }

  const agentReq: AgentRequest = {
    message: body.message.slice(0, 500),
    context: {
      selectedId: body.context?.selectedId ?? null,
      selected: validSelected(body.context?.selected),
    },
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      await runAgent(agentReq, (e) => controller.enqueue(encoder.encode(encodeEvent(e))));
      controller.close();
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

// src/app/api/pulse/agent/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { parseSseBuffer } from '@/lib/pulse/agent/sse';

function req(body: unknown, ip = '10.0.0.1') {
  return new Request('http://localhost/api/pulse/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

describe('POST /api/pulse/agent', () => {
  it('SSE 로 흘리고 done 으로 끝난다', async () => {
    const res = await POST(req({ message: '안녕하세요', context: { selectedId: null } }));
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const text = await res.text();
    const { events } = parseSseBuffer(text);
    expect(events.at(-1)).toEqual({ type: 'done' });
  }, 20_000);

  it('message 가 없으면 400', async () => {
    const res = await POST(req({ context: { selectedId: null } }, '10.0.0.2'));
    expect(res.status).toBe(400);
  });

  it('body 가 null 이면 400', async () => {
    const res = await POST(req(null, '10.0.0.4'));
    expect(res.status).toBe(400);
  });

  it('selectedId 가 문자열이 아니면 null 로 보고 계속 진행', async () => {
    const res = await POST(req({ message: '안녕하세요', context: { selectedId: { a: 1 } } }, '10.0.0.5'));
    expect(res.status).toBe(200);
    const { events } = parseSseBuffer(await res.text());
    expect(events.at(-1)).toEqual({ type: 'done' });
  }, 20_000);

  it('분당 10회를 넘으면 429', async () => {
    let last = 200;
    for (let i = 0; i < 11; i++) {
      const r = await POST(req({ context: { selectedId: null } }, '10.0.0.3'));
      last = r.status;
    }
    expect(last).toBe(429);
  });
});

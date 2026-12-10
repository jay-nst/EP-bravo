// src/lib/pulse/agent/sse.test.ts
import { describe, it, expect } from 'vitest';
import { encodeEvent, parseSseBuffer } from './sse';

describe('sse', () => {
  it('인코딩·파싱 왕복', () => {
    const buf = encodeEvent({ type: 'text', delta: '안녕' }) + encodeEvent({ type: 'done' });
    const { events, rest } = parseSseBuffer(buf);
    expect(events).toEqual([{ type: 'text', delta: '안녕' }, { type: 'done' }]);
    expect(rest).toBe('');
  });
  it('잘린 조각은 rest 로 남긴다', () => {
    const full = encodeEvent({ type: 'text', delta: 'abc' });
    const { events, rest } = parseSseBuffer(full.slice(0, 10));
    expect(events).toEqual([]);
    expect(rest).toBe(full.slice(0, 10));
  });
});

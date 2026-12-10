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
  it('두 번째 이벤트 중간에서 잘리면 첫 이벤트만 꺼내고 나머지는 rest', () => {
    const a = encodeEvent({ type: 'text', delta: '하나' });
    const b = encodeEvent({ type: 'text', delta: '둘' });
    const { events, rest } = parseSseBuffer(a + b.slice(0, 12));
    expect(events).toEqual([{ type: 'text', delta: '하나' }]);
    expect(rest).toBe(b.slice(0, 12));
  });
  it('한글 중간에서 잘린 바이트도 stream 디코딩 후에는 rest 로 이어 붙는다', () => {
    const bytes = new TextEncoder().encode(encodeEvent({ type: 'text', delta: '안녕' }));
    const cut = bytes.findIndex((b) => b >= 0x80) + 1; // 첫 한글의 첫 바이트 뒤
    const dec = new TextDecoder();
    const first = parseSseBuffer(dec.decode(bytes.slice(0, cut), { stream: true }));
    expect(first.events).toEqual([]);
    const second = parseSseBuffer(first.rest + dec.decode(bytes.slice(cut), { stream: true }));
    expect(second.events).toEqual([{ type: 'text', delta: '안녕' }]);
    expect(second.rest).toBe('');
  });
});

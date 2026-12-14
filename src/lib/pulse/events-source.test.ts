// src/lib/pulse/events-source.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadEvents, __resetEventsCache } from './events-source';
import usgsFixture from './__fixtures__/usgs-4.5_week.json';
import eonetFixture from './__fixtures__/eonet-open.json';

// 픽스처는 작은 지진뿐이라 앞의 2건만 규모 7 이상으로 바꿔 쓴다
const usgsBig = { ...usgsFixture, features: usgsFixture.features.map((f, i) => (i < 2 ? { ...f, properties: { ...f.properties, mag: 7.1 } } : f)) };

function okJson(body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
}

describe('loadEvents', () => {
  beforeEach(() => __resetEventsCache());
  afterEach(() => vi.unstubAllGlobals());

  it('두 출처를 합치고, 지진은 규모 7 이상만', async () => {
    const fetchMock = vi.fn((url: string) => okJson(url.includes('usgs') ? usgsBig : eonetFixture));
    vi.stubGlobal('fetch', fetchMock);
    const r = await loadEvents(Date.parse('2026-12-10T06:00:00Z'));
    expect(r.items.length).toBe(2 + eonetFixture.events.length);
    expect(r.items.filter((i) => i.category === 'earthquake').every((i) => i.title.startsWith('M7'))).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('5분 안에는 캐시를 쓴다', async () => {
    const fetchMock = vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture));
    vi.stubGlobal('fetch', fetchMock);
    const t = Date.parse('2026-12-10T06:00:00Z');
    await loadEvents(t);
    await loadEvents(t + 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('모두 실패해도 번들 스냅샷으로 채운다', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network'))));
    const r = await loadEvents(Date.parse('2026-12-10T06:00:00Z'));
    expect(r.items.length).toBeGreaterThan(0);
  });

  it('새로 받기에 실패하면 마지막 성공 값을 유지한다', async () => {
    const t = Date.parse('2026-12-10T06:00:00Z');
    vi.stubGlobal('fetch', vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture)));
    const smallUsgs = { ...usgsBig, features: usgsBig.features.slice(0, 3) };
    vi.stubGlobal('fetch', vi.fn((url: string) => okJson(url.includes('usgs') ? smallUsgs : eonetFixture)));
    const first = await loadEvents(t);
    expect(first.items.length).toBe(2 + eonetFixture.events.length);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('x', { status: 500 }))));
    const second = await loadEvents(t + 10 * 60_000);
    expect(second.items.map((i) => i.id)).toEqual(first.items.map((i) => i.id));
    expect(second.items.length).toBe(2 + eonetFixture.events.length);
  });

  it('실패하면 1분 뒤에 다시 시도한다 (매 요청마다 재시도하지 않는다)', async () => {
    const t = Date.parse('2026-12-10T06:00:00Z');
    const fetchMock = vi.fn(() => Promise.reject(new Error('network')));
    vi.stubGlobal('fetch', fetchMock);
    await loadEvents(t);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await loadEvents(t + 30_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await loadEvents(t + 61_000);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

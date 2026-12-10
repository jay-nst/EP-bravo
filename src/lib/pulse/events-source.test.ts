// src/lib/pulse/events-source.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadEvents, __resetEventsCache } from './events-source';
import usgsFixture from './__fixtures__/usgs-4.5_week.json';
import eonetFixture from './__fixtures__/eonet-open.json';

function okJson(body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
}

describe('loadEvents', () => {
  beforeEach(() => __resetEventsCache());
  afterEach(() => vi.unstubAllGlobals());

  it('두 출처를 합친다', async () => {
    const fetchMock = vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture));
    vi.stubGlobal('fetch', fetchMock);
    const r = await loadEvents(Date.parse('2026-12-10T06:00:00Z'));
    expect(r.items.length).toBe(usgsFixture.features.length + eonetFixture.events.length);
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
    const first = await loadEvents(t);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('x', { status: 500 }))));
    const second = await loadEvents(t + 10 * 60_000);
    expect(second.items.length).toBe(first.items.length);
  });
});

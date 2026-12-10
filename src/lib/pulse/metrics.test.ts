// src/lib/pulse/metrics.test.ts
import { describe, it, expect } from 'vitest';
import { computeMetrics } from './metrics';
import type { BoardItem } from '@/types/pulse';

const ev = (h: number, now: number): BoardItem => ({
  id: `e${h}`, kind: 'event', title: '', summary: '', lng: 0, lat: 0, category: 'earthquake',
  source: { name: 'USGS' }, occurredAt: new Date(now - h * 3_600_000).toISOString(),
});

describe('computeMetrics', () => {
  const now = Date.parse('2026-12-10T06:00:00Z');

  it('오늘 사건 = 24시간 이내 사건 수', () => {
    const m = computeMetrics({ events: [ev(1, now), ev(23, now), ev(30, now)], watchpointCount: 25, now, startedAt: now });
    expect(m.eventsToday).toBe(2);
    expect(m.activeWatchpoints).toBe(25);
  });

  it('촬영 장면 수는 시간이 지나면 늘어난다', () => {
    const a = computeMetrics({ events: [], watchpointCount: 25, now, startedAt: now });
    const b = computeMetrics({ events: [], watchpointCount: 25, now: now + 60_000, startedAt: now });
    expect(b.scenesToday).toBeGreaterThan(a.scenesToday);
  });

  it('UTC 자정을 넘어도 촬영 장면 수가 줄지 않는다', () => {
    const startedAt = Date.parse('2026-12-09T23:00:00Z');
    const before = computeMetrics({ events: [], watchpointCount: 0, now: Date.parse('2026-12-09T23:59:00Z'), startedAt });
    const after = computeMetrics({ events: [], watchpointCount: 0, now: Date.parse('2026-12-10T00:01:00Z'), startedAt });
    expect(after.scenesToday).toBeGreaterThanOrEqual(before.scenesToday);
  });

  it('처리 중 주문은 12~16 사이', () => {
    for (let t = 0; t < 200_000; t += 20_000) {
      const m = computeMetrics({ events: [], watchpointCount: 0, now: now + t, startedAt: now });
      expect(m.ordersInProgress).toBeGreaterThanOrEqual(12);
      expect(m.ordersInProgress).toBeLessThanOrEqual(16);
    }
  });
});

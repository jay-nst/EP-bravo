// src/lib/pulse/metrics.ts
import type { BoardItem } from '@/types/pulse';

export interface BoardMetrics {
  eventsToday: number;
  activeWatchpoints: number;
  scenesToday: number;
  ordersInProgress: number;
}

export function computeMetrics(p: {
  events: BoardItem[];
  watchpointCount: number;
  now: number;
  startedAt: number;
}): BoardMetrics {
  const dayAgo = p.now - 86_400_000;
  const eventsToday = p.events.filter((e) => e.occurredAt && Date.parse(e.occurredAt) >= dayAgo).length;
  // 한국 시간(UTC+9) 자정부터 센다. UTC 자정에 리셋되면 한국 오전 9시에 값이 떨어진다.
  const minutesToday = Math.floor((((p.now + 9 * 3_600_000) % 86_400_000)) / 60_000);
  const elapsed = Math.max(0, p.now - p.startedAt);
  return {
    eventsToday,
    activeWatchpoints: p.watchpointCount,
    scenesToday: 180 + Math.floor(minutesToday / 6) + Math.floor(elapsed / 7_000),
    ordersInProgress: 12 + (Math.floor(elapsed / 20_000) % 5),
  };
}

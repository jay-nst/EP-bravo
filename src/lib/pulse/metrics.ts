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
  const midnight = new Date(p.now);
  midnight.setUTCHours(0, 0, 0, 0);
  const minutesToday = Math.floor((p.now - midnight.getTime()) / 60_000);
  const elapsed = Math.max(0, p.now - p.startedAt);
  return {
    eventsToday,
    activeWatchpoints: p.watchpointCount,
    scenesToday: 180 + Math.floor(minutesToday / 6) + Math.floor(elapsed / 7_000),
    ordersInProgress: 12 + (Math.floor(elapsed / 20_000) % 5),
  };
}

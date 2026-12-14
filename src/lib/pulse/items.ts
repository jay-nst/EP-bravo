// src/lib/pulse/items.ts
import type { BoardItem, FeedFilter } from '@/types/pulse';
import { groupOf, isGroup } from './labels';
import { INSIGHTS } from './insights';
import { WATCHPOINTS } from './watchpoints';

export const STATIC_ITEMS: BoardItem[] = [...WATCHPOINTS, ...INSIGHTS];

const BY_ID = new Map(STATIC_ITEMS.map((i) => [i.id, i]));

export function findItem(id: string): BoardItem | undefined {
  return BY_ID.get(id);
}

/** 최신순. 날짜가 없으면 맨 뒤 */
export function sortByRecent(items: BoardItem[]): BoardItem[] {
  return [...items].sort((a, b) => (b.occurredAt ?? '').localeCompare(a.occurredAt ?? ''));
}

/** 피드 탭에 맞는 항목. 전체·알림 탭은 지도에 모든 항목을 둔다 */
export function filterItems(items: BoardItem[], filter: FeedFilter): BoardItem[] {
  if (filter === 'all' || filter === 'alert') return items;
  if (isGroup(filter)) return items.filter((i) => groupOf(i.category) === filter);
  return items.filter((i) => i.kind === filter);
}

const KIND_RANK = { watchpoint: 0, insight: 1, event: 2 } as const;

/** 감시 지점·Insight 를 먼저, 외부 사건은 뒤로. 같은 종류 안에서는 최신순 */
export function sortByRank(items: BoardItem[]): BoardItem[] {
  return sortByRecent(items).sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind]);
}

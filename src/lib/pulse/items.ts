// src/lib/pulse/items.ts
import type { BoardItem } from '@/types/pulse';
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

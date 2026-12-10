// src/lib/pulse/events-source.ts
import type { BoardItem } from '@/types/pulse';
import { normalizeEonet, normalizeUsgs, type EonetResponse, type UsgsFeed } from './events';
import usgsSnapshot from './__fixtures__/usgs-4.5_week.json';
import eonetSnapshot from './__fixtures__/eonet-open.json';

const USGS_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson';
const EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30';
const TTL_MS = 5 * 60_000;
const RETRY_MS = 60_000;
const TIMEOUT_MS = 8_000;

interface CacheEntry { items: BoardItem[]; fetchedAt: number }
const cache: Record<'usgs' | 'eonet', CacheEntry | null> = { usgs: null, eonet: null };

export function __resetEventsCache() {
  cache.usgs = null;
  cache.eonet = null;
}

async function fetchJson<T>(url: string): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function loadSource(
  key: 'usgs' | 'eonet',
  now: number,
  fetcher: () => Promise<BoardItem[]>,
  snapshot: () => BoardItem[],
): Promise<BoardItem[]> {
  const hit = cache[key];
  if (hit && now - hit.fetchedAt < TTL_MS) return hit.items;
  try {
    const items = await fetcher();
    cache[key] = { items, fetchedAt: now };
    return items;
  } catch {
    const items = hit?.items ?? snapshot();
    cache[key] = { items, fetchedAt: now - TTL_MS + RETRY_MS };
    return items;
  }
}

export async function loadEvents(now: number = Date.now()): Promise<{ items: BoardItem[] }> {
  const [usgs, eonet] = await Promise.all([
    loadSource('usgs', now,
      async () => normalizeUsgs(await fetchJson<UsgsFeed>(USGS_URL), now),
      () => normalizeUsgs(usgsSnapshot as UsgsFeed, now)),
    loadSource('eonet', now,
      async () => normalizeEonet(await fetchJson<EonetResponse>(EONET_URL)),
      () => normalizeEonet(eonetSnapshot as EonetResponse)),
  ]);
  return { items: [...usgs, ...eonet] };
}

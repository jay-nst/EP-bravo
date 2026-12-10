// src/lib/pulse/events.ts
import type { BoardItem, Severity } from '@/types/pulse';

export interface UsgsFeed {
  features: {
    id: string;
    properties: { mag: number | null; place: string; time: number; url: string; alert: string | null };
    geometry: { type: 'Point'; coordinates: number[] };
  }[];
}

interface EonetGeometry {
  date: string;
  type: string;
  coordinates: number[] | number[][][];
}

export interface EonetResponse {
  events: {
    id: string;
    title: string;
    link: string;
    closed: string | null;
    categories: { id: string; title: string }[];
    sources: { id: string; url: string }[];
    geometry: EonetGeometry[];
  }[];
}

const DAY_MS = 24 * 3_600_000;

export function severityFromMagnitude(mag: number, alert: string | null): Severity {
  if (alert === 'orange' || alert === 'red' || mag >= 6) return 'high';
  if (mag >= 5) return 'medium';
  return 'low';
}

export function normalizeUsgs(feed: UsgsFeed, now: number): BoardItem[] {
  return feed.features.map((f) => {
    const { place, time, url, alert } = f.properties;
    const mag = f.properties.mag ?? 0;
    const [lng, lat] = f.geometry.coordinates;
    return {
      id: `usgs-${f.id}`,
      kind: 'event',
      category: 'earthquake',
      title: `M${mag.toFixed(1)} 지진`,
      summary: place,
      lng,
      lat,
      occurredAt: new Date(time).toISOString(),
      severity: severityFromMagnitude(mag, alert),
      active: now - time < DAY_MS,
      source: { name: 'USGS', url },
    };
  });
}

const EONET_CATEGORY: Record<string, { category: string; severity: Severity }> = {
  wildfires: { category: 'wildfire', severity: 'medium' },
  severeStorms: { category: 'severe-storm', severity: 'high' },
  volcanoes: { category: 'volcano', severity: 'high' },
  floods: { category: 'flood', severity: 'medium' },
  seaLakeIce: { category: 'sea-ice', severity: 'low' },
  dustHaze: { category: 'dust-haze', severity: 'low' },
  drought: { category: 'drought', severity: 'low' },
  landslides: { category: 'landslide', severity: 'medium' },
};

function pointOf(g: EonetGeometry): [number, number] {
  if (g.type === 'Point') return g.coordinates as [number, number];
  const full = (g.coordinates as number[][][])[0];
  const ring = full.length > 1 ? full.slice(0, -1) : full;
  const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return [lng, lat];
}

export function normalizeEonet(resp: EonetResponse): BoardItem[] {
  return resp.events
    .filter((e) => e.geometry.length > 0 && e.categories[0]?.id !== 'earthquakes')
    .map((e) => {
      const latest = [...e.geometry].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
      const [lng, lat] = pointOf(latest);
      const catId = e.categories[0]?.id ?? 'other';
      const mapped = EONET_CATEGORY[catId] ?? { category: catId.toLowerCase(), severity: 'low' as Severity };
      const src = e.sources[0];
      return {
        id: `eonet-${e.id}`,
        kind: 'event' as const,
        category: mapped.category,
        title: e.title,
        summary: e.categories.map((c) => c.title).join(', '),
        lng,
        lat,
        occurredAt: latest.date,
        severity: mapped.severity,
        active: e.closed === null,
        source: src ? { name: src.id, url: src.url } : { name: 'NASA EONET', url: e.link },
      };
    });
}

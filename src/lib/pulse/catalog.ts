// src/lib/pulse/catalog.ts
import type { BBox, ImageryScene, Order, Quote } from '@/types/pulse';
import type { SatelliteType } from '@/types/database';
import { SATELLITE_CONFIG } from '@/constants/satellite';
import { calculateAreaKm2, calculatePrice, validateAoi } from '@/lib/geo';

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — 같은 seed 면 같은 수열 */
export function seededRandom(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GSD: Record<SatelliteType, number> = { observer: 1.5, 'spaceeye-t': 0.25 };
const DAY_MS = 86_400_000;

export interface SceneSearch {
  bbox: BBox;
  seed: string;
  now?: Date;
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;
  maxCloud?: number;
  thumbnailUrl?: string;
}

export function searchScenes(p: SceneSearch): ImageryScene[] {
  const rand = seededRandom(`${p.seed}:${p.dateFrom ?? ''}:${p.dateTo ?? ''}:${p.maxCloud ?? ''}`);
  const now = p.now ?? new Date();
  const parsedTo = p.dateTo ? Date.parse(`${p.dateTo}T23:59:59.999Z`) : NaN;
  const to = Number.isNaN(parsedTo) ? now.getTime() : Math.min(parsedTo, now.getTime());
  const parsedFrom = p.dateFrom ? Date.parse(`${p.dateFrom}T00:00:00Z`) : NaN;
  const from = Number.isNaN(parsedFrom) || parsedFrom >= to ? to - 30 * DAY_MS : parsedFrom;
  const maxCloud = p.maxCloud ?? 30;
  const [w, s, e, n] = p.bbox;
  const sats: SatelliteType[] = ['spaceeye-t', 'observer'];

  const scenes: ImageryScene[] = Array.from({ length: 6 }, (_, i) => {
    const satellite = sats[i % 2];
    const t = from + (to - from) * rand();
    const inset = 0.05 + rand() * 0.15;
    const dx = (e - w) * inset;
    const dy = (n - s) * inset;
    return {
      id: `${p.seed}-${i}-${Math.floor(rand() * 1e6).toString(36)}`,
      satellite,
      satelliteName: SATELLITE_CONFIG[satellite].name,
      acquiredAt: new Date(Math.min(t, to)).toISOString(),
      cloudCover: Math.round(rand() * maxCloud),
      gsdMeters: GSD[satellite],
      footprint: {
        type: 'Polygon',
        coordinates: [[[w + dx, s + dy], [e - dx, s + dy], [e - dx, n - dy], [w + dx, n - dy], [w + dx, s + dy]]],
      },
      thumbnailUrl: p.thumbnailUrl,
    };
  });
  return scenes.sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt));
}

export function quote(aoi: GeoJSON.Polygon, satellite: SatelliteType): Quote {
  const areaKm2 = calculateAreaKm2(aoi);
  const reason = validateAoi(areaKm2, satellite);
  return {
    satellite,
    satelliteName: SATELLITE_CONFIG[satellite].name,
    areaKm2,
    price: calculatePrice(areaKm2, satellite),
    valid: reason === null,
    ...(reason ? { reason } : {}),
  };
}

const KST_OFFSET_MS = 9 * 3_600_000;

export function placeOrder(q: Quote, now: Date = new Date()): Order {
  if (!q.valid) throw new Error('최소 주문 면적에 못 미쳐 주문할 수 없습니다.');
  const ymd = new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
  const rand = seededRandom(`${ymd}:${q.areaKm2}:${q.satellite}`);
  const suffix = Math.floor(rand() * 0x10000).toString(16).toUpperCase().padStart(4, '0');
  return {
    orderId: `EP-${ymd.replaceAll('-', '')}-${suffix}`,
    satelliteName: q.satelliteName,
    areaKm2: q.areaKm2,
    price: q.price,
    status: 'confirmed',
    eta: new Date(now.getTime() + KST_OFFSET_MS + 3 * DAY_MS).toISOString().slice(0, 10),
  };
}

// src/lib/pulse/agent/tools.ts
// Agent 도구와 상황판 버튼이 같이 쓰는 함수들 (설계 §3)
import type { BoardItem, ImageryScene, Order, Quote } from '@/types/pulse';
import type { SatelliteType } from '@/types/database';
import { STATIC_ITEMS, findItem } from '../items';
import { searchScenes, quote, placeOrder } from '../catalog';
import { bboxAround, bboxPolygon } from '../geo';

export function findItems(query: string): BoardItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return STATIC_ITEMS.filter((i) => `${i.title} ${i.summary} ${i.category}`.toLowerCase().includes(q)).slice(0, 10);
}

/** 항목의 영상 검색·견적 범위: 정사각형, 최소 6km (36km² — SpaceEye-T 최소 주문 25km² 를 넘김).
 *  전후 영상 배치가 있으면 그 중심과 폭을 쓴다. */
export const MIN_AOI_KM = 6;
export function itemAoi(item: BoardItem): GeoJSON.Polygon {
  const placement = item.compare?.placement;
  const [lng, lat] = placement?.center ?? [item.lng, item.lat];
  return bboxPolygon(bboxAround(lng, lat, Math.max(placement?.widthKm ?? MIN_AOI_KM, MIN_AOI_KM)));
}

export function searchImageryForItem(itemId: string, now: Date): ImageryScene[] {
  const item = findItem(itemId);
  if (!item) return [];
  const ring = itemAoi(item).coordinates[0];
  const lngs = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  return searchScenes({
    bbox: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
    seed: itemId,
    now,
    thumbnailUrl: item.compare?.after.url ?? item.thumbnailUrl,
  });
}

/** 정적 데이터에 없는 사건(USGS·EONET)용 */
export function searchImageryAt(lng: number, lat: number, seed: string, now: Date): ImageryScene[] {
  return searchScenes({ bbox: bboxAround(lng, lat, MIN_AOI_KM), seed, now });
}

export function quoteForItem(itemId: string, satellite: SatelliteType): Quote | null {
  const item = findItem(itemId);
  return item ? quote(itemAoi(item), satellite) : null;
}

export function orderFromQuote(q: Quote, now: Date): Order {
  return placeOrder(q, now);
}

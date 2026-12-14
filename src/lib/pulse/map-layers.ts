// src/lib/pulse/map-layers.ts
// 상황판 지도 소스·레이어. 모든 add 함수는 여러 번 불려도 안전하다 (스타일 전환 후 onMapReady 재호출).
import type mapboxgl from 'mapbox-gl';
import type { BoardItem, ImageryScene, PulseView } from '@/types/pulse';
import { groupColor, type Palette } from './palette';

export const SRC_ITEMS = 'pulse-items';
export const SRC_SCENES = 'pulse-scenes';
export const SRC_ANALYSIS = 'pulse-analysis';
export const SRC_ANALYSIS_IMAGE = 'pulse-analysis-image';

export const LYR = {
  clusters: 'pulse-clusters',
  clusterCount: 'pulse-cluster-count',
  ring: 'pulse-ring',
  points: 'pulse-points',
  selected: 'pulse-selected',
  scenesLine: 'pulse-scenes-line',
  analysisFill: 'pulse-analysis-fill',
  analysisLine: 'pulse-analysis-line',
  analysisLabel: 'pulse-analysis-label',
  analysisImage: 'pulse-analysis-image',
  coastline: 'pulse-coastline',
} as const;

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export function itemsToGeoJSON(items: BoardItem[], palette: Palette): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items.map((i) => ({
      type: 'Feature',
      properties: { id: i.id, kind: i.kind, color: groupColor(palette, i.category), severity: i.severity ?? 'low', active: i.active ? 1 : 0 },
      geometry: { type: 'Point', coordinates: [i.lng, i.lat] },
    })),
  };
}

export function scenesToGeoJSON(scenes: ImageryScene[], highlightedId: string | null): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: scenes.map((s) => ({
      type: 'Feature',
      properties: { id: s.id, highlighted: s.id === highlightedId ? 1 : 0 },
      geometry: s.footprint,
    })),
  };
}

export function addPulseLayers(map: mapboxgl.Map, palette: Palette) {
  if (!map.getSource(SRC_ITEMS)) {
    map.addSource(SRC_ITEMS, { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 36, clusterMaxZoom: 4 });
  }
  if (!map.getSource(SRC_SCENES)) map.addSource(SRC_SCENES, { type: 'geojson', data: EMPTY });
  if (!map.getSource(SRC_ANALYSIS)) map.addSource(SRC_ANALYSIS, { type: 'geojson', data: EMPTY });

  const add = (spec: mapboxgl.AnyLayer) => { if (!map.getLayer(spec.id)) map.addLayer(spec); };

  add({
    id: LYR.clusters, type: 'circle', source: SRC_ITEMS, filter: ['has', 'point_count'],
    paint: {
      'circle-color': 'rgba(14,14,16,0.75)',
      'circle-stroke-color': palette.watchpoint,
      'circle-stroke-width': 1.5,
      'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 30, 24],
    },
  });
  add({
    id: LYR.clusterCount, type: 'symbol', source: SRC_ITEMS, filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12, 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'] },
    paint: { 'text-color': '#E8E4DF' },
  });
  add({
    id: LYR.ring, type: 'circle', source: SRC_ITEMS,
    // 외부 사건은 배경이라 심각한 것만 물결을 낸다
    filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'active'], 1],
      ['any', ['!=', ['get', 'kind'], 'event'], ['==', ['get', 'severity'], 'high']]],
    paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 1.5, 'circle-radius': 8, 'circle-stroke-opacity': 0.6 },
  });
  add({
    id: LYR.points, type: 'circle', source: SRC_ITEMS, filter: ['!', ['has', 'point_count']],
    paint: {
      // 색은 주제 묶음. 감시 지점은 속이 빈 고리, Insight 는 점 + 흰 테두리 (주인공),
      // 외부 사건(USGS·EONET)은 작고 흐린 배경 점
      'circle-radius': ['match', ['get', 'kind'], 'watchpoint', 6, 'insight', 5, ['match', ['get', 'severity'], 'high', 4, 3]],
      'circle-color': ['match', ['get', 'kind'], 'watchpoint', 'rgba(14,14,16,0.6)', ['get', 'color']],
      'circle-opacity': ['match', ['get', 'kind'], 'event', 0.5, 1],
      'circle-stroke-color': ['match', ['get', 'kind'], 'insight', '#ffffff', ['get', 'color']],
      'circle-stroke-width': ['match', ['get', 'kind'], 'watchpoint', 2.5, 'insight', 1.2, 0],
    },
  });
  add({
    id: LYR.selected, type: 'circle', source: SRC_ITEMS, filter: ['==', ['get', 'id'], ''],
    paint: { 'circle-radius': 13, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 },
  });
  add({
    id: LYR.scenesLine, type: 'line', source: SRC_SCENES,
    paint: {
      'line-color': palette.scene,
      'line-width': ['case', ['==', ['get', 'highlighted'], 1], 3, 1.2],
      'line-opacity': ['case', ['==', ['get', 'highlighted'], 1], 1, 0.55],
    },
  });
  add({ id: LYR.analysisFill, type: 'fill', source: SRC_ANALYSIS, paint: { 'fill-color': palette.analysis, 'fill-opacity': 0.18 } });
  add({ id: LYR.analysisLine, type: 'line', source: SRC_ANALYSIS, paint: { 'line-color': palette.analysis, 'line-width': 2.5 } });
  add({
    id: LYR.analysisLabel, type: 'symbol', source: SRC_ANALYSIS,
    // 지금 쓰는 전후 영상에는 라벨이 이미 박혀 있어 두 벌이 겹친다 — 라벨 없는 영상이 생기면 켠다
    layout: {
      visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 12, 'text-anchor': 'bottom', 'text-offset': [0, -0.6] },
    paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.5 },
  });
}

/**
 * 해안선. Mapbox 기본 스타일에는 해안선 선이 없어 물 폴리곤 테두리를 국경선과 같은 모양으로 긋는다.
 * 확대하면 강·저수지까지 테두리가 생기므로 대륙 규모(줌 8)까지만.
 */
export function addCoastline(map: mapboxgl.Map) {
  if (map.getLayer(LYR.coastline) || !map.getSource('composite')) return;
  const border = map.getLayer('admin-0-boundary') ? 'admin-0-boundary' : undefined;
  const paint = (prop: 'line-color' | 'line-width' | 'line-opacity', fallback: unknown) =>
    (border ? map.getPaintProperty(border, prop) : undefined) ?? fallback;
  map.addLayer({
    id: LYR.coastline, type: 'line', source: 'composite', 'source-layer': 'water', maxzoom: 8,
    layout: { 'line-join': 'round' },
    paint: {
      'line-color': paint('line-color', '#1bbfa8') as string,
      'line-width': paint('line-width', 1) as number,
      'line-opacity': paint('line-opacity', 0.6) as number,
    },
  }, border);
}

/**
 * 국경·해안선 진하기. 평면 지도는 선이 화면 전체에 깔려 지구본보다 훨씬 눈에 띄므로 낮춘다.
 * 지구본 값은 공용 어두운 스타일(map-style-overrides)과 같게 되돌린다.
 */
export const BORDER_OPACITY: Record<PulseView, Record<string, number>> = {
  globe: { 'admin-0-boundary': 0.6, 'admin-0-boundary-disputed': 0.6, 'admin-0-boundary-bg': 0.3, [LYR.coastline]: 0.6 },
  // 국경 밑 번짐 선(bg)은 확대할수록 넓게 퍼져 선이 굵어 보이므로 평면에서는 끈다
  flat: { 'admin-0-boundary': 0.22, 'admin-0-boundary-disputed': 0.22, 'admin-0-boundary-bg': 0, [LYR.coastline]: 0.22 },
};

/** 평면 지도 선 굵기. 기본 스타일은 확대할수록 굵어지는데, 여기서는 거의 그대로 가늘게 둔다 */
export const FLAT_BORDER_WIDTH: mapboxgl.Expression = ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 0.7, 12, 0.9];
const FLAT_WIDTH_LAYERS = ['admin-0-boundary', 'admin-0-boundary-disputed', LYR.coastline];

/** 지구본으로 돌아갈 때 되돌릴 스타일 원래 굵기 */
const originalWidth = new WeakMap<mapboxgl.Map, Map<string, unknown>>();

export function applyBorderOpacity(map: mapboxgl.Map, view: PulseView) {
  for (const [id, opacity] of Object.entries(BORDER_OPACITY[view])) {
    if (map.getLayer(id)) map.setPaintProperty(id, 'line-opacity', opacity);
  }
  let saved = originalWidth.get(map);
  if (!saved) originalWidth.set(map, (saved = new Map()));
  for (const id of FLAT_WIDTH_LAYERS) {
    if (!map.getLayer(id)) continue;
    if (!saved.has(id)) saved.set(id, map.getPaintProperty(id, 'line-width'));
    const width = view === 'flat' ? FLAT_BORDER_WIDTH : saved.get(id);
    if (width !== undefined) map.setPaintProperty(id, 'line-width', width as mapboxgl.Expression | number);
  }
}

/** 데이터 색이 바뀌면(팔레트 전환) 다시 칠한다 */
export function repaint(map: mapboxgl.Map, palette: Palette) {
  if (map.getLayer(LYR.clusters)) map.setPaintProperty(LYR.clusters, 'circle-stroke-color', palette.watchpoint);
  if (map.getLayer(LYR.scenesLine)) map.setPaintProperty(LYR.scenesLine, 'line-color', palette.scene);
  if (map.getLayer(LYR.analysisFill)) map.setPaintProperty(LYR.analysisFill, 'fill-color', palette.analysis);
  if (map.getLayer(LYR.analysisLine)) map.setPaintProperty(LYR.analysisLine, 'line-color', palette.analysis);
}

export function setGeoJSON(map: mapboxgl.Map, sourceId: string, data: GeoJSON.FeatureCollection) {
  const src = map.getSource(sourceId) as mapboxgl.GeoJSONSource | undefined;
  src?.setData(data);
}

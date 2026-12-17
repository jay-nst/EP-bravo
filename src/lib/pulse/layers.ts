// src/lib/pulse/layers.ts
import type mapboxgl from 'mapbox-gl';
import type { InfoRamp } from './palette';

export interface PulseLayerDef {
  id: string;
  label: string;
  group: 'global' | 'korea' | 'info';
  mapLayerIds: string[];
  dataUrl?: string; // GeoJSON 을 받아 setData 해야 하는 레이어
  /** 레이어가 아닌 지도 설정(지형 등)을 켜고 끈다 */
  onToggle?: (map: mapboxgl.Map, on: boolean) => void;
  /** 켜면 이 항목으로 날아간다 (데이터가 한 곳에만 있는 레이어) */
  focusItemId?: string;
  /** 3D 지형을 켜 기울이면 숨긴다 (원근 때문에 같은 넓이 비교가 깨지는 칸) */
  hideInTerrain?: boolean;
  /** sourceId 와 layer 들을 추가한다. 이미 있으면 아무것도 하지 않는다 */
  add: (map: mapboxgl.Map, beforeId: string | undefined) => void;
}

const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';

export function gibsTileUrl(layer: string, level: number, ext: 'jpg' | 'png', time = 'default'): string {
  return `${GIBS}/${layer}/default/${time}/GoogleMapsCompatible_Level${level}/{z}/{y}/{x}.${ext}`;
}

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function rasterLayer(id: string, label: string, gibsLayer: string, level: number, ext: 'jpg' | 'png', opacity: number, time?: string): PulseLayerDef {
  const sourceId = `pulse-src-${id}`;
  const layerId = `pulse-lyr-${id}`;
  return {
    id, label, group: 'global', mapLayerIds: [layerId],
    add: (map, beforeId) => {
      if (!map.getSource(sourceId)) {
        map.addSource(sourceId, {
          type: 'raster', tiles: [gibsTileUrl(gibsLayer, level, ext, time)], tileSize: 256, maxzoom: level,
          attribution: 'NASA GIBS',
        });
      }
      if (!map.getLayer(layerId)) {
        map.addLayer({ id: layerId, type: 'raster', source: sourceId, layout: { visibility: 'none' }, paint: { 'raster-opacity': opacity } }, beforeId);
      }
    },
  };
}

function geojsonLayer(id: string, label: string, dataUrl: string, layers: (sourceId: string) => mapboxgl.AnyLayer[]): PulseLayerDef {
  const sourceId = `pulse-src-${id}`;
  const specs = layers(sourceId);
  return {
    id, label, group: 'korea', dataUrl, mapLayerIds: specs.map((l) => l.id),
    add: (map, beforeId) => {
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: 'geojson', data: EMPTY });
      for (const spec of specs) if (!map.getLayer(spec.id)) map.addLayer(spec, beforeId);
    },
  };
}

// ---- 정보 화면: 칸(관측 신선도)·등고선(연소 강도)·지형 ----------------------------
export const SRC_COVERAGE = 'pulse-src-coverage';
const LYR_COVERAGE = 'pulse-lyr-coverage';
const LYR_COVERAGE_LINE = 'pulse-lyr-coverage-line';
const SRC_BURN = 'pulse-src-burn';
const LYR_BURN = 'pulse-lyr-burn';
const LYR_BURN_LINE = 'pulse-lyr-burn-line';
const SRC_TERRAIN = 'pulse-src-terrain';
const SRC_SATELLITE = 'pulse-src-satellite';
export const LYR_SATELLITE = 'pulse-lyr-satellite';
/** 실제 높이보다 조금만 키운다 (가평 일대는 1,000m 넘는 산이 있어 1 배로도 기복이 보인다) */
export const TERRAIN_EXAGGERATION = 1.3;
const TERRAIN_DEM = 'mapbox://mapbox.mapbox-terrain-dem-v1';

const coverageLayer: PulseLayerDef = {
  id: 'coverage', label: '관측 신선도 (칸)', group: 'info', mapLayerIds: [LYR_COVERAGE, LYR_COVERAGE_LINE],
  add: (map, beforeId) => {
    if (!map.getSource(SRC_COVERAGE)) map.addSource(SRC_COVERAGE, { type: 'geojson', data: EMPTY });
    // 격자는 시티즈 스카이라인 정보 화면처럼 은은하게: 살짝 물든 속 + 가는 선 (heatmap 은 값이 아니라 점 밀도라 쓰지 않는다)
    if (!map.getLayer(LYR_COVERAGE)) {
      map.addLayer({ id: LYR_COVERAGE, type: 'fill', source: SRC_COVERAGE, layout: { visibility: 'none' }, paint: { 'fill-antialias': false, 'fill-color': 'rgba(0,0,0,0)' } }, beforeId);
    }
    if (!map.getLayer(LYR_COVERAGE_LINE)) {
      map.addLayer({ id: LYR_COVERAGE_LINE, type: 'line', source: SRC_COVERAGE, layout: { visibility: 'none' }, paint: { 'line-width': 0.6, 'line-color': 'rgba(0,0,0,0)' } }, beforeId);
    }
  },
};

const burnLayer: PulseLayerDef = {
  id: 'burn', label: '산불 연소 강도 (등고선)', group: 'info', dataUrl: '/data/pulse/santa-rosa-burn-contours.json',
  mapLayerIds: [LYR_BURN, LYR_BURN_LINE], focusItemId: 'wp-santa-rosa',
  add: (map, beforeId) => {
    if (!map.getSource(SRC_BURN)) map.addSource(SRC_BURN, { type: 'geojson', data: EMPTY });
    // 단계는 '값 ≥ 임계' 영역이라 포개진다. 낮은 단계가 먼저 들어 있어 높은 단계가 위에 얹힌다
    if (!map.getLayer(LYR_BURN)) {
      map.addLayer({ id: LYR_BURN, type: 'fill', source: SRC_BURN, layout: { visibility: 'none' }, paint: { 'fill-color': 'rgba(0,0,0,0)' } }, beforeId);
    }
    if (!map.getLayer(LYR_BURN_LINE)) {
      map.addLayer({ id: LYR_BURN_LINE, type: 'line', source: SRC_BURN, layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 13, 1.4], 'line-color': 'rgba(0,0,0,0)' } }, beforeId);
    }
  },
};

const terrainLayer: PulseLayerDef = {
  // 위성 영상은 칸(2D)·지형(3D) 어느 쪽을 켜도 깔리므로 PulseMap 이 따로 켜고 끈다
  id: 'terrain', label: '3D 위성 지형', group: 'info', mapLayerIds: [],
  add: (map, beforeId) => {
    if (!map.getSource(SRC_TERRAIN)) map.addSource(SRC_TERRAIN, { type: 'raster-dem', url: TERRAIN_DEM, tileSize: 512, maxzoom: 14 });
    // 바탕을 위성 영상으로 덮고 그 위에 칸·등고선을 얹는다 (지형을 켜면 영상이 산 모양대로 휜다)
    if (!map.getSource(SRC_SATELLITE)) map.addSource(SRC_SATELLITE, { type: 'raster', url: 'mapbox://mapbox.satellite', tileSize: 256 });
    if (!map.getLayer(LYR_SATELLITE)) {
      map.addLayer({ id: LYR_SATELLITE, type: 'raster', source: SRC_SATELLITE, layout: { visibility: 'none' }, paint: { 'raster-brightness-max': 0.9, 'raster-fade-duration': 300 } }, beforeId);
    }
  },
  onToggle: (map, on) => {
    const has = !!map.getTerrain();
    if (on && !has) map.setTerrain({ source: SRC_TERRAIN, exaggeration: TERRAIN_EXAGGERATION });
    if (!on && has) map.setTerrain(null);
  },
};

/** 정보 화면 색 후보를 칠한다 (레이어를 만든 뒤·후보를 바꿀 때) */
export function applyInfoRamp(map: mapboxgl.Map, ramp: InfoRamp) {
  if (map.getLayer(LYR_COVERAGE)) {
    map.setPaintProperty(LYR_COVERAGE, 'fill-color', ['match', ['get', 'bucket'], 0, ramp.coverage[0], 1, ramp.coverage[1], 2, ramp.coverage[2], ramp.coverage[3]]);
  }
  if (map.getLayer(LYR_COVERAGE_LINE)) {
    map.setPaintProperty(LYR_COVERAGE_LINE, 'line-color', ['match', ['get', 'bucket'], 0, ramp.coverageLine[0], 1, ramp.coverageLine[1], 2, ramp.coverageLine[2], ramp.coverageLine[3]]);
  }
  if (map.getLayer(LYR_BURN)) {
    map.setPaintProperty(LYR_BURN, 'fill-color', ['match', ['get', 'level'], 0, ramp.burn[0], 1, ramp.burn[1], 2, ramp.burn[2], ramp.burn[3]]);
  }
  if (map.getLayer(LYR_BURN_LINE)) map.setPaintProperty(LYR_BURN_LINE, 'line-color', ramp.burnLine);
}

export const PULSE_LAYERS: PulseLayerDef[] = [
  rasterLayer('truecolor', '오늘의 실제 색 영상', 'VIIRS_NOAA20_CorrectedReflectance_TrueColor', 9, 'jpg', 0.9),
  rasterLayer('clouds', '구름', 'MODIS_Aqua_Cloud_Fraction_Day', 6, 'png', 0.6),
  rasterLayer('nightlights', '야간 불빛', 'VIIRS_Black_Marble', 8, 'png', 0.85, '2016-01-01'),
  geojsonLayer('air-quality', '대기질 (PM2.5)', '/api/layers/air-quality', (src) => [{
    id: 'pulse-lyr-air-quality', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 10, 9],
      'circle-color': ['match', ['get', 'grade'],
        'good', '#4CAF50', 'moderate', '#FFC107', 'unhealthy', '#FF9800',
        'very_unhealthy', '#F44336', 'hazardous', '#9C27B0', '#FFC107'],
      'circle-opacity': 0.85,
    },
  }]),
  geojsonLayer('aws-weather', '기상 관측소', '/api/layers/aws-weather', (src) => [{
    id: 'pulse-lyr-aws-weather', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3, 10, 7], 'circle-color': '#29B6F6', 'circle-opacity': 0.85 },
  }]),
  geojsonLayer('traffic', '도로 교통', '/api/layers/traffic', (src) => [{
    id: 'pulse-lyr-traffic', type: 'line', source: src, layout: { visibility: 'none', 'line-cap': 'round' },
    paint: {
      'line-color': ['match', ['get', 'congestion'], 'smooth', '#66BB6A', 'slow', '#FFA726', 'congested', '#EF5350', '#8A8680'],
      'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.5, 14, 5],
    },
  }]),
  geojsonLayer('weather-forecast', '날씨 예보', '/api/layers/weather-forecast', (src) => [{
    id: 'pulse-lyr-weather-forecast', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 10, 10],
      'circle-color': ['match', ['get', 'sky'], 'clear', '#FFD54F', 'partly_cloudy', '#90CAF9', 'cloudy', '#78909C', 'overcast', '#546E7A', '#90CAF9'],
      'circle-opacity': 0.85,
    },
  }]),
  // 위성 영상이 칸·등고선 아래에 깔리도록 지형을 먼저 넣는다
  terrainLayer,
  coverageLayer,
  burnLayer,
];

export function findLayer(id: string): PulseLayerDef | undefined {
  return PULSE_LAYERS.find((l) => l.id === id);
}

export function ensureLayer(map: mapboxgl.Map, def: PulseLayerDef, beforeId?: string) {
  def.add(map, beforeId);
}

export function setLayerVisible(map: mapboxgl.Map, def: PulseLayerDef, visible: boolean) {
  for (const id of def.mapLayerIds) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
  }
  def.onToggle?.(map, visible);
}

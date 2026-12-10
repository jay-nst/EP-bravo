// src/lib/pulse/layers.ts
import type mapboxgl from 'mapbox-gl';

export interface PulseLayerDef {
  id: string;
  label: string;
  group: 'global' | 'korea';
  mapLayerIds: string[];
  dataUrl?: string; // GeoJSON 을 받아 setData 해야 하는 레이어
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
}

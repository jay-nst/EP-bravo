// src/lib/pulse/layers.test.ts
import { describe, it, expect } from 'vitest';
import type mapboxgl from 'mapbox-gl';
import { PULSE_LAYERS, gibsTileUrl, ensureLayer, setLayerVisible } from './layers';

function fakeMap() {
  const sources = new Map<string, unknown>();
  const layers = new Map<string, { layout: Record<string, unknown> }>();
  const map = {
    getSource: (id: string) => sources.get(id),
    addSource: (id: string, s: unknown) => { if (sources.has(id)) throw new Error('dup source'); sources.set(id, s); },
    getLayer: (id: string) => layers.get(id),
    addLayer: (l: { id: string; layout?: Record<string, unknown> }) => {
      if (layers.has(l.id)) throw new Error('dup layer');
      layers.set(l.id, { layout: { ...(l.layout ?? {}) } });
    },
    setLayoutProperty: (id: string, k: string, v: unknown) => { layers.get(id)!.layout[k] = v; },
  };
  return { map: map as unknown as mapboxgl.Map, sources, layers };
}

describe('gibsTileUrl', () => {
  it('시간 default 로 만든다', () => {
    expect(gibsTileUrl('VIIRS_NOAA20_CorrectedReflectance_TrueColor', 9, 'jpg')).toBe(
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    );
  });
  it('날짜를 주면 날짜로', () => {
    expect(gibsTileUrl('VIIRS_Black_Marble', 8, 'png', '2016-01-01')).toContain('/default/2016-01-01/GoogleMapsCompatible_Level8/');
  });
});

describe('PULSE_LAYERS', () => {
  it('전 세계 3 + 한국 4 + 정보 화면 3, id 고유', () => {
    expect(PULSE_LAYERS.filter((l) => l.group === 'global')).toHaveLength(3);
    expect(PULSE_LAYERS.filter((l) => l.group === 'korea')).toHaveLength(4);
    expect(PULSE_LAYERS.filter((l) => l.group === 'info').map((l) => l.id)).toEqual(['terrain', 'coverage', 'burn']);
    const ids = PULSE_LAYERS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('ensureLayer / setLayerVisible', () => {
  it('두 번 불러도 안전하고 처음엔 숨김', () => {
    const { map, layers } = fakeMap();
    const def = PULSE_LAYERS[0];
    ensureLayer(map, def);
    ensureLayer(map, def);
    for (const id of def.mapLayerIds) expect(layers.get(id)!.layout.visibility).toBe('none');
  });
  it('지형은 레이어와 함께 지도 지형을 켜고 끈다', () => {
    const { map } = fakeMap();
    let terrain: unknown = null;
    Object.assign(map, { getTerrain: () => terrain, setTerrain: (t: unknown) => { terrain = t; } });
    const def = PULSE_LAYERS.find((l) => l.id === 'terrain')!;
    setLayerVisible(map, def, true);
    expect(terrain).toMatchObject({ source: 'pulse-src-terrain' });
    setLayerVisible(map, def, false);
    expect(terrain).toBeNull();
  });
  it('보이기·숨기기', () => {
    const { map, layers } = fakeMap();
    const def = PULSE_LAYERS[0];
    ensureLayer(map, def);
    setLayerVisible(map, def, true);
    for (const id of def.mapLayerIds) expect(layers.get(id)!.layout.visibility).toBe('visible');
  });
});

// src/lib/pulse/map-layers.test.ts
import { describe, it, expect } from 'vitest';
import type mapboxgl from 'mapbox-gl';
import { applyBorderOpacity, BORDER_OPACITY, FLAT_BORDER_WIDTH, itemsToGeoJSON, LYR, scenesToGeoJSON, splitForMap } from './map-layers';
import { PALETTES } from './palette';
import { findItem, STATIC_ITEMS } from './items';
import type { BoardItem, ImageryScene } from '@/types/pulse';

describe('itemsToGeoJSON', () => {
  it('항목마다 점 하나, 색·종류·진행 여부 속성', () => {
    const nampo = findItem('wp-nampo')!;
    const fc = itemsToGeoJSON([nampo], PALETTES.a);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry).toEqual({ type: 'Point', coordinates: [nampo.lng, nampo.lat] });
    expect(fc.features[0].properties).toMatchObject({ id: 'wp-nampo', kind: 'watchpoint', color: PALETTES.a.watchpoint, active: 1 });
  });
});

describe('splitForMap', () => {
  it('감시 지점·Insight 는 묶지 않는 쪽, 외부 사건만 묶는 쪽으로', () => {
    const nampo = findItem('wp-nampo')!;
    const quake = { ...nampo, id: 'usgs-1', kind: 'event', category: 'earthquake' } as BoardItem;
    const insight = STATIC_ITEMS.find((i) => i.kind === 'insight')!;
    const { ours, events } = splitForMap([quake, nampo, insight]);
    expect(ours.map((i) => i.id)).toEqual([nampo.id, insight.id]);
    expect(events.map((i) => i.id)).toEqual(['usgs-1']);
  });
});

describe('scenesToGeoJSON', () => {
  it('강조된 장면 표시', () => {
    const scene: ImageryScene = {
      id: 's1', satellite: 'observer', satelliteName: 'Observer', acquiredAt: '2026-12-01T00:00:00Z',
      cloudCover: 3, gsdMeters: 1.5, footprint: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
    };
    const fc = scenesToGeoJSON([scene], 's1');
    expect(fc.features[0].properties).toMatchObject({ id: 's1', highlighted: 1 });
  });
});

describe('applyBorderOpacity', () => {
  const fakeMap = (ids: string[]) => {
    const set: Record<string, unknown> = {};
    const map = {
      getLayer: (id: string) => (ids.includes(id) ? { id } : undefined),
      getPaintProperty: (id: string, prop: string) => set[`${id}.${prop}`] ?? (prop === 'line-width' ? 1.5 : undefined),
      setPaintProperty: (id: string, prop: string, v: unknown) => { set[`${id}.${prop}`] = v; },
    } as unknown as mapboxgl.Map;
    return { map, set };
  };

  it('평면 지도는 국경·해안선을 지구본보다 흐리게', () => {
    for (const id of Object.keys(BORDER_OPACITY.flat)) {
      expect(BORDER_OPACITY.flat[id]).toBeLessThan(BORDER_OPACITY.globe[id]);
    }
  });

  it('있는 레이어에만 칠하고 지구본으로 돌아가면 원래 값', () => {
    const { map, set } = fakeMap(['admin-0-boundary', LYR.coastline]);
    applyBorderOpacity(map, 'flat');
    expect(set).toEqual({
      'admin-0-boundary.line-opacity': 0.22, [`${LYR.coastline}.line-opacity`]: 0.22,
      'admin-0-boundary.line-width': FLAT_BORDER_WIDTH, [`${LYR.coastline}.line-width`]: FLAT_BORDER_WIDTH,
    });
    applyBorderOpacity(map, 'globe');
    expect(set['admin-0-boundary.line-opacity']).toBe(0.6);
    expect(set['admin-0-boundary.line-width']).toBe(1.5);
  });
});

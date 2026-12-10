// src/lib/pulse/map-layers.test.ts
import { describe, it, expect } from 'vitest';
import { itemsToGeoJSON, scenesToGeoJSON } from './map-layers';
import { PALETTES } from './palette';
import { findItem } from './items';
import type { ImageryScene } from '@/types/pulse';

describe('itemsToGeoJSON', () => {
  it('항목마다 점 하나, 색·종류·진행 여부 속성', () => {
    const nampo = findItem('wp-nampo')!;
    const fc = itemsToGeoJSON([nampo], PALETTES.a);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry).toEqual({ type: 'Point', coordinates: [nampo.lng, nampo.lat] });
    expect(fc.features[0].properties).toMatchObject({ id: 'wp-nampo', kind: 'watchpoint', color: PALETTES.a.watchpoint, active: 1 });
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

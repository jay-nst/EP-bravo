import { describe, it, expect } from 'vitest';
import { LAND_WATER, landWaterFromParam } from './land-water';

describe('landWaterFromParam', () => {
  it('a·b·c 만 받고 나머지는 기본 a(남색 바다)', () => {
    expect(landWaterFromParam('b')).toBe(LAND_WATER.b);
    expect(landWaterFromParam(null)).toBe(LAND_WATER.a);
    expect(landWaterFromParam('toString')).toBe(LAND_WATER.a);
  });
});

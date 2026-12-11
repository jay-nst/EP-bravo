import { describe, it, expect } from 'vitest';
import { LAND_WATER, landWaterFromParam } from './land-water';

describe('landWaterFromParam', () => {
  it('a·b·c 만 받고 나머지는 공용 스타일 그대로(null)', () => {
    expect(landWaterFromParam('b')).toBe(LAND_WATER.b);
    expect(landWaterFromParam(null)).toBeNull();
    expect(landWaterFromParam('toString')).toBeNull();
  });
});

// src/lib/pulse/geo.test.ts
import { describe, it, expect } from 'vitest';
import { cornersFromPlacement, imageBoxesToGeo, bboxOfCorners, bboxPolygon, bboxAround } from './geo';

describe('cornersFromPlacement', () => {
  it('적도에서 폭 111.32km 는 경도 1도', () => {
    const c = cornersFromPlacement({ center: [0, 0], widthKm: 111.32, aspect: 0.5 });
    expect(c[0][0]).toBeCloseTo(-0.5, 3); // 왼쪽 위 경도
    expect(c[1][0]).toBeCloseTo(0.5, 3);  // 오른쪽 위 경도
    expect(c[0][1]).toBeCloseTo(0.25, 2); // 위쪽 위도 (높이 55.66km = 0.5도)
    expect(c[2][1]).toBeCloseTo(-0.25, 2);
  });

  it('위도 60도에서는 같은 폭이 경도로 두 배', () => {
    const c = cornersFromPlacement({ center: [10, 60], widthKm: 111.32, aspect: 1 });
    expect(c[1][0] - c[0][0]).toBeCloseTo(2, 2);
  });
});

describe('imageBoxesToGeo', () => {
  it('이미지 상대 좌표를 모서리 사이로 선형 변환한다', () => {
    const corners: [[number, number], [number, number], [number, number], [number, number]] =
      [[0, 10], [10, 10], [10, 0], [0, 0]];
    const fc = imageBoxesToGeo(corners, [{ x0: 0.1, y0: 0.2, x1: 0.3, y1: 0.4, label: 'A' }]);
    const ring = (fc.features[0].geometry as GeoJSON.Polygon).coordinates[0];
    expect(ring[0]).toEqual([1, 8]);   // x0,y0 → 경도 1, 위도 10-2
    expect(ring[2]).toEqual([3, 6]);   // x1,y1
    expect(ring).toHaveLength(5);
    expect(fc.features[0].properties?.label).toBe('A');
  });
});

describe('bbox helpers', () => {
  it('bboxOfCorners', () => {
    expect(bboxOfCorners([[0, 10], [10, 10], [10, 0], [0, 0]])).toEqual([0, 0, 10, 10]);
  });
  it('bboxPolygon 은 닫힌 고리', () => {
    const p = bboxPolygon([0, 0, 1, 2]);
    expect(p.coordinates[0]).toEqual([[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]]);
  });
  it('bboxAround 는 중심 기준 정사각형', () => {
    const [w, s, e, n] = bboxAround(0, 0, 111.32);
    expect(e - w).toBeCloseTo(1, 3);
    expect(n - s).toBeCloseTo(1, 3);
  });
});

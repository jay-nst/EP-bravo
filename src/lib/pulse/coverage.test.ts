// src/lib/pulse/coverage.test.ts
import { describe, it, expect } from 'vitest';
import {
  FOG_BUCKET, ageBucket, areaContains, coverageAges, coverageArea, coverageToGeoJSON, gridLevel,
  latToTileY, lngToTileX, tileXToLng, tileYToLat, viewArea,
} from './coverage';

const NOW = Date.UTC(2026, 11, 17, 3, 0);
const SANTA_ROSA = { id: 'wp-santa-rosa', lng: -120.1, lat: 33.96 };
const SANTA_VIEW: [number, number, number, number] = [-120.35, 33.85, -119.85, 34.08];

describe('타일 좌표', () => {
  it('경위도 ↔ 타일이 되돌아온다', () => {
    expect(tileXToLng(lngToTileX(127.3, 10), 10)).toBeCloseTo(127.3, 6);
    expect(tileYToLat(latToTileY(37.5, 10), 10)).toBeCloseTo(37.5, 6);
  });
  it('적도·본초자오선은 가운데', () => {
    expect(lngToTileX(0, 4)).toBe(8);
    expect(latToTileY(0, 4)).toBeCloseTo(8, 9);
  });
});

describe('gridLevel', () => {
  it('확대할수록 칸이 잘게, 끝은 막는다', () => {
    expect(gridLevel(1.8)).toBe(5);
    expect(gridLevel(10.6)).toBe(14);
    expect(gridLevel(-5)).toBe(3);
    expect(gridLevel(22)).toBe(16);
  });
});

describe('coverageArea', () => {
  it('지구본 단계는 지구 전체', () => {
    const a = coverageArea([-180, -85, 180, 85], 1.8);
    expect(a).toEqual({ level: 5, x0: 0, x1: 31, y0: 0, y1: 31 });
  });
  it('확대하면 화면 둘레만, 칸 수는 상한 안', () => {
    const a = coverageArea(SANTA_VIEW, 10.6);
    expect(a.level).toBe(14);
    expect((a.x1 - a.x0 + 1) * (a.y1 - a.y0 + 1)).toBeLessThanOrEqual(16_000);
  });
  it('너무 넓으면 한 단계씩 굵게', () => {
    const a = coverageArea([100, 20, 150, 50], 10);
    expect(a.level).toBeLessThan(gridLevel(10));
    expect((a.x1 - a.x0 + 1) * (a.y1 - a.y0 + 1)).toBeLessThanOrEqual(16_000);
  });
  it('여유를 둔 범위는 화면 범위를 품는다', () => {
    const a = coverageArea(SANTA_VIEW, 10.6);
    expect(areaContains(a, viewArea(SANTA_VIEW, a.level))).toBe(true);
    expect(areaContains(a, viewArea([-121.5, 33.85, -121, 34.08], a.level))).toBe(false);
  });
});

describe('ageBucket', () => {
  it('6시간·하루·사흘·일주일 경계', () => {
    expect(ageBucket(0)).toBe(0);
    expect(ageBucket(6)).toBe(1);
    expect(ageBucket(23.9)).toBe(1);
    expect(ageBucket(48)).toBe(2);
    expect(ageBucket(100)).toBe(3);
    expect(ageBucket(168)).toBe(FOG_BUCKET);
    expect(ageBucket(Infinity)).toBe(FOG_BUCKET);
  });
});

describe('coverageAges', () => {
  it('같은 시각이면 같은 결과', () => {
    const a = coverageArea(SANTA_VIEW, 10.6);
    expect(Array.from(coverageAges(a, NOW, [SANTA_ROSA]))).toEqual(Array.from(coverageAges(a, NOW, [SANTA_ROSA])));
  });
  it('감시 지점은 열 시간 안에 찍은 띠가 지나간다', () => {
    const a = coverageArea(SANTA_VIEW, 10.6);
    const ages = coverageAges(a, NOW, [SANTA_ROSA]);
    const nx = a.x1 - a.x0 + 1;
    const x = Math.floor(lngToTileX(SANTA_ROSA.lng, a.level));
    const y = Math.floor(latToTileY(SANTA_ROSA.lat, a.level));
    // 띠가 지점에서 5km 안쪽으로 비껴갈 수 있어 지점 둘레 칸(약 ±6km) 중 가장 최근 값을 본다
    let best = Infinity;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const cx = x - a.x0 + dx;
        const cy = y - a.y0 + dy;
        if (cx >= 0 && cx < nx && cy >= 0 && cy <= a.y1 - a.y0) best = Math.min(best, ages[cy * nx + cx]);
      }
    }
    expect(best).toBeLessThan(10);
  });
  it('12월 극야(북위 75도 위)는 전부 안개', () => {
    const a = coverageArea([-180, -85, 180, 85], 1.8);
    const ages = coverageAges(a, NOW, []);
    const nx = a.x1 - a.x0 + 1;
    const yNorth = Math.floor(latToTileY(75, a.level));
    for (let y = a.y0; y < yNorth; y++) for (let x = 0; x < nx; x++) expect(ageBucket(ages[y * nx + x])).toBe(FOG_BUCKET);
  });
  it('지구 전체에서 최근 칸과 안개 칸이 섞인다', () => {
    const a = coverageArea([-180, -85, 180, 85], 1.8);
    const buckets = Array.from(coverageAges(a, NOW, [])).map(ageBucket);
    expect(buckets.filter((b) => b === 0).length).toBeGreaterThan(30);
    expect(buckets.filter((b) => b === FOG_BUCKET).length).toBeGreaterThan(30);
  });
});

describe('coverageToGeoJSON', () => {
  it('본 칸만 사각 폴리곤 하나, bucket 속성 (일주일 넘게 못 본 칸은 뺀다)', () => {
    const a = { level: 4, x0: 2, x1: 4, y0: 5, y1: 5 };
    const fc = coverageToGeoJSON(a, new Float64Array([2, Infinity, 100]));
    expect(fc.features.map((f) => f.properties)).toEqual([{ bucket: 0 }, { bucket: 3 }]);
    const ring = (fc.features[0].geometry as GeoJSON.Polygon).coordinates[0];
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
    expect(ring[0][0]).toBeCloseTo(tileXToLng(2, 4), 9);
  });
  it('inset 만큼 칸을 안쪽으로 줄여 틈을 낸다', () => {
    const a = { level: 4, x0: 2, x1: 2, y0: 5, y1: 5 };
    const ring = (coverageToGeoJSON(a, new Float64Array([1]), 0.1).features[0].geometry as GeoJSON.Polygon).coordinates[0];
    expect(ring[0][0]).toBeCloseTo(tileXToLng(2.1, 4), 9);
    expect(ring[1][0]).toBeCloseTo(tileXToLng(2.9, 4), 9);
  });
});

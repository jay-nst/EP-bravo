// src/lib/pulse/catalog.test.ts
import { describe, it, expect } from 'vitest';
import { searchScenes, quote, placeOrder } from './catalog';
import { bboxAround, bboxPolygon } from './geo';

const BBOX = bboxAround(125.395, 38.735, 6);
const NOW = new Date('2026-12-10T06:00:00Z');

describe('searchScenes', () => {
  it('같은 seed 면 같은 결과 (발표 재현성)', () => {
    const a = searchScenes({ bbox: BBOX, seed: 'wp-nampo', now: NOW });
    const b = searchScenes({ bbox: BBOX, seed: 'wp-nampo', now: NOW });
    expect(a).toEqual(b);
  });

  it('6장, 최신순, 두 위성 모두 포함, 구름 조건 지킴', () => {
    const scenes = searchScenes({ bbox: BBOX, seed: 'x', now: NOW, maxCloud: 20 });
    expect(scenes).toHaveLength(6);
    const dates = scenes.map((s) => s.acquiredAt);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(new Set(scenes.map((s) => s.satellite))).toEqual(new Set(['observer', 'spaceeye-t']));
    expect(scenes.every((s) => s.cloudCover <= 20)).toBe(true);
  });

  it('기간 안의 날짜만', () => {
    const scenes = searchScenes({ bbox: BBOX, seed: 'x', now: NOW, dateFrom: '2026-11-01', dateTo: '2026-11-30' });
    for (const s of scenes) {
      expect(s.acquiredAt >= '2026-11-01').toBe(true);
      expect(s.acquiredAt <= '2026-11-30T23:59:59.999Z').toBe(true);
    }
  });

  it('footprint 는 검색 범위 안', () => {
    const [w, s, e, n] = BBOX;
    for (const sc of searchScenes({ bbox: BBOX, seed: 'x', now: NOW })) {
      for (const [lng, lat] of sc.footprint.coordinates[0]) {
        expect(lng).toBeGreaterThanOrEqual(w);
        expect(lng).toBeLessThanOrEqual(e);
        expect(lat).toBeGreaterThanOrEqual(s);
        expect(lat).toBeLessThanOrEqual(n);
      }
    }
  });

  it('thumbnailUrl 을 넘기면 모든 장면에 쓴다', () => {
    const scenes = searchScenes({ bbox: BBOX, seed: 'x', now: NOW, thumbnailUrl: '/pulse/nampo-after.webp' });
    expect(scenes.every((s) => s.thumbnailUrl === '/pulse/nampo-after.webp')).toBe(true);
  });
});

describe('quote', () => {
  it('SpaceEye-T $15/km²', () => {
    const q = quote(bboxPolygon(BBOX), 'spaceeye-t');
    expect(q.satelliteName).toBe('SpaceEye-T');
    expect(q.areaKm2).toBeGreaterThan(30);
    expect(q.price).toBeCloseTo(q.areaKm2 * 15, 1);
    expect(q.valid).toBe(true);
  });
  it('최소 면적 미달이면 사유', () => {
    const q = quote(bboxPolygon(bboxAround(125.4, 38.7, 2)), 'spaceeye-t');
    expect(q.valid).toBe(false);
    expect(q.reason).toContain('최소 주문 면적');
  });
});

describe('placeOrder', () => {
  it('주문번호·확정·3일 뒤 납기', () => {
    const q = quote(bboxPolygon(BBOX), 'spaceeye-t');
    const o = placeOrder(q, NOW);
    expect(o.orderId).toMatch(/^EP-20261210-[0-9A-F]{4}$/);
    expect(o.status).toBe('confirmed');
    expect(o.eta).toBe('2026-12-13');
    expect(o.price).toBe(q.price);
  });
});

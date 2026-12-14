// src/lib/pulse/items.test.ts
import { describe, it, expect } from 'vitest';
import { STATIC_ITEMS, filterItems, findItem, sortByRank } from './items';
import { CATEGORY_LABEL, groupOf } from './labels';
import type { BoardItem } from '@/types/pulse';
import { INSIGHTS } from './insights';
import { WATCHPOINTS } from './watchpoints';
import { ALERTS } from './alerts';

describe('정적 데이터 무결성', () => {
  it('개수: 감시 지점 20~30, Insight 15~20', () => {
    expect(WATCHPOINTS.length).toBeGreaterThanOrEqual(20);
    expect(WATCHPOINTS.length).toBeLessThanOrEqual(30);
    expect(INSIGHTS.length).toBeGreaterThanOrEqual(15);
    expect(INSIGHTS.length).toBeLessThanOrEqual(20);
  });

  it('id 가 겹치지 않는다', () => {
    const ids = STATIC_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('좌표가 유효하다', () => {
    for (const i of STATIC_ITEMS) {
      expect(Math.abs(i.lat), i.id).toBeLessThanOrEqual(90);
      expect(Math.abs(i.lng), i.id).toBeLessThanOrEqual(180);
    }
  });

  it('relatedIds 는 모두 존재하는 항목을 가리킨다', () => {
    for (const i of STATIC_ITEMS) {
      for (const r of i.relatedIds ?? []) expect(findItem(r), `${i.id} → ${r}`).toBeDefined();
    }
  });

  it('알림은 존재하는 항목을 가리키고 시간순이며 첫 알림은 남포', () => {
    for (const a of ALERTS) expect(findItem(a.itemId), a.id).toBeDefined();
    const delays = ALERTS.map((a) => a.delaySec);
    expect([...delays].sort((x, y) => x - y)).toEqual(delays);
    expect(ALERTS[0].itemId).toBe('wp-nampo');
    expect(ALERTS.some((a) => a.itemId === 'wp-santa-rosa')).toBe(true);
  });

  it('대표 건 두 개는 배치·분석 결과를 갖는다', () => {
    const nampo = findItem('wp-nampo')!;
    expect(nampo.compare?.placement).toBeDefined();
    expect(nampo.analysis?.type).toBe('change-detection');
    expect(nampo.analysis?.boxes?.length).toBeGreaterThan(0);
    const sr = findItem('wp-santa-rosa')!;
    expect(sr.compare?.placement).toBeDefined();
    expect(sr.analysis?.type).toBe('burn-area');
    expect(sr.analysis?.overlayUrl).toBe('/climate/santa-rosa-severity.jpg');
  });

  it('상자 좌표는 0~1 안', () => {
    for (const b of findItem('wp-nampo')!.analysis!.boxes!) {
      for (const v of [b.x0, b.y0, b.x1, b.y1]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
      expect(b.x1).toBeGreaterThan(b.x0);
      expect(b.y1).toBeGreaterThan(b.y0);
    }
  });

  it('뉴스 링크는 http(s) 이고 날짜 형식이 맞다', () => {
    for (const i of STATIC_ITEMS) {
      for (const n of i.news ?? []) {
        expect(n.url, i.id).toMatch(/^https?:\/\//);
        expect(n.publishedAt, i.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(n.publishedAt <= '2026-12-31', `${i.id} ${n.publishedAt}`).toBe(true);
      }
    }
  });
});

describe('주제 묶음', () => {
  it('모든 category 가 묶음에 들고, 모르는 것은 재난', () => {
    const named = ['disaster', 'security', 'economy', 'climate'];
    for (const c of Object.keys(CATEGORY_LABEL)) expect(named, c).toContain(groupOf(c));
    expect(groupOf('manmade')).toBe('disaster');
    expect(groupOf('constructor')).toBe('disaster');
    expect(groupOf('shipyard')).toBe('security');
    expect(groupOf('sea-ice')).toBe('climate');
  });

  const it_ = (id: string, kind: BoardItem['kind'], category: string, occurredAt?: string): BoardItem =>
    ({ id, kind, category, title: id, summary: '', lng: 0, lat: 0, occurredAt, source: { name: 'x' } });
  const list = [it_('q', 'event', 'earthquake', '2026-12-10'), it_('n', 'watchpoint', 'shipyard'), it_('p', 'insight', 'port', '2026-01-01')];

  it('filterItems: 전체·알림은 다, 주제는 그 주제만, 종류도 그대로 받는다', () => {
    expect(filterItems(list, 'all')).toHaveLength(3);
    expect(filterItems(list, 'alert')).toHaveLength(3);
    expect(filterItems(list, 'security').map((i) => i.id)).toEqual(['n']);
    expect(filterItems(list, 'event').map((i) => i.id)).toEqual(['q']);
  });

  it('sortByRank: 감시 지점 → Insight → 외부 사건', () => {
    expect(sortByRank(list).map((i) => i.id)).toEqual(['n', 'p', 'q']);
  });
});

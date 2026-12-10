// src/lib/pulse/agent/scenarios.test.ts
import { describe, it, expect } from 'vitest';
import { pickScenario, runAgent } from './scenarios';
import type { AgentEvent } from '@/types/pulse';

async function collect(message: string, selectedId: string | null = null, selected?: { lng: number; lat: number; title: string }) {
  const events: AgentEvent[] = [];
  await runAgent({ message, context: { selectedId, selected } }, (e) => { events.push(e); }, { sleep: async () => {}, now: new Date('2026-12-10T06:00:00Z') });
  return events;
}

describe('pickScenario', () => {
  it.each([
    ['이 변화 분석하고 최신 영상 주문해줘', null, 'nampo-onestop'],
    ['남포 조선소 분석해줘', null, 'nampo-onestop'],
    ['분석하고 주문해줘', 'wp-nampo', 'nampo-onestop'],
    ['불탄 면적 분석해줘', null, 'santa-rosa-burn'],
    ['산타로사 산불 보여줘', null, 'santa-rosa-burn'],
    ['호르무즈 상황 알려줘', null, 'hormuz-brief'],
    ['구름 레이어 켜줘', null, 'layers'],
    ['야간 불빛 보여줘', null, 'layers'],
    ['이 지역 최근 영상 찾아줘', 'wp-busan', 'imagery-search'],
    ['안녕하세요', null, 'fallback'],
    ['남포 영상 찾아줘', null, 'imagery-search'],
    ['남포 조선소 보여줘', null, 'named-focus'],
    ['남포 위치 알려줘', null, 'named-focus'],
    ['이 변화 분석해줘', 'wp-busan', 'fallback'],
    ['이 산불 영상 찾아줘', 'eonet-123', 'imagery-search'],
    ['이 산불 분석해줘', 'eonet-123', 'fallback'],
    ['구름 레이어 꺼줘', null, 'layers'],
  ])('%s → %s', (msg, sel, expected) => {
    expect(pickScenario(msg, { selectedId: sel }).id).toBe(expected);
  });
});

describe('runAgent', () => {
  it('남포 원스톱: 이동 → 비교 → 영상 카드 → 견적 → 주문 → 분석 → 끝', async () => {
    const ev = await collect('이 변화 분석하고 최신 영상 주문해줘');
    const kinds = ev.map((e) =>
      e.type === 'card' ? `card:${e.card.kind}` : e.type === 'ui_action' ? `ui:${e.action.type}` : e.type);
    const order = ['ui:focus', 'ui:showCompare', 'card:imagery', 'card:quote', 'card:order', 'ui:showAnalysis', 'card:analysis'];
    let last = -1;
    for (const k of order) {
      const idx = kinds.indexOf(k, last + 1);
      expect(idx, k).toBeGreaterThan(last);
      last = idx;
    }
    expect(kinds.at(-1)).toBe('done');
    const quoteCard = ev.find((e) => e.type === 'card' && e.card.kind === 'quote');
    expect(quoteCard && quoteCard.type === 'card' && quoteCard.card.kind === 'quote' && quoteCard.card.quote.valid).toBe(true);
  });

  it('산불: 분석 카드 수치는 데이터 그대로', async () => {
    const ev = await collect('불탄 면적 분석해줘');
    const a = ev.find((e) => e.type === 'card' && e.card.kind === 'analysis');
    expect(a && a.type === 'card' && a.card.kind === 'analysis' && a.card.stats[0].value).toBe('7,428.8 ha');
  });

  it('레이어: setLayer ui_action', async () => {
    const ev = await collect('구름 레이어 켜줘');
    expect(ev.some((e) => e.type === 'ui_action' && e.action.type === 'setLayer' && e.action.layerId === 'clouds')).toBe(true);
  });

  it('레이어 끄기: setLayer on:false', async () => {
    const ev = await collect('구름 레이어 꺼줘');
    expect(ev.some((e) => e.type === 'ui_action' && e.action.type === 'setLayer' && e.action.layerId === 'clouds' && e.action.on === false)).toBe(true);
    expect(ev.some((e) => e.type === 'ui_action' && e.action.type === 'setLayer' && e.action.on === true)).toBe(false);
  });

  it('남포 위치만 물으면 주문하지 않고 이동·요약만', async () => {
    const ev = await collect('남포 위치 알려줘');
    expect(ev.some((e) => e.type === 'ui_action' && e.action.type === 'focus')).toBe(true);
    expect(ev.some((e) => e.type === 'card' && (e.card.kind === 'quote' || e.card.kind === 'order'))).toBe(false);
  });

  it('남포 영상 찾기: 선택 없이도 영상 카드만', async () => {
    const ev = await collect('남포 영상 찾아줘');
    expect(ev.some((e) => e.type === 'card' && e.card.kind === 'imagery')).toBe(true);
    expect(ev.some((e) => e.type === 'card' && e.card.kind === 'order')).toBe(false);
  });

  it('선택 항목 기준 영상 검색', async () => {
    const ev = await collect('이 지역 최근 영상 찾아줘', 'wp-busan');
    expect(ev.some((e) => e.type === 'ui_action' && e.action.type === 'setScenes')).toBe(true);
    expect(ev.some((e) => e.type === 'card' && e.card.kind === 'imagery')).toBe(true);
  });

  it('정적 데이터에 없는 사건도 위치로 영상 검색', async () => {
    const ev = await collect('이 지역 최근 영상 찾아줘', 'usgs-us6000uhet', { lng: 165.37, lat: -13.82, title: 'M4.9 지진' });
    expect(ev.some((e) => e.type === 'card' && e.card.kind === 'imagery' && e.card.scenes.length === 6)).toBe(true);
  });

  it('남포를 골라 두고 영상만 찾으면 주문까지 가지 않는다', () => {
    expect(pickScenario('이 지역 최근 영상 찾아줘', { selectedId: 'wp-nampo' }).id).toBe('imagery-search');
  });

  it('대본에 없는 질문: 예시 질문 카드', async () => {
    const ev = await collect('안녕하세요');
    expect(ev.some((e) => e.type === 'card' && e.card.kind === 'suggestions')).toBe(true);
    expect(ev.at(-1)?.type).toBe('done');
  });

  it('글자는 여러 조각으로 흐른다', async () => {
    const ev = await collect('안녕하세요');
    expect(ev.filter((e) => e.type === 'text').length).toBeGreaterThan(3);
  });
});

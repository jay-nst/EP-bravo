// src/lib/pulse/palette.ts
// 상황판 데이터 색 후보. DESIGN.md 팔레트에 묶지 않는다 (사용자 결정 2026-12-10).
// 글자·배경은 NDS 토큰, 여기 값은 지도 점·심각도·알림·분석 같은 데이터 표시에만 쓴다.
import type { BoardItemKind, ItemGroup, Severity } from '@/types/pulse';
import { groupOf } from './labels';

export interface Palette {
  id: 'a' | 'b' | 'c';
  name: string;
  high: string;
  medium: string;
  low: string;
  watchpoint: string;
  insight: string;
  alert: string;
  analysis: string;
  scene: string;
  /** 주제 묶음 색 (지도 점·피드 점) */
  group: Record<ItemGroup, string>;
}

export const PALETTES: Record<Palette['id'], Palette> = {
  a: {
    id: 'a', name: '관제실',
    high: '#ff4d4f', medium: '#ffa940', low: '#fadb14',
    watchpoint: '#36cfc9', insight: '#b37feb', alert: '#ff7a45', analysis: '#13c2c2', scene: '#40a9ff',
    group: { disaster: '#ff6b4a', security: '#36cfc9', economy: '#ffc53d', climate: '#73d13d' },
  },
  b: {
    id: 'b', name: '지구 관측',
    high: '#e5484d', medium: '#f5a524', low: '#8d99ae',
    watchpoint: '#2dd4bf', insight: '#a78bfa', alert: '#fb923c', analysis: '#22d3ee', scene: '#60a5fa',
    group: { disaster: '#e5484d', security: '#2dd4bf', economy: '#f5a524', climate: '#4ade80' },
  },
  c: {
    id: 'c', name: '터미널',
    high: '#ff3b30', medium: '#ff9500', low: '#ffd60a',
    watchpoint: '#0a84ff', insight: '#f5f5f7', alert: '#ff9f0a', analysis: '#30d158', scene: '#64d2ff',
    group: { disaster: '#ff3b30', security: '#0a84ff', economy: '#ffd60a', climate: '#30d158' },
  },
};

export function paletteFromParam(param: string | null): Palette {
  return param && Object.hasOwn(PALETTES, param) ? PALETTES[param as Palette['id']] : PALETTES.a;
}

/** 정보 화면(칸·등고선) 색 후보. ?grid=a|b|c 로 바꿔 본다. 위성 영상 위에 은은하게 (시티즈 스카이라인 정보 화면 정도) */
export interface InfoRamp {
  id: 'a' | 'b' | 'c';
  name: string;
  /** 관측 신선도 칸 속: 6시간 안 · 하루 안 · 사흘 안 · 일주일 안 (그보다 오래 못 본 칸은 그리지 않는다) */
  coverage: [string, string, string, string];
  /** 관측 신선도 칸 테두리 (같은 순서) */
  coverageLine: [string, string, string, string];
  /** 연소 강도 등고선: 낮음 · 중간 · 높음 · 매우 높음 */
  burn: [string, string, string, string];
  burnLine: string;
}

export const INFO_RAMPS: Record<InfoRamp['id'], InfoRamp> = {
  a: {
    id: 'a', name: '청록 관측',
    coverage: ['rgba(54,207,201,0.16)', 'rgba(54,207,201,0.1)', 'rgba(64,169,255,0.07)', 'rgba(120,140,200,0.04)'],
    coverageLine: ['rgba(54,207,201,0.32)', 'rgba(54,207,201,0.22)', 'rgba(64,169,255,0.16)', 'rgba(160,175,220,0.1)'],
    burn: ['rgba(250,219,20,0.35)', 'rgba(255,169,64,0.4)', 'rgba(255,77,79,0.45)', 'rgba(168,7,26,0.6)'],
    burnLine: 'rgba(255,236,200,0.7)',
  },
  b: {
    id: 'b', name: '신호등',
    coverage: ['rgba(74,222,128,0.16)', 'rgba(163,230,53,0.11)', 'rgba(250,204,21,0.08)', 'rgba(251,146,60,0.06)'],
    coverageLine: ['rgba(74,222,128,0.32)', 'rgba(163,230,53,0.24)', 'rgba(250,204,21,0.18)', 'rgba(251,146,60,0.14)'],
    burn: ['rgba(245,215,110,0.35)', 'rgba(245,165,36,0.4)', 'rgba(229,72,77,0.45)', 'rgba(122,31,43,0.6)'],
    burnLine: 'rgba(255,255,255,0.6)',
  },
  c: {
    id: 'c', name: '흰 선',
    coverage: ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)'],
    coverageLine: ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.13)', 'rgba(255,255,255,0.08)'],
    burn: ['rgba(255,214,10,0.35)', 'rgba(255,149,0,0.4)', 'rgba(255,59,48,0.45)', 'rgba(142,11,11,0.6)'],
    burnLine: 'rgba(255,255,255,0.75)',
  },
};

export function infoRampFromParam(param: string | null): InfoRamp {
  return param && Object.hasOwn(INFO_RAMPS, param) ? INFO_RAMPS[param as InfoRamp['id']] : INFO_RAMPS.a;
}

export function itemColor(p: Palette, kind: BoardItemKind, severity: Severity | undefined): string {
  if (kind === 'watchpoint') return p.watchpoint;
  if (kind === 'insight') return p.insight;
  return p[severity ?? 'low'];
}

export function groupColor(p: Palette, category: string): string {
  return p.group[groupOf(category)];
}

// src/lib/pulse/palette.ts
// 상황판 데이터 색 후보. DESIGN.md 팔레트에 묶지 않는다 (사용자 결정 2026-12-10).
// 글자·배경은 NDS 토큰, 여기 값은 지도 점·심각도·알림·분석 같은 데이터 표시에만 쓴다.
import type { BoardItemKind, Severity } from '@/types/pulse';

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
}

export const PALETTES: Record<Palette['id'], Palette> = {
  a: {
    id: 'a', name: '관제실',
    high: '#ff4d4f', medium: '#ffa940', low: '#fadb14',
    watchpoint: '#36cfc9', insight: '#b37feb', alert: '#ff7a45', analysis: '#13c2c2', scene: '#40a9ff',
  },
  b: {
    id: 'b', name: '지구 관측',
    high: '#e5484d', medium: '#f5a524', low: '#8d99ae',
    watchpoint: '#2dd4bf', insight: '#a78bfa', alert: '#fb923c', analysis: '#22d3ee', scene: '#60a5fa',
  },
  c: {
    id: 'c', name: '터미널',
    high: '#ff3b30', medium: '#ff9500', low: '#ffd60a',
    watchpoint: '#0a84ff', insight: '#f5f5f7', alert: '#ff9f0a', analysis: '#30d158', scene: '#64d2ff',
  },
};

export function paletteFromParam(param: string | null): Palette {
  return param && Object.hasOwn(PALETTES, param) ? PALETTES[param as Palette['id']] : PALETTES.a;
}

export function itemColor(p: Palette, kind: BoardItemKind, severity: Severity | undefined): string {
  if (kind === 'watchpoint') return p.watchpoint;
  if (kind === 'insight') return p.insight;
  return p[severity ?? 'low'];
}

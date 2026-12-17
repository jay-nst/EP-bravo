// src/lib/pulse/palette.test.ts
import { describe, it, expect } from 'vitest';
import { PALETTES, paletteFromParam, itemColor, groupColor, INFO_RAMPS, infoRampFromParam } from './palette';

describe('palette', () => {
  it('후보 3개, 모든 키가 #rrggbb', () => {
    expect(Object.keys(PALETTES)).toEqual(['a', 'b', 'c']);
    for (const p of Object.values(PALETTES)) {
      for (const v of [p.high, p.medium, p.low, p.watchpoint, p.insight, p.alert, p.analysis, p.scene, ...Object.values(p.group)]) {
        expect(v).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });
  it('알 수 없는 값은 a', () => {
    expect(paletteFromParam(null).id).toBe('a');
    expect(paletteFromParam('zzz').id).toBe('a');
    expect(paletteFromParam('c').id).toBe('c');
    for (const k of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(paletteFromParam(k).id, k).toBe('a');
    }
  });
  it('항목 색: 사건은 심각도, 감시 지점·Insight 는 고유색', () => {
    const p = PALETTES.a;
    expect(itemColor(p, 'event', 'high')).toBe(p.high);
    expect(itemColor(p, 'event', undefined)).toBe(p.low);
    expect(itemColor(p, 'watchpoint', 'high')).toBe(p.watchpoint);
    expect(itemColor(p, 'insight', undefined)).toBe(p.insight);
  });

  it('묶음 색: 4묶음 모두 있고 category 로 찾는다', () => {
    for (const p of Object.values(PALETTES)) expect(Object.keys(p.group).sort()).toEqual(['climate', 'disaster', 'economy', 'security']);
    expect(groupColor(PALETTES.a, 'shipyard')).toBe(PALETTES.a.group.security);
  });
});

describe('infoRamp', () => {
  it('?grid= 후보, 모르는 값은 a', () => {
    expect(infoRampFromParam(null).id).toBe('a');
    expect(infoRampFromParam('b').id).toBe('b');
    expect(infoRampFromParam('toString').id).toBe('a');
  });
  it('칸 4단계(속·테두리)·등고선 4단계', () => {
    for (const r of Object.values(INFO_RAMPS)) {
      expect(r.coverage).toHaveLength(4);
      expect(r.coverageLine).toHaveLength(4);
      expect(r.burn).toHaveLength(4);
    }
  });
});

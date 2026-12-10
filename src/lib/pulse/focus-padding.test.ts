// src/lib/pulse/focus-padding.test.ts
import { describe, it, expect } from 'vitest';
import { focusPadding } from './focus-padding';

describe('focusPadding', () => {
  it('피드·상세 카드·Agent 패널이 모두 열리면 양옆을 비운다', () => {
    const p = focusPadding({ feedOpen: true, detailOpen: true, agentOpen: true }, 1600);
    expect(p.left).toBe(348);
    expect(p.right).toBe(16 + 352 + 392);
  });

  it('패널이 없으면 바깥 여백만', () => {
    const p = focusPadding({ feedOpen: false, detailOpen: false, agentOpen: false }, 1600);
    expect(p.left).toBe(16);
    expect(p.right).toBe(16);
  });

  it('좁은 화면에서는 가운데 영역이 최소 240px 남도록 줄인다', () => {
    const p = focusPadding({ feedOpen: true, detailOpen: true, agentOpen: true }, 900);
    expect(900 - p.left - p.right).toBeGreaterThanOrEqual(240);
    expect(p.left).toBeGreaterThanOrEqual(0);
    expect(p.right).toBeGreaterThanOrEqual(0);
  });
});

// src/lib/pulse/focus-padding.ts
// 지점으로 이동할 때 패널에 가리지 않도록 빈 영역 가운데로 보낸다.
// 폭은 PulseBoard 배치와 같다: 바깥 여백 16, 패널 사이 12, 피드 320, 상세 카드 340, Agent 패널 380.

const EDGE = 16;
const GAP = 12;
const MIN_CENTER = 240;

export interface PanelsOpen {
  feedOpen: boolean;
  detailOpen: boolean;
  agentOpen: boolean;
}

export function focusPadding(p: PanelsOpen, width: number): { top: number; bottom: number; left: number; right: number } {
  let left = EDGE + (p.feedOpen ? 320 + GAP : 0);
  let right = EDGE + (p.detailOpen ? 340 + GAP : 0) + (p.agentOpen ? 380 + GAP : 0);
  const room = width - MIN_CENTER;
  if (left + right > room) {
    const scale = Math.max(room, 0) / (left + right);
    left = Math.floor(left * scale);
    right = Math.floor(right * scale);
  }
  return { top: 88, bottom: 120, left, right };
}

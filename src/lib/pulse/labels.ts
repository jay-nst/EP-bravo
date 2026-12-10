// src/lib/pulse/labels.ts
import type { BoardItemKind } from '@/types/pulse';

export const KIND_LABEL: Record<BoardItemKind, string> = {
  event: '사건',
  watchpoint: '감시 지점',
  insight: 'Insight',
};

export const CATEGORY_LABEL: Record<string, string> = {
  earthquake: '지진',
  wildfire: '산불',
  volcano: '화산',
  'severe-storm': '폭풍',
  flood: '홍수',
  'sea-ice': '해빙',
  'dust-haze': '먼지·연무',
  drought: '가뭄',
  landslide: '산사태',
  shipyard: '조선소',
  naval: '해군 기지',
  port: '항만',
  chokepoint: '해상 요충지',
  methane: '메탄',
  nuclear: '핵시설',
  industry: '산업 시설',
  'border-economy': '남북 경협',
  agriculture: '농업',
  forest: '산림',
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABEL[category] ?? category;
}

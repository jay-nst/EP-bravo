// src/lib/pulse/agent/scenarios.ts
// 1단계 Agent: 대본 엔진. 질문 패턴 → 도구 호출 순서 + 사람이 다듬은 문장.
// 도구는 실제 함수를 부르므로 카탈로그 결과·견적은 함수가 만든다 (설계 §3 1단계).
import type { AgentEvent, AgentRequest, PulseAction } from '@/types/pulse';
import { findItem, STATIC_ITEMS } from '../items';
import { findLayer } from '../layers';
import { orderFromQuote, quoteForItem, searchImageryAt, searchImageryForItem } from './tools';

type Emit = (e: AgentEvent) => void | Promise<void>;

export interface RunOptions {
  sleep?: (ms: number) => Promise<void>;
  now?: Date;
}

interface Ctx {
  emit: Emit;
  sleep: (ms: number) => Promise<void>;
  now: Date;
  selectedId: string | null;
  selected?: { lng: number; lat: number; title: string };
  message: string;
}

export interface Scenario {
  id: string;
  match: (message: string, ctx: { selectedId: string | null }) => boolean;
  run: (ctx: Ctx) => Promise<void>;
}

export const SUGGESTED_QUESTIONS = [
  '남포 조선소 변화 분석하고 최신 영상 주문해줘',
  '산타로사 섬 불탄 면적 분석해줘',
  '야간 불빛 레이어 켜줘',
];

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function say(ctx: Ctx, text: string) {
  for (let i = 0; i < text.length; i += 3) {
    await ctx.emit({ type: 'text', delta: text.slice(i, i + 3) });
    await ctx.sleep(18);
  }
  await ctx.emit({ type: 'text', delta: '\n\n' });
}

async function tool<T>(ctx: Ctx, name: string, label: string, fn: () => T, workMs = 700): Promise<T> {
  await ctx.emit({ type: 'tool_status', tool: name, label, state: 'start' });
  await ctx.sleep(workMs);
  const result = fn();
  await ctx.emit({ type: 'tool_status', tool: name, label, state: 'done' });
  return result;
}

async function ui(ctx: Ctx, action: PulseAction) {
  await ctx.emit({ type: 'ui_action', action });
}

async function focusItem(ctx: Ctx, itemId: string, zoom = 11) {
  const item = findItem(itemId);
  if (!item) return;
  await ui(ctx, { type: 'focus', lng: item.lng, lat: item.lat, zoom, itemId });
}

/** 메시지에 이름(제목 첫 단어)이 나온 감시 지점. 인사이트 글은 제외 */
function namedItem(message: string) {
  const m = message.toLowerCase();
  return STATIC_ITEMS.find((i) => {
    const key = i.title.split(/\s+/)[0].toLowerCase();
    return i.id.startsWith('wp-') && key.length >= 2 && m.includes(key);
  });
}

const nampoOnestop: Scenario = {
  id: 'nampo-onestop',
  match: (m, c) =>
    (/남포/.test(m) ||
      c.selectedId === 'wp-nampo' ||
      (/이 변화/.test(m) && c.selectedId === null)) &&
    /(분석|주문|변화)/.test(m),
  run: async (ctx) => {
    const id = 'wp-nampo';
    await say(ctx, '남포 조선소로 이동해서 전후 영상부터 띄우겠습니다.');
    await focusItem(ctx, id, 12.5);
    await ctx.sleep(1800);
    await ui(ctx, { type: 'showCompare', itemId: id });
    await say(ctx, '2025년 4월과 2026년 4월 영상입니다. 조선소 안벽에 대형 함정이 새로 들어와 있습니다. 같은 범위의 최신 EP 영상을 찾아볼게요.');
    const scenes = await tool(ctx, 'search_imagery', 'EP 카탈로그에서 영상 검색 중', () => searchImageryForItem(id, ctx.now), 1200);
    await ui(ctx, { type: 'setScenes', scenes });
    await ctx.emit({ type: 'card', card: { kind: 'imagery', scenes } });
    const best = scenes.find((s) => s.satellite === 'spaceeye-t') ?? scenes[0];
    if (!best) {
      await say(ctx, '지금은 조건에 맞는 영상을 찾지 못했습니다. 잠시 뒤에 다시 요청해 주세요.');
      return;
    }
    await say(ctx, `가장 최근 고해상도 영상은 ${best.acquiredAt.slice(0, 10)} SpaceEye-T 장면입니다. 이 범위로 견적을 내겠습니다.`);
    const q = await tool(ctx, 'quote_order', '견적 계산 중', () => quoteForItem(id, 'spaceeye-t'));
    if (!q) {
      await say(ctx, '견적을 계산하지 못해 주문은 진행하지 않았습니다. 잠시 뒤에 다시 요청해 주세요.');
      return;
    }
    await ctx.emit({ type: 'card', card: { kind: 'quote', quote: q } });
    if (!q.valid) {
      await say(ctx, '이 범위는 주문 조건을 채우지 못해 주문은 진행하지 않았습니다. 범위를 조정해 다시 요청해 주세요.');
      return;
    }
    const order = await tool(ctx, 'place_order', '주문 접수 중', () => orderFromQuote(q, ctx.now), 900);
    await ctx.emit({ type: 'card', card: { kind: 'order', order } });
    await say(ctx, '주문을 마쳤습니다. 영상이 들어오기 전에 지금 있는 영상으로 변화 탐지를 먼저 돌려 보겠습니다.');
    const item = findItem(id)!;
    await tool(ctx, 'run_analysis', '변화 탐지 분석 중', () => null, 1600);
    await ui(ctx, { type: 'showAnalysis', itemId: id, analysisType: 'change-detection' });
    await ctx.emit({ type: 'card', card: { kind: 'analysis', title: '변화 탐지 결과', summary: item.analysis!.summary, stats: item.analysis!.stats } });
    await say(ctx, '지도에 변화 구역 네 곳을 표시했습니다. 새 영상이 들어오면 같은 방식으로 다시 비교해 드릴게요.');
  },
};

const santaRosaBurn: Scenario = {
  id: 'santa-rosa-burn',
  match: (m, c) =>
    /(산타로사|santa rosa)/i.test(m) ||
    (/(산불|불탄)/.test(m) && (c.selectedId === null || c.selectedId === 'wp-santa-rosa')) ||
    (c.selectedId === 'wp-santa-rosa' && /분석/.test(m)),
  run: async (ctx) => {
    const id = 'wp-santa-rosa';
    await say(ctx, '산타로사 섬으로 이동하겠습니다.');
    await focusItem(ctx, id, 9.6);
    await ctx.sleep(1800);
    await ui(ctx, { type: 'showCompare', itemId: id });
    await say(ctx, '4월 20일과 6월 9일 영상입니다. 섬 동쪽 절반이 짙은 갈색으로 그을렸습니다. 두 영상으로 연소 강도를 계산하겠습니다.');
    const item = findItem(id)!;
    await tool(ctx, 'run_analysis', '연소 강도(dNBR) 계산 중', () => null, 1600);
    await ui(ctx, { type: 'showAnalysis', itemId: id, analysisType: 'burn-area' });
    await ctx.emit({ type: 'card', card: { kind: 'analysis', title: '산불 피해 분석', summary: item.analysis!.summary, stats: item.analysis!.stats } });
    if (item.news?.length) await ctx.emit({ type: 'card', card: { kind: 'news', articles: item.news } });
    await say(ctx, '색이 진할수록 피해가 큰 곳입니다. 복구 상황을 보려면 최신 영상을 찾아 드릴 수 있어요.');
  },
};

const hormuzBrief: Scenario = {
  id: 'hormuz-brief',
  match: (m) => /(호르무즈|유조선)/.test(m),
  run: async (ctx) => {
    const id = 'wp-hormuz';
    await focusItem(ctx, id, 7.5);
    const item = findItem(id)!;
    await say(ctx, `${item.title}: ${item.summary}`);
    if (item.news?.length) await ctx.emit({ type: 'card', card: { kind: 'news', articles: item.news } });
    await say(ctx, '관련 분석 글 "호르무즈 해협 봉쇄 후 원유 이동 경로 위성 분석"도 함께 보실 수 있습니다.');
  },
};

const LAYER_WORDS: [RegExp, string][] = [
  [/구름/, 'clouds'],
  [/(야간|불빛)/, 'nightlights'],
  [/(실제 색|트루컬러|오늘.*영상)/, 'truecolor'],
  [/(대기질|미세먼지)/, 'air-quality'],
  [/(교통|도로)/, 'traffic'],
];

const layers: Scenario = {
  id: 'layers',
  match: (m) => /(레이어|구름|야간|불빛|대기질|미세먼지|교통)/.test(m) && !/(영상.*(찾|검색))/.test(m),
  run: async (ctx) => {
    const hit = LAYER_WORDS.find(([re]) => re.test(ctx.message));
    const layerId = hit?.[1] ?? 'truecolor';
    const def = findLayer(layerId)!;
    const off = /(꺼|끄|숨겨|없애)/.test(ctx.message);
    await ui(ctx, { type: 'setLayer', layerId, on: !off });
    if (off) {
      await say(ctx, `${def.label} 레이어를 껐습니다.`);
      return;
    }
    if (def.group === 'global') await ui(ctx, { type: 'focus', lng: 127, lat: 30, zoom: 1.8 });
    else await ui(ctx, { type: 'focus', lng: 127.5, lat: 36.3, zoom: 6.2 });
    await say(ctx, `${def.label} 레이어를 켰습니다. 레이어 버튼에서 다른 레이어도 겹쳐 볼 수 있습니다.`);
  },
};

const imagerySearch: Scenario = {
  id: 'imagery-search',
  match: (m, c) => /영상/.test(m) && /(찾|검색|있)/.test(m) && (c.selectedId !== null || !!namedItem(m)),
  run: async (ctx) => {
    const id = namedItem(ctx.message)?.id ?? ctx.selectedId!;
    const item = findItem(id);
    const title = item?.title ?? ctx.selected?.title;
    if (!item && !ctx.selected) {
      await say(ctx, '지도에서 지점을 먼저 골라 주세요. 고른 지점 주변의 영상을 찾아 드립니다.');
      return;
    }
    await say(ctx, `${title} 주변의 최근 30일 영상을 찾겠습니다.`);
    const scenes = await tool(ctx, 'search_imagery', 'EP 카탈로그에서 영상 검색 중',
      () => (item ? searchImageryForItem(id, ctx.now) : searchImageryAt(ctx.selected!.lng, ctx.selected!.lat, id, ctx.now)), 1200);
    await ui(ctx, { type: 'setScenes', scenes });
    await ctx.emit({ type: 'card', card: { kind: 'imagery', scenes } });
    await say(ctx, `${scenes.length}장을 찾았습니다. 카드에 마우스를 올리면 지도에서 촬영 범위가 강조됩니다.`);
  },
};

const namedFocus: Scenario = {
  id: 'named-focus',
  match: (m) => !!namedItem(m),
  run: async (ctx) => {
    const item = namedItem(ctx.message)!;
    await focusItem(ctx, item.id, 10);
    await say(ctx, `${item.title}: ${item.summary}`);
  },
};

const fallback: Scenario = {
  id: 'fallback',
  match: () => true,
  run: async (ctx) => {
    await say(ctx, '지금은 시연용 질문에 답할 수 있습니다. 아래 질문으로 시작해 보세요.');
    await ctx.emit({ type: 'card', card: { kind: 'suggestions', questions: SUGGESTED_QUESTIONS } });
  },
};

// 순서가 우선순위다
const SCENARIOS: Scenario[] = [nampoOnestop, santaRosaBurn, hormuzBrief, imagerySearch, layers, namedFocus, fallback];

export function pickScenario(message: string, ctx: { selectedId: string | null }): Scenario {
  return SCENARIOS.find((s) => s.match(message, ctx))!;
}

export async function runAgent(req: AgentRequest, emit: Emit, opts: RunOptions = {}): Promise<void> {
  const ctx: Ctx = {
    emit,
    sleep: opts.sleep ?? defaultSleep,
    now: opts.now ?? new Date(),
    selectedId: req.context.selectedId,
    selected: req.context.selected,
    message: req.message,
  };
  try {
    await pickScenario(req.message, req.context).run(ctx);
  } catch (err) {
    await emit({ type: 'error', message: err instanceof Error ? err.message : '알 수 없는 오류' });
  }
  await emit({ type: 'done' });
}

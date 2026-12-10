# EP Pulse 1단계(청사진) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/pulse` 에 지구본 상황판(실제 사건 + 감시 지점 + Insight + 연속 알림 + 지표 띠 + NASA 레이어)과 대표 건 두 개(남포 조선소, 산타로사 산불)의 Agent 원스톱 흐름을 만들어, 내부 발표에서 처음부터 끝까지 실패 없이 도는 청사진 시연을 완성한다.

**Architecture:** 데이터는 `src/lib/pulse/` 의 순수 모듈(실데이터 변환, 정적 데이터, 카탈로그 생성, 지표, 레이어 목록, 대본 엔진)로 두고 단위 테스트한다. 화면은 `src/components/pulse/` 에서 `PulseContext`(Context + useReducer) 하나를 공유한다. Agent 는 `/api/pulse/agent` SSE 로 대본 엔진의 신호를 흘리고, 화면은 `ui_action` 을 같은 reducer 로 dispatch 한다.

**Tech Stack:** Next.js 16 App Router, React 19, mapbox-gl 3.25(globe 투영), Tailwind v4 + NDS(`@naraspace-technology/nds`, 간격 단위 1px), Vitest 4.

**설계 문서:** `docs/PULSE_DESIGN.md` — 이 계획은 그 문서의 1단계다.

---

## 계획 단계에서 정한 것 (설계 문서 갱신 포함)

| 항목 | 결정 | 근거 |
|---|---|---|
| 이름·경로 | 코드·자산 모두 `pulse` (`src/lib/pulse`, `src/components/pulse`, `src/types/pulse.ts`, `/api/pulse/*`, `public/pulse/`) | 이름 확정 |
| 뉴스 | 1단계는 **항목에 직접 붙인 실제 기사 링크**(`news`)만. GDELT 는 2단계로 | 이 PC 에서 GDELT 가 "5초당 1회" 차단 응답만 돌려줌 (2026-12-10 실측). 발표 안정성 우선 |
| NASA GIBS 레이어 | 실제 색 `VIIRS_NOAA20_CorrectedReflectance_TrueColor`(L9, jpg), 구름 `MODIS_Aqua_Cloud_Fraction_Day`(L6, png), 야간 불빛 `VIIRS_Black_Marble`(L8, png, 2016-01-01). 시간은 `default` | 2026-12-10 실측 200 + CORS `*`. 날짜를 박으면 404 (자료마다 최신일이 다름). 열점은 벡터 타일이라 제외 |
| 진행 중 사건 애니메이션 | 기존 `LayerAnimationController` 를 고치지 않고 `src/lib/pulse/pulse-animation.ts` 를 새로 만든다 | 기존 컨트롤러는 `magnitude` 속성·고정 id 에 묶여 있음. 기존 코드 무수정 원칙 |
| 전후 영상 | 남포 5곳 S3 원본(약 8MB PNG, 상단 제목 띠 포함 인포그래픽)을 잘라 `public/pulse/*.webp` 로. 지도 배치는 `placement`(중심·폭 km)로 적고 모서리는 계산. 배치가 없는 항목은 떠 있는 패널 슬라이더 | 원본 확인 결과 제목 띠·범례·탐지 상자가 박혀 있음, 출처 Planet Labs |
| 알림 문구 | 위성 이름을 넣지 않는다 | 남포 영상 출처가 Planet Labs |
| 견적 통화 | USD (`$`) | 운영 EP·주문 튜토리얼과 같음 |
| 색 | `src/lib/pulse/palette.ts` 에 후보 3개, `?palette=a|b|c` 로 바꿔 보며 마지막 확인에서 사용자가 고른다 | 실제 화면 위에서 고르는 게 정확 |
| 기존 `/map` | 삭제. 링크 9곳 → `/pulse`, `next.config.ts` 에 `/map → /pulse` 리다이렉트 | 사용자 지시 |
| 헤더 | 데스크톱·모바일 내비 맨 앞에 `Pulse` | 사용자 지시 |
| 홈 진입점 | 홈 "오늘의 지구" 패널 버튼을 `Core` → `Pulse` 로 | 지도 미니맵 패널이라 자연스러운 자리 |

## 공통 규칙 (모든 태스크)

- 작업 위치: `C:\Users\jayoh\Documents\Claude Code\260619_Code\earthpaper-map-board` (브랜치 `feat/map-board`). 다른 폴더의 저장소는 건드리지 않는다.
- Next.js 16 은 학습 데이터와 다르다(`AGENTS.md`). 라우트 핸들러·스트리밍을 쓰기 전에 `node_modules/next/dist/docs/` 의 해당 문서를 읽는다.
- NDS 컴포넌트를 쓰기 전에 문서·예제를 읽는다: `gh api repos/Naraspace-Technology/nds/contents/src/lib/components/<name>/<Name>.docs.mdx --jq .content | base64 -d`. NDS 컴포넌트에 색을 덧칠하지 않는다. 이 계획은 `Spinner` 만 쓴다.
- **Tailwind 간격 단위는 1px** (`p-16` = 16px, `gap-8` = 8px).
- 타이포 클래스는 `src/styles/nds/typography.css` 에 정의된 것만 (`text-body-xs-medium`·`text-heading-sm` 없음). 굵게는 `text-body-xs-regular font-medium`.
- React 컴포넌트(Task 16~19)는 `npm run lint` 도 통과해야 한다. eslint-plugin-react-hooks 7 의 `react-hooks/refs`·`react-hooks/purity` 가 오류다: **렌더 중에 `ref.current = …` 쓰기, `Date.now()`·`Math.random()` 호출 금지** — effect·이벤트 핸들러·`useState(() => …)` 초기화 함수 안에서만.
- `any` 금지. 기존 함수 시그니처 변경 금지(확장 prop 만).
- 화면 문구: 제목·라벨은 명사형, 설명은 존댓말, 번역투 금지. 제목 아래 설명 문장(소제목)을 달지 않는다.
- `.env*` 파일 내용을 읽거나 출력하지 않는다.
- 커밋 메시지 끝에 반드시:
  ```
  🤖 Generated with Claude Code

  Co-Authored-By: Claude <noreply@anthropic.com>
  ```

## 파일 구조

| 파일 | 책임 |
|---|---|
| `src/types/pulse.ts` | 공통 타입: `BoardItem`, `NewsArticle`, `ImageryScene`, `BoardAlert`, `PulseState`, `PulseAction`, `AgentEvent`, `AgentCard` |
| `src/lib/pulse/events.ts` | USGS·EONET 원본 → `BoardItem[]` 변환 |
| `src/lib/pulse/events-source.ts` | 서버 fetch + 5분 캐시 + 마지막 성공 값 + 번들 스냅샷 |
| `src/lib/pulse/__fixtures__/*.json` | 실제 응답 샘플 (테스트 + 스냅샷) |
| `src/lib/pulse/labels.ts` | 분류·종류 한국어 라벨 |
| `src/lib/pulse/geo.ts` | `cornersFromPlacement`, `imageBoxesToGeo`, `bboxOfCorners`, `bboxPolygon` |
| `src/lib/pulse/insights.ts` | Insight 16개 |
| `src/lib/pulse/watchpoints.ts` | 감시 지점 24개 (전후 영상·분석 결과·뉴스 포함) |
| `src/lib/pulse/alerts.ts` | 연속 알림 대본 |
| `src/lib/pulse/items.ts` | 정적 항목 합치기·찾기 |
| `src/lib/pulse/catalog.ts` | EP 카탈로그 장면 생성, 견적, 주문 |
| `src/lib/pulse/metrics.ts` | 상단 지표 |
| `src/lib/pulse/palette.ts` | 색 후보 3개 |
| `src/lib/pulse/layers.ts` | 레이어 목록 (GIBS 3 + 한국 4) |
| `src/lib/pulse/state.ts` | `pulseReducer`, `initialPulseState` |
| `src/lib/pulse/map-layers.ts` | 지도 소스·레이어 추가, 항목 → GeoJSON |
| `src/lib/pulse/pulse-animation.ts` | 진행 중 사건 물결 |
| `src/lib/pulse/agent/sse.ts` | SSE 인코딩·파싱 |
| `src/lib/pulse/agent/tools.ts` | 서버 도구 (찾기·영상 검색·견적·주문) |
| `src/lib/pulse/agent/scenarios.ts` | 대본 엔진 |
| `src/app/api/pulse/events/route.ts` | 사건 API |
| `src/app/api/pulse/agent/route.ts` | Agent SSE API |
| `src/components/pulse/PulseContext.tsx` | Provider (state·dispatch·items·palette) |
| `src/components/pulse/PulseMap.tsx` | 지구본 지도, 회전, 이동, 강조, 분석 오버레이 |
| `src/components/pulse/CompareOverlay.tsx` | 전후 비교 (지도 canvas source / 떠 있는 패널) |
| `src/components/pulse/MetricsStrip.tsx` | 상단 지표 띠 |
| `src/components/pulse/FeedPanel.tsx` | 왼쪽 피드 |
| `src/components/pulse/AlertToast.tsx` | 알림 토스트 + 스케줄러 |
| `src/components/pulse/DetailCard.tsx` | 상세 카드 |
| `src/components/pulse/LayerButton.tsx` | 레이어 버튼 |
| `src/components/pulse/useAgent.ts` | Agent 대화 상태·스트림 |
| `src/components/pulse/AgentDock.tsx` | 하단 입력창 + 예시 칩 |
| `src/components/pulse/AgentPanel.tsx` | 오른쪽 대화 패널 |
| `src/components/pulse/AgentCards.tsx` | 카드 6종 |
| `src/components/pulse/PulseBoard.tsx` | Provider + 화면 배치 |
| `src/app/(main)/pulse/page.tsx`, `layout.tsx` | 페이지 조립·제목 |
| `scripts/prepare-pulse-images.mjs` | 전후 영상 자르기·줄이기 |

---

### Task 0: 작업 폴더 준비

**Files:** 없음 (환경)

- [ ] **Step 1: 의존성 설치**

Run: `cd "/c/Users/jayoh/Documents/Claude Code/260619_Code/earthpaper-map-board" && npm ci`
Expected: 오류 없이 끝남.

- [ ] **Step 2: 환경 파일 복사 (내용을 읽지 않는다)**

Run: `cp ../earthpaper/.env.local .env.local && ls -la .env.local`
Expected: 파일 크기만 출력. 내용은 출력하지 않는다.

- [ ] **Step 3: 기준선 확인**

Run: `npx tsc --noEmit && npm test`
Expected: 타입 오류 0, 기존 테스트 전부 PASS. 실패하면 멈추고 보고한다 (기준선이 깨진 상태에서 시작하지 않는다).

- [ ] **Step 4: Next 16 문서 확인**

Run: `ls node_modules/next/dist/docs/ && grep -ril "route handler\|ReadableStream" node_modules/next/dist/docs | head`
라우트 핸들러(`route.ts`)와 스트리밍 응답 문서를 읽고, 아래 태스크의 `export async function GET/POST` 형태가 맞는지 확인한다. 다르면 문서를 따른다.

---

### Task 1: 공통 타입

**Files:**
- Create: `src/types/pulse.ts`

- [ ] **Step 1: 타입 파일 작성**

```ts
import type { SatelliteType } from '@/types/database';

export type LngLat = [number, number];
/** Mapbox image/canvas source 순서: 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래 */
export type Corners = [LngLat, LngLat, LngLat, LngLat];
export type BBox = [number, number, number, number]; // west, south, east, north

export type BoardItemKind = 'event' | 'watchpoint' | 'insight';
export type Severity = 'low' | 'medium' | 'high';
export type AnalysisType = 'change-detection' | 'burn-area';

export interface NewsArticle {
  title: string;
  url: string;
  source: string;
  publishedAt: string; // YYYY-MM-DD
  lang: string;
}

/** 지도 위 배치: 중심 + 가로 폭(km). 세로는 이미지 비율로 계산 */
export interface ImagePlacement {
  center: LngLat;
  widthKm: number;
  aspect: number; // height / width (픽셀 비율)
}

export interface CompareImagery {
  before: { url: string; date: string };
  after: { url: string; date: string };
  credit: string;
  placement?: ImagePlacement; // 없으면 떠 있는 패널 슬라이더
}

/** 이미지 안 상대 좌표 상자 (0~1). 배치에서 경위도로 바꾼다 */
export interface ImageBox {
  x0: number; y0: number; x1: number; y1: number;
  label: string;
}

export interface ItemAnalysis {
  type: AnalysisType;
  boxes?: ImageBox[];
  overlayUrl?: string;
  summary: string;
  stats: { label: string; value: string }[];
}

export interface BoardItem {
  id: string;
  kind: BoardItemKind;
  title: string;
  summary: string;
  lng: number;
  lat: number;
  occurredAt?: string; // ISO
  category: string;
  severity?: Severity;
  active?: boolean;
  source: { name: string; url?: string };
  thumbnailUrl?: string;
  href?: string; // 저장소 안 깊은 Insight 페이지
  relatedIds?: string[];
  compare?: CompareImagery;
  analysis?: ItemAnalysis;
  news?: NewsArticle[];
}

export interface BoardAlert {
  id: string;
  itemId: string;
  message: string;
  delaySec: number; // 페이지 진입 후 몇 초에 뜨는지
}

export interface ImageryScene {
  id: string;
  satellite: SatelliteType;
  satelliteName: string;
  acquiredAt: string; // ISO
  cloudCover: number; // %
  gsdMeters: number;
  footprint: GeoJSON.Polygon;
  thumbnailUrl?: string;
}

export interface Quote {
  satellite: SatelliteType;
  satelliteName: string;
  areaKm2: number;
  price: number; // USD
  valid: boolean;
  reason?: string;
}

export interface Order {
  orderId: string;
  satelliteName: string;
  areaKm2: number;
  price: number;
  status: 'confirmed';
  eta: string; // YYYY-MM-DD
}

export type FeedFilter = 'all' | BoardItemKind | 'alert';

export interface PulseState {
  selectedId: string | null;
  hoveredId: string | null;
  feedFilter: FeedFilter;
  feedOpen: boolean;
  agentOpen: boolean;
  agentPinned: boolean;
  activeLayers: string[];
  spinning: boolean;
  focus: { lng: number; lat: number; zoom: number; seq: number } | null;
  compareId: string | null;
  analysis: { itemId: string; type: AnalysisType } | null;
  firedAlertIds: string[]; // 최신이 앞
  toastAlertId: string | null;
  scenes: ImageryScene[];
  highlightedSceneId: string | null;
  agentDraft: { text: string; seq: number } | null; // 버튼으로 Agent 에 질문 보내기
}

export type PulseAction =
  | { type: 'select'; id: string | null }
  | { type: 'hover'; id: string | null }
  | { type: 'setFeedFilter'; filter: FeedFilter }
  | { type: 'toggleFeed' }
  | { type: 'setAgentOpen'; open: boolean }
  | { type: 'toggleAgentPin' }
  | { type: 'setLayer'; layerId: string; on: boolean }
  | { type: 'setSpinning'; spinning: boolean }
  | { type: 'focus'; lng: number; lat: number; zoom?: number; itemId?: string }
  | { type: 'showCompare'; itemId: string | null }
  | { type: 'showAnalysis'; itemId: string; analysisType: AnalysisType }
  | { type: 'clearAnalysis' }
  | { type: 'fireAlert'; alertId: string }
  | { type: 'dismissToast' }
  | { type: 'setScenes'; scenes: ImageryScene[] }
  | { type: 'highlightScene'; id: string | null }
  | { type: 'askAgent'; text: string };

export type AgentCard =
  | { kind: 'imagery'; scenes: ImageryScene[] }
  | { kind: 'quote'; quote: Quote }
  | { kind: 'order'; order: Order }
  | { kind: 'analysis'; title: string; summary: string; stats: { label: string; value: string }[] }
  | { kind: 'news'; articles: NewsArticle[] }
  | { kind: 'suggestions'; questions: string[] };

export type AgentEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool_status'; tool: string; label: string; state: 'start' | 'done' | 'error' }
  | { type: 'ui_action'; action: PulseAction }
  | { type: 'card'; card: AgentCard }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface AgentRequest {
  message: string;
  context: {
    selectedId: string | null;
    /** 정적 데이터에 없는 항목(USGS·EONET 사건)도 영상 검색할 수 있게 위치를 같이 보낸다 */
    selected?: { lng: number; lat: number; title: string };
  };
}
```

- [ ] **Step 2: 타입 검사**

Run: `npx tsc --noEmit`
Expected: 오류 0.

- [ ] **Step 3: Commit**

```bash
git add src/types/pulse.ts
git commit -m "feat(pulse): shared types for the situation board"
```

---

### Task 2: 라벨과 좌표 도우미

**Files:**
- Create: `src/lib/pulse/labels.ts`, `src/lib/pulse/geo.ts`
- Test: `src/lib/pulse/geo.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/geo.test.ts
import { describe, it, expect } from 'vitest';
import { cornersFromPlacement, imageBoxesToGeo, bboxOfCorners, bboxPolygon, bboxAround } from './geo';

describe('cornersFromPlacement', () => {
  it('적도에서 폭 111.32km 는 경도 1도', () => {
    const c = cornersFromPlacement({ center: [0, 0], widthKm: 111.32, aspect: 0.5 });
    expect(c[0][0]).toBeCloseTo(-0.5, 3); // 왼쪽 위 경도
    expect(c[1][0]).toBeCloseTo(0.5, 3);  // 오른쪽 위 경도
    expect(c[0][1]).toBeCloseTo(0.25, 2); // 위쪽 위도 (높이 55.66km = 0.5도)
    expect(c[2][1]).toBeCloseTo(-0.25, 2);
  });

  it('위도 60도에서는 같은 폭이 경도로 두 배', () => {
    const c = cornersFromPlacement({ center: [10, 60], widthKm: 111.32, aspect: 1 });
    expect(c[1][0] - c[0][0]).toBeCloseTo(2, 2);
  });
});

describe('imageBoxesToGeo', () => {
  it('이미지 상대 좌표를 모서리 사이로 선형 변환한다', () => {
    const corners: [[number, number], [number, number], [number, number], [number, number]] =
      [[0, 10], [10, 10], [10, 0], [0, 0]];
    const fc = imageBoxesToGeo(corners, [{ x0: 0.1, y0: 0.2, x1: 0.3, y1: 0.4, label: 'A' }]);
    const ring = (fc.features[0].geometry as GeoJSON.Polygon).coordinates[0];
    expect(ring[0]).toEqual([1, 8]);   // x0,y0 → 경도 1, 위도 10-2
    expect(ring[2]).toEqual([3, 6]);   // x1,y1
    expect(ring).toHaveLength(5);
    expect(fc.features[0].properties?.label).toBe('A');
  });
});

describe('bbox helpers', () => {
  it('bboxOfCorners', () => {
    expect(bboxOfCorners([[0, 10], [10, 10], [10, 0], [0, 0]])).toEqual([0, 0, 10, 10]);
  });
  it('bboxPolygon 은 닫힌 고리', () => {
    const p = bboxPolygon([0, 0, 1, 2]);
    expect(p.coordinates[0]).toEqual([[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]]);
  });
  it('bboxAround 는 중심 기준 정사각형', () => {
    const [w, s, e, n] = bboxAround(0, 0, 111.32);
    expect(e - w).toBeCloseTo(1, 3);
    expect(n - s).toBeCloseTo(1, 3);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/geo.test.ts`
Expected: FAIL — `Cannot find module './geo'`.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/geo.ts
import type { BBox, Corners, ImageBox, ImagePlacement } from '@/types/pulse';

const KM_PER_DEG_LAT = 111.32;

function kmPerDegLng(lat: number): number {
  return KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

export function cornersFromPlacement(p: ImagePlacement): Corners {
  const [lng, lat] = p.center;
  const halfW = p.widthKm / 2 / kmPerDegLng(lat);
  const halfH = (p.widthKm * p.aspect) / 2 / KM_PER_DEG_LAT;
  return [
    [lng - halfW, lat + halfH],
    [lng + halfW, lat + halfH],
    [lng + halfW, lat - halfH],
    [lng - halfW, lat - halfH],
  ];
}

function lerpPoint(c: Corners, x: number, y: number): [number, number] {
  const [tl, tr, , bl] = c;
  const lng = tl[0] + (tr[0] - tl[0]) * x;
  const lat = tl[1] + (bl[1] - tl[1]) * y;
  return [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6];
}

export function imageBoxesToGeo(corners: Corners, boxes: ImageBox[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: boxes.map((b) => ({
      type: 'Feature',
      properties: { label: b.label },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          lerpPoint(corners, b.x0, b.y0),
          lerpPoint(corners, b.x1, b.y0),
          lerpPoint(corners, b.x1, b.y1),
          lerpPoint(corners, b.x0, b.y1),
          lerpPoint(corners, b.x0, b.y0),
        ]],
      },
    })),
  };
}

export function bboxOfCorners(c: Corners): BBox {
  const lngs = c.map((p) => p[0]);
  const lats = c.map((p) => p[1]);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

export function bboxPolygon([w, s, e, n]: BBox): GeoJSON.Polygon {
  return { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] };
}

export function bboxAround(lng: number, lat: number, sizeKm: number): BBox {
  const halfW = sizeKm / 2 / kmPerDegLng(lat);
  const halfH = sizeKm / 2 / KM_PER_DEG_LAT;
  return [lng - halfW, lat - halfH, lng + halfW, lat + halfH];
}
```

```ts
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
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/geo.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/geo.ts src/lib/pulse/geo.test.ts src/lib/pulse/labels.ts
git commit -m "feat(pulse): placement/bbox geo helpers and category labels"
```

---

### Task 3: 실제 사건 변환 (USGS·EONET)

**Files:**
- Create: `src/lib/pulse/__fixtures__/usgs-4.5_week.json`, `src/lib/pulse/__fixtures__/eonet-open.json`, `src/lib/pulse/events.ts`
- Test: `src/lib/pulse/events.test.ts`

- [ ] **Step 1: 실제 응답 저장 (상상으로 만들지 않는다)**

```bash
mkdir -p src/lib/pulse/__fixtures__
curl -s -m 30 "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson" \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const d=JSON.parse(s);d.features=d.features.slice(0,40);process.stdout.write(JSON.stringify(d))})" \
  > src/lib/pulse/__fixtures__/usgs-4.5_week.json
curl -s -m 30 "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30" \
  > src/lib/pulse/__fixtures__/eonet-open.json
node -e "console.log(require('./src/lib/pulse/__fixtures__/usgs-4.5_week.json').features.length, require('./src/lib/pulse/__fixtures__/eonet-open.json').events.length)"
```
Expected: 두 숫자 모두 0보다 크다 (2026-12-10 기준 USGS 97건 중 40건, EONET 약 38건).

- [ ] **Step 2: 실패하는 테스트 작성**

아래 인라인 객체는 2026-12-10 실제 응답에서 그대로 옮긴 것이다.

```ts
// src/lib/pulse/events.test.ts
import { describe, it, expect } from 'vitest';
import { normalizeUsgs, normalizeEonet, severityFromMagnitude, type UsgsFeed, type EonetResponse } from './events';
import usgsFixture from './__fixtures__/usgs-4.5_week.json';
import eonetFixture from './__fixtures__/eonet-open.json';

const NOW = Date.parse('2026-12-10T06:00:00Z');

const usgsOne: UsgsFeed = {
  features: [{
    id: 'us6000uhet',
    properties: {
      mag: 4.9, place: '227 km NW of Port-Olry, Vanuatu', time: 1796879388093,
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us6000uhet', alert: null,
    },
    geometry: { type: 'Point', coordinates: [165.3717, -13.8232, 10] },
  }],
};

const eonetOne: EonetResponse = {
  events: [{
    id: 'EONET_26968', title: 'Tropical Cyclone Kaani', link: 'https://eonet.gsfc.nasa.gov/api/v3/events/EONET_26968',
    closed: null,
    categories: [{ id: 'severeStorms', title: 'Severe Storms' }],
    sources: [{ id: 'JTWC', url: 'https://www.metoc.navy.mil/jtwc/products/io0626.tcw' }],
    geometry: [
      { date: '2026-12-08T06:00:00Z', type: 'Point', coordinates: [80.8, 3.6] },
      { date: '2026-12-09T06:00:00Z', type: 'Point', coordinates: [78.9, 1.4] },
    ],
  }],
};

describe('severityFromMagnitude', () => {
  it('규모 기준', () => {
    expect(severityFromMagnitude(6.1, null)).toBe('high');
    expect(severityFromMagnitude(5.4, null)).toBe('medium');
    expect(severityFromMagnitude(4.9, null)).toBe('low');
  });
  it('USGS alert orange/red 는 high', () => {
    expect(severityFromMagnitude(4.6, 'orange')).toBe('high');
    expect(severityFromMagnitude(4.6, 'red')).toBe('high');
    expect(severityFromMagnitude(4.6, 'green')).toBe('low');
  });
});

describe('normalizeUsgs', () => {
  it('지진 하나를 BoardItem 으로', () => {
    const [item] = normalizeUsgs(usgsOne, NOW);
    expect(item).toMatchObject({
      id: 'usgs-us6000uhet',
      kind: 'event',
      category: 'earthquake',
      title: 'M4.9 지진',
      summary: '227 km NW of Port-Olry, Vanuatu',
      lng: 165.3717,
      lat: -13.8232,
      severity: 'low',
      source: { name: 'USGS', url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us6000uhet' },
    });
    expect(item.occurredAt).toBe(new Date(1796879388093).toISOString());
  });
  it('24시간 이내면 active', () => {
    const recent = structuredClone(usgsOne);
    recent.features[0].properties.time = NOW - 3_600_000;
    expect(normalizeUsgs(recent, NOW)[0].active).toBe(true);
    const old = structuredClone(usgsOne);
    old.features[0].properties.time = NOW - 48 * 3_600_000;
    expect(normalizeUsgs(old, NOW)[0].active).toBe(false);
  });
  it('실제 응답 전체가 유효한 좌표로 변환된다', () => {
    const items = normalizeUsgs(usgsFixture as UsgsFeed, NOW);
    expect(items.length).toBe((usgsFixture as UsgsFeed).features.length);
    for (const i of items) {
      expect(Math.abs(i.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(i.lng)).toBeLessThanOrEqual(180);
    }
  });
});

describe('normalizeEonet', () => {
  it('가장 최근 좌표와 분류 라벨을 쓴다', () => {
    const [item] = normalizeEonet(eonetOne);
    expect(item).toMatchObject({
      id: 'eonet-EONET_26968',
      kind: 'event',
      category: 'severe-storm',
      title: 'Tropical Cyclone Kaani',
      lng: 78.9,
      lat: 1.4,
      severity: 'high',
      active: true,
      occurredAt: '2026-12-09T06:00:00Z',
      source: { name: 'JTWC', url: 'https://www.metoc.navy.mil/jtwc/products/io0626.tcw' },
    });
  });
  it('산불은 medium, 해빙은 low', () => {
    const fire = structuredClone(eonetOne);
    fire.events[0].categories = [{ id: 'wildfires', title: 'Wildfires' }];
    expect(normalizeEonet(fire)[0]).toMatchObject({ category: 'wildfire', severity: 'medium' });
    const ice = structuredClone(eonetOne);
    ice.events[0].categories = [{ id: 'seaLakeIce', title: 'Sea and Lake Ice' }];
    expect(normalizeEonet(ice)[0]).toMatchObject({ category: 'sea-ice', severity: 'low' });
  });
  it('실제 응답 전체 변환', () => {
    const items = normalizeEonet(eonetFixture as EonetResponse);
    expect(items.length).toBe((eonetFixture as EonetResponse).events.length);
    expect(items.every((i) => Number.isFinite(i.lng) && Number.isFinite(i.lat))).toBe(true);
  });
});
```

- [ ] **Step 3: 실패 확인**

Run: `npx vitest run src/lib/pulse/events.test.ts`
Expected: FAIL — `Cannot find module './events'`.

- [ ] **Step 4: 구현**

```ts
// src/lib/pulse/events.ts
import type { BoardItem, Severity } from '@/types/pulse';

export interface UsgsFeed {
  features: {
    id: string;
    properties: { mag: number; place: string; time: number; url: string; alert: string | null };
    geometry: { type: 'Point'; coordinates: number[] };
  }[];
}

interface EonetGeometry {
  date: string;
  type: string;
  coordinates: number[] | number[][][];
}

export interface EonetResponse {
  events: {
    id: string;
    title: string;
    link: string;
    closed: string | null;
    categories: { id: string; title: string }[];
    sources: { id: string; url: string }[];
    geometry: EonetGeometry[];
  }[];
}

const DAY_MS = 24 * 3_600_000;

export function severityFromMagnitude(mag: number, alert: string | null): Severity {
  if (alert === 'orange' || alert === 'red' || mag >= 6) return 'high';
  if (mag >= 5) return 'medium';
  return 'low';
}

export function normalizeUsgs(feed: UsgsFeed, now: number): BoardItem[] {
  return feed.features.map((f) => {
    const { mag, place, time, url, alert } = f.properties;
    const [lng, lat] = f.geometry.coordinates;
    return {
      id: `usgs-${f.id}`,
      kind: 'event',
      category: 'earthquake',
      title: `M${mag.toFixed(1)} 지진`,
      summary: place,
      lng,
      lat,
      occurredAt: new Date(time).toISOString(),
      severity: severityFromMagnitude(mag, alert),
      active: now - time < DAY_MS,
      source: { name: 'USGS', url },
    };
  });
}

const EONET_CATEGORY: Record<string, { category: string; severity: Severity }> = {
  wildfires: { category: 'wildfire', severity: 'medium' },
  severeStorms: { category: 'severe-storm', severity: 'high' },
  volcanoes: { category: 'volcano', severity: 'high' },
  floods: { category: 'flood', severity: 'medium' },
  seaLakeIce: { category: 'sea-ice', severity: 'low' },
};

function pointOf(g: EonetGeometry): [number, number] {
  if (g.type === 'Point') return g.coordinates as [number, number];
  const ring = (g.coordinates as number[][][])[0];
  const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return [lng, lat];
}

export function normalizeEonet(resp: EonetResponse): BoardItem[] {
  return resp.events
    .filter((e) => e.geometry.length > 0)
    .map((e) => {
      const latest = [...e.geometry].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
      const [lng, lat] = pointOf(latest);
      const catId = e.categories[0]?.id ?? 'other';
      const mapped = EONET_CATEGORY[catId] ?? { category: catId.toLowerCase(), severity: 'low' as Severity };
      const src = e.sources[0];
      return {
        id: `eonet-${e.id}`,
        kind: 'event' as const,
        category: mapped.category,
        title: e.title,
        summary: e.categories.map((c) => c.title).join(', '),
        lng,
        lat,
        occurredAt: latest.date,
        severity: mapped.severity,
        active: e.closed === null,
        source: src ? { name: src.id, url: src.url } : { name: 'NASA EONET', url: e.link },
      };
    });
}
```

- [ ] **Step 5: 통과 확인**

Run: `npx vitest run src/lib/pulse/events.test.ts`
Expected: PASS. `summary` 는 EONET 이 `description: null` 이라 분류 이름을 쓴다.

- [ ] **Step 6: Commit**

```bash
git add src/lib/pulse/events.ts src/lib/pulse/events.test.ts src/lib/pulse/__fixtures__
git commit -m "feat(pulse): normalize USGS and EONET feeds into board items"
```

---

### Task 4: 사건 API (캐시·스냅샷)

**Files:**
- Create: `src/lib/pulse/events-source.ts`, `src/app/api/pulse/events/route.ts`
- Test: `src/lib/pulse/events-source.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/events-source.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadEvents, __resetEventsCache } from './events-source';
import usgsFixture from './__fixtures__/usgs-4.5_week.json';
import eonetFixture from './__fixtures__/eonet-open.json';

function okJson(body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
}

describe('loadEvents', () => {
  beforeEach(() => __resetEventsCache());
  afterEach(() => vi.unstubAllGlobals());

  it('두 출처를 합친다', async () => {
    const fetchMock = vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture));
    vi.stubGlobal('fetch', fetchMock);
    const r = await loadEvents(Date.parse('2026-12-10T06:00:00Z'));
    expect(r.items.length).toBe(usgsFixture.features.length + eonetFixture.events.length);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('5분 안에는 캐시를 쓴다', async () => {
    const fetchMock = vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture));
    vi.stubGlobal('fetch', fetchMock);
    const t = Date.parse('2026-12-10T06:00:00Z');
    await loadEvents(t);
    await loadEvents(t + 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('모두 실패해도 번들 스냅샷으로 채운다', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network'))));
    const r = await loadEvents(Date.parse('2026-12-10T06:00:00Z'));
    expect(r.items.length).toBeGreaterThan(0);
  });

  it('새로 받기에 실패하면 마지막 성공 값을 유지한다', async () => {
    const t = Date.parse('2026-12-10T06:00:00Z');
    vi.stubGlobal('fetch', vi.fn((url: string) => okJson(url.includes('usgs') ? usgsFixture : eonetFixture)));
    const first = await loadEvents(t);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('x', { status: 500 }))));
    const second = await loadEvents(t + 10 * 60_000);
    expect(second.items.length).toBe(first.items.length);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/events-source.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/events-source.ts
import type { BoardItem } from '@/types/pulse';
import { normalizeEonet, normalizeUsgs, type EonetResponse, type UsgsFeed } from './events';
import usgsSnapshot from './__fixtures__/usgs-4.5_week.json';
import eonetSnapshot from './__fixtures__/eonet-open.json';

const USGS_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson';
const EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30';
const TTL_MS = 5 * 60_000;
const TIMEOUT_MS = 8_000;

interface CacheEntry { items: BoardItem[]; fetchedAt: number }
const cache: Record<'usgs' | 'eonet', CacheEntry | null> = { usgs: null, eonet: null };

export function __resetEventsCache() {
  cache.usgs = null;
  cache.eonet = null;
}

async function fetchJson<T>(url: string): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function loadSource(
  key: 'usgs' | 'eonet',
  now: number,
  fetcher: () => Promise<BoardItem[]>,
  snapshot: () => BoardItem[],
): Promise<BoardItem[]> {
  const hit = cache[key];
  if (hit && now - hit.fetchedAt < TTL_MS) return hit.items;
  try {
    const items = await fetcher();
    cache[key] = { items, fetchedAt: now };
    return items;
  } catch {
    return hit?.items ?? snapshot();
  }
}

export async function loadEvents(now: number = Date.now()): Promise<{ items: BoardItem[] }> {
  const [usgs, eonet] = await Promise.all([
    loadSource('usgs', now,
      async () => normalizeUsgs(await fetchJson<UsgsFeed>(USGS_URL), now),
      () => normalizeUsgs(usgsSnapshot as UsgsFeed, now)),
    loadSource('eonet', now,
      async () => normalizeEonet(await fetchJson<EonetResponse>(EONET_URL)),
      () => normalizeEonet(eonetSnapshot as EonetResponse)),
  ]);
  return { items: [...usgs, ...eonet] };
}
```

```ts
// src/app/api/pulse/events/route.ts
import { NextResponse } from 'next/server';
import { loadEvents } from '@/lib/pulse/events-source';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await loadEvents();
  return NextResponse.json(result);
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/events-source.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/events-source.ts src/lib/pulse/events-source.test.ts src/app/api/pulse/events
git commit -m "feat(pulse): events API with 5-min cache and bundled snapshot fallback"
```

---

### Task 5: 전후 영상 준비

**Files:**
- Create: `scripts/prepare-pulse-images.mjs`, `public/pulse/*.webp` (생성물)

- [ ] **Step 1: sharp 확인**

Run: `node -e "require('sharp'); console.log('sharp ok')"`
Expected: `sharp ok` (Next 의 선택 의존성). 실패하면 `npm i -D sharp` 후 다시 확인.

- [ ] **Step 2: 스크립트 작성**

S3 원본은 2250×1707 인포그래픽이고, 위쪽 약 12.2%(1707px 기준 약 208px)가 제목 띠다. 띠를 잘라 내고 가로 1600px webp 로 줄인다.

```js
// scripts/prepare-pulse-images.mjs
// 남포 등 북한 조선소 전후 영상(S3 원본, 약 8MB PNG)을 발표용으로 자르고 줄인다.
// 실행: node scripts/prepare-pulse-images.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const S3 = 'https://earthpaper.s3.ap-northeast-2.amazonaws.com/post/v2/editor/48';
const HEADER_RATIO = 0.122; // 제목 띠 높이 / 전체 높이
const OUT = 'public/pulse';

const IMAGES = [
  ['nampo-before', 'en-20250425-north-korea-nampo-port-and-nampo-shipyard.png'],
  ['nampo-after', 'en-20260430-north-korea-nampo-port-and-nampo-shipyard.png'],
  ['sinpo-before', 'en-20230907-north-korea-sinpo.png'],
  ['sinpo-after', 'en-20260402-north-korea-sinpo.png'],
  ['mayang-before', 'en-20231110-north-korea-mayang-do-naval-base.png'],
  ['mayang-after', 'en-20260402-north-korea-mayang-do-naval-base.png'],
  ['chongjin-before', 'en-20250523-north-korea-chongjin-shipyard.png'],
  ['chongjin-after', 'en-20260430-north-korea-chongjin-shipyard.png'],
  ['rajin-before', 'en-20250612-north-korea-rajin-port-satellite-imagery.png'],
  ['rajin-after', 'en-20260405-north-korea-rajin-port-satellite-imagery.png'],
];

await mkdir(OUT, { recursive: true });
for (const [name, file] of IMAGES) {
  const res = await fetch(`${S3}/${file}`);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(buf).metadata();
  const top = Math.round(meta.height * HEADER_RATIO);
  const out = await sharp(buf)
    .extract({ left: 0, top, width: meta.width, height: meta.height - top })
    .resize({ width: 1600 })
    .webp({ quality: 80 })
    .toBuffer();
  const outMeta = await sharp(out).metadata();
  await writeFile(`${OUT}/${name}.webp`, out);
  console.log(name, `${outMeta.width}x${outMeta.height}`, `${Math.round(out.length / 1024)}KB`);
}
```

- [ ] **Step 3: 실행**

Run: `node scripts/prepare-pulse-images.mjs`
Expected: 10줄 출력, 각 `1600x약1062`, 각 1MB 미만. **출력된 높이/폭 비율(aspect)을 기록한다** — Task 6 의 `placement.aspect` 에 쓴다 (예상 약 0.664).

- [ ] **Step 4: 눈으로 확인**

`public/pulse/nampo-after.webp` 를 Read 도구로 열어 위쪽 제목 띠("Apr 30, 2026 / Nampo Port...")가 잘려 나가고 범례 상자가 맨 위에 붙어 있는지 확인한다. 띠가 남았으면 `HEADER_RATIO` 를 0.005씩 올려 다시 실행한다. 영상이 잘렸으면 내린다. 다른 4곳도 한 장씩 확인한다 (템플릿이 같아야 한다).

- [ ] **Step 5: Commit**

```bash
git add scripts/prepare-pulse-images.mjs public/pulse
git commit -m "feat(pulse): crop and compress shipyard before/after imagery"
```

---

### Task 6: 정적 데이터 — Insight·감시 지점·알림

**Files:**
- Create: `src/lib/pulse/insights.ts`, `src/lib/pulse/watchpoints.ts`, `src/lib/pulse/alerts.ts`, `src/lib/pulse/items.ts`
- Test: `src/lib/pulse/items.test.ts`

- [ ] **Step 1: 실패하는 무결성 테스트 작성**

```ts
// src/lib/pulse/items.test.ts
import { describe, it, expect } from 'vitest';
import { STATIC_ITEMS, findItem } from './items';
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
      }
    }
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/items.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Insight 작성**

제목·링크·썸네일은 저장소에 이미 있는 운영 EP 글 정보(`src/lib/climate-content.ts` `CURATED_POSTS`, `src/lib/mock-dashboard.ts`, `src/app/(main)/northpaper/page.tsx`)에서 옮겼다. 좌표는 글이 다루는 장소의 대표 지점이다.

```ts
// src/lib/pulse/insights.ts
import type { BoardItem } from '@/types/pulse';

const S3 = 'https://earthpaper.s3.ap-northeast-2.amazonaws.com/post/v2/editor';
const EP = 'https://ep.naraspace.com/ko/post/contents';

function insight(i: Omit<BoardItem, 'kind' | 'source'> & { sourceUrl: string }): BoardItem {
  const { sourceUrl, ...rest } = i;
  return { ...rest, kind: 'insight', source: { name: 'EP Insight', url: sourceUrl } };
}

export const INSIGHTS: BoardItem[] = [
  insight({
    id: 'in-nk-shipyards', title: '위성이 포착한 북한 5대 조선소 구조 변화',
    summary: '남포·신포·마양도·청진·라진의 전후 영상으로 신형 구축함과 잠수함 활동을 추적했습니다.',
    category: 'shipyard', lng: 125.38, lat: 38.73, occurredAt: '2026-05-08T00:00:00Z',
    thumbnailUrl: '/pulse/nampo-after.webp', href: '/interactive/north-korean-shipyards',
    sourceUrl: `${EP}/satellite-imagery-changes-five-major-north-korean-shipyards-ports`,
    relatedIds: ['wp-nampo', 'wp-sinpo', 'wp-mayang', 'wp-chongjin', 'wp-rajin'],
  }),
  insight({
    id: 'in-iran-nuclear', title: '이란 핵시설 공습 피해 위성영상 분석',
    summary: '공습 전후 영상으로 포르도 시설의 피해 범위를 확인했습니다.',
    category: 'nuclear', lng: 50.995, lat: 34.884, occurredAt: '2026-07-05T08:00:00Z',
    thumbnailUrl: `${S3}/19/Thumbnail-airstrike-damage-to-irans-nuclear-facilities-the-truth-seen-from-satellite-imagery.png`,
    sourceUrl: `${EP}/airstrike-damage-to-irans-nuclear-facilities-the-truth-seen-from-satellite-imagery`,
    relatedIds: ['wp-fordow'],
  }),
  insight({
    id: 'in-kumgangsan', title: '금강산 관광지구 철거 현황과 전망',
    summary: '남측 시설 철거가 어디까지 진행됐는지 시기별 영상으로 정리했습니다.',
    category: 'border-economy', lng: 128.17, lat: 38.67, occurredAt: '2026-06-29T08:00:00Z',
    thumbnailUrl: `${S3}/21/Thumbnail-kumgangsan-tourist-area-demolition-status-and-outlook.png`,
    sourceUrl: `${EP}/kumgangsan-tourist-area-demolition-status-and-outlook`,
    relatedIds: ['wp-kumgangsan'],
  }),
  insight({
    id: 'in-kaesong', title: '개성공단 무단 가동과 사라진 버스',
    summary: '공단 안 차량 배치와 건물 사용 흔적으로 무단 가동 정황을 확인했습니다.',
    category: 'border-economy', lng: 126.60, lat: 37.95, occurredAt: '2026-06-18T00:00:00Z',
    sourceUrl: `${EP}/unauthorized-operation-caught-at-kaesong-industrial-complex_-along-with-disappeared-buses`,
    relatedIds: ['wp-kaesong'],
  }),
  insight({
    id: 'in-hormuz', title: '호르무즈 해협 봉쇄 후 원유 이동 경로 위성 분석',
    summary: '푸자이라·얀부 항으로 우회하는 유조선 흐름을 추적했습니다.',
    category: 'chokepoint', lng: 56.25, lat: 26.57, occurredAt: '2026-07-06T09:00:00Z',
    thumbnailUrl: `${S3}/43/Thumbnail-strait-of-hormuz-blockade-oil-rerouting-fujairah-yanbu.png`,
    sourceUrl: `${EP}/strait-of-hormuz-blockade-oil-rerouting-fujairah-yanbu`,
    relatedIds: ['wp-hormuz', 'wp-fujairah', 'wp-yanbu'],
  }),
  insight({
    id: 'in-tesla', title: 'Tesla 생산 변동과 주가 — 위성이 포착한 단서',
    summary: '공장 출고 대기 차량 수로 생산 변화를 앞서 읽었습니다.',
    category: 'industry', lng: 121.77, lat: 30.88, occurredAt: '2026-06-29T08:00:00Z',
    thumbnailUrl: `${S3}/9/Thumbnail-satellite-clues-to-teslas-production-shifts-and-stock-volatility.png`,
    sourceUrl: `${EP}/satellite-clues-to-teslas-production-shifts-and-stock-volatility`,
    relatedIds: ['wp-tesla-shanghai'],
  }),
  insight({
    id: 'in-santa-rosa', title: 'Santa Rosa Island 산불 확산 및 피해 범위 위성 추적',
    summary: '시계열 비교로 불탄 범위와 확산 경로를 산출했습니다.',
    category: 'wildfire', lng: -120.10, lat: 33.96, occurredAt: '2026-06-15T00:00:00Z',
    thumbnailUrl: `${S3}/54/Thumbnail-santa-rosa-island-wildfire-satellite-analysis.png`,
    sourceUrl: `${EP}/santa-rosa-island-wildfire-satellite-analysis`, href: '/climate',
    relatedIds: ['wp-santa-rosa'],
  }),
  insight({
    id: 'in-patagonia', title: '2026 파타고니아 산불 피해 분석 (64,468ha)',
    summary: 'dNBR로 피해 등급을 구분하고 확산 속도를 측정했습니다.',
    category: 'wildfire', lng: -71.6, lat: -42.2, occurredAt: '2026-03-10T00:00:00Z',
    thumbnailUrl: `${S3}/39/Thumbnail-2026-patagonia-wildfire-damage-analysis-64468ha-satellite-severity-spread-rate.png`,
    sourceUrl: `${EP}/2026-patagonia-wildfire-damage-analysis-64468ha-satellite-severity-spread-rate`,
  }),
  insight({
    id: 'in-gwangyang', title: '2026 전남 광양 산불 분석 (NDMI, dNBR)',
    summary: '피해 범위와 산림 건조 정도를 지수로 분석했습니다.',
    category: 'wildfire', lng: 127.70, lat: 34.94, occurredAt: '2026-03-28T00:00:00Z',
    thumbnailUrl: `${S3}/33/Thumbnail-2026-gwangyang-wildfire-ndmi-dnbr-analysis.png`,
    sourceUrl: `${EP}/2026-gwangyang-wildfire-ndmi-dnbr-analysis`,
  }),
  insight({
    id: 'in-jamaica', title: '자메이카 홍수 피해 위성영상 분석',
    summary: '통신과 도로가 끊긴 지역의 피해 면적을 분석하고 복구 순서를 제시했습니다.',
    category: 'flood', lng: -77.30, lat: 18.11, occurredAt: '2026-08-20T00:00:00Z',
    thumbnailUrl: `${S3}/46/Thumbnail-disaster-impact-jamaica-flood-damage-satellite-imagery.png`,
    sourceUrl: `${EP}/disaster-impact-jamaica-flood-damage-satellite-imagery`,
  }),
  insight({
    id: 'in-akosombo', title: '가나 Akosombo 댐 방류 및 Volta강 홍수 확산 분석',
    summary: '긴급 방류 이후 강 유역의 침수 범위를 추적했습니다.',
    category: 'flood', lng: 0.06, lat: 6.30, occurredAt: '2026-04-12T00:00:00Z',
    thumbnailUrl: `${S3}/41/Thumbnail-satellite-analysis-akosombo-dam-release-volta-river-flood-ghana.png`,
    sourceUrl: `${EP}/satellite-analysis-akosombo-dam-release-volta-river-flood-ghana`,
  }),
  insight({
    id: 'in-raja-ampat', title: 'Raja Ampat 니켈 채굴 허가 취소 후 산림 변화',
    summary: '허가가 취소된 뒤 산림 손실이 정말 멈췄는지 확인했습니다.',
    category: 'forest', lng: 130.52, lat: -0.23, occurredAt: '2026-07-22T00:00:00Z',
    thumbnailUrl: `${S3}/51/Thumbnail-indonesia-raja-ampat-nickel-mining-permits-forest-loss.png`,
    sourceUrl: `${EP}/indonesia-raja-ampat-nickel-mining-permits-forest-loss`,
  }),
  insight({
    id: 'in-corn', title: '미국 옥수수 수확량 예측 (97% 정확도 모델)',
    summary: 'Corn Belt 수확량을 위성으로 예측했습니다.',
    category: 'agriculture', lng: -93.6, lat: 41.6, occurredAt: '2026-02-03T00:00:00Z',
    thumbnailUrl: `${S3}/28/Thumbnail-corn-belt-yield-model-97pct-accuracy-satellite-forecast.png`,
    sourceUrl: `${EP}/2025-us-corn-yield-prediction`,
  }),
  insight({
    id: 'in-cocoa', title: '글로벌 초콜릿 가격 급등 — 코코아 작황 위성 분석',
    summary: '서아프리카 코코아 산지의 작황을 지켜봤습니다.',
    category: 'agriculture', lng: -5.3, lat: 6.9, occurredAt: '2026-01-15T00:00:00Z',
    thumbnailUrl: `${S3}/14/Thumbnail-global-chocolate-prices-soar-amid-plummeting-cocoa-stocks.png`,
    sourceUrl: `${EP}/global-chocolate-prices-soar-amid-plummeting-cocoa-stocks`,
  }),
  insight({
    id: 'in-permian-methane', title: '퍼미안 분지 메탄 플룸 — 위성 탐지 사례',
    summary: '석유·가스 시설에서 새어 나온 메탄 플룸을 영상으로 확인했습니다.',
    category: 'methane', lng: -102.3, lat: 31.9, occurredAt: '2026-09-20T00:00:00Z',
    thumbnailUrl: '/climate/methane-emit-permian.jpg', href: '/climate',
    sourceUrl: 'https://ep.naraspace.com/ko/post', relatedIds: ['wp-permian'],
  }),
  insight({
    id: 'in-uzbek-methane', title: '우즈베키스탄 가스전 메탄 누출 탐지',
    summary: '중앙아시아 가스전의 대형 누출 지점을 위성으로 찾았습니다.',
    category: 'methane', lng: 64.5, lat: 39.7, occurredAt: '2026-09-02T00:00:00Z',
    thumbnailUrl: '/climate/methane-emit-uzbekistan.jpg', href: '/climate',
    sourceUrl: 'https://ep.naraspace.com/ko/post', relatedIds: ['wp-uzbek-gas'],
  }),
];
```

> `in-permian-methane`·`in-uzbek-methane` 은 운영 EP 글이 아니라 저장소 `/climate` 사례라 `href: '/climate'` 이 주 링크다. 상세 카드는 `href` 가 있으면 그쪽을 먼저 보여준다(Task 15).

- [ ] **Step 4: 감시 지점 작성**

남포 `placement` 는 첫 추정값이다. Task 18 에서 위성 배경지도와 해안선을 맞춰 고친다. `aspect` 는 Task 5 Step 3 에서 기록한 값으로 바꾼다. 남포 분석 상자는 `nampo-after.webp`(제목 띠를 자른 영상)에서 눈으로 잰 상대 좌표다.

```ts
// src/lib/pulse/watchpoints.ts
import type { BoardItem, CompareImagery } from '@/types/pulse';

const NK_ASPECT = 0.664; // Task 5 Step 3 출력 높이/폭으로 교체
const PLANET = 'Image © Planet Labs PBC · 분석 NARA SPACE';

function nkCompare(site: string, before: string, after: string, placement?: CompareImagery['placement']): CompareImagery {
  return {
    before: { url: `/pulse/${site}-before.webp`, date: before },
    after: { url: `/pulse/${site}-after.webp`, date: after },
    credit: PLANET,
    placement,
  };
}

function wp(i: Omit<BoardItem, 'kind' | 'source'> & { sourceName?: string }): BoardItem {
  const { sourceName, ...rest } = i;
  return { ...rest, kind: 'watchpoint', source: { name: sourceName ?? 'EP 감시' } };
}

export const WATCHPOINTS: BoardItem[] = [
  // ── 북한 조선소·해군 기지 ──
  wp({
    id: 'wp-nampo', title: '남포 조선소', category: 'shipyard', severity: 'high', active: true,
    summary: '신형 유도탄 구축함 최현함이 일반 부두에서 조선소로 옮겨 정박했습니다. 후속 장비 탑재 작업이 진행 중인 것으로 보입니다.',
    lng: 125.38, lat: 38.73, occurredAt: '2026-04-30T02:00:00Z',
    thumbnailUrl: '/pulse/nampo-after.webp',
    compare: nkCompare('nampo', '2025.04.25', '2026.04.30', { center: [125.395, 38.735], widthKm: 6.0, aspect: NK_ASPECT }),
    analysis: {
      type: 'change-detection',
      summary: '2025년 4월 대비 조선소 안벽에 대형 전투함 1척이 새로 정박했고, 석탄 부두와 일반 부두의 적치·선박 배치가 바뀌었습니다.',
      stats: [
        { label: '탐지 선박', value: '31척' },
        { label: '신규 대형 함정', value: '1척' },
        { label: '변화 구역', value: '4곳' },
      ],
      boxes: [
        { x0: 0.05, y0: 0.80, x1: 0.11, y1: 0.88, label: '조선소 안벽 — 대형 함정' },
        { x0: 0.39, y0: 0.48, x1: 0.445, y1: 0.60, label: '일반 부두' },
        { x0: 0.50, y0: 0.30, x1: 0.585, y1: 0.46, label: '석탄 부두' },
        { x0: 0.84, y0: 0.28, x1: 0.905, y1: 0.33, label: '동측 일반 부두' },
      ],
    },
    relatedIds: ['in-nk-shipyards'],
    news: [], // Step 6 에서 실제 기사로 채운다
  }),
  wp({
    id: 'wp-sinpo', title: '신포 남조선소', category: 'shipyard', severity: 'medium',
    summary: '김군옥영웅함으로 추정되는 잠수함이 핵잠수함 건조홀 인근 안보 정박지에서 다시 포착됐습니다.',
    lng: 128.17, lat: 40.03, occurredAt: '2026-04-02T02:00:00Z', thumbnailUrl: '/pulse/sinpo-after.webp',
    compare: nkCompare('sinpo', '2023.09.07', '2026.04.02'), relatedIds: ['in-nk-shipyards'],
  }),
  wp({
    id: 'wp-mayang', title: '마양도 해군기지', category: 'naval', severity: 'medium',
    summary: '로미오급 잠수함을 포함한 전투함 여러 척이 두 구역에 동시에 정박해 있습니다.',
    lng: 128.19, lat: 40.06, occurredAt: '2026-04-02T02:00:00Z', thumbnailUrl: '/pulse/mayang-after.webp',
    compare: nkCompare('mayang', '2023.11.10', '2026.04.02'), relatedIds: ['in-nk-shipyards'],
  }),
  wp({
    id: 'wp-chongjin', title: '청진 조선소', category: 'shipyard', severity: 'medium',
    summary: '좌초됐던 강건함이 사라졌고 진수대에서 굴착 작업 흔적이 보입니다.',
    lng: 129.79, lat: 41.78, occurredAt: '2026-04-30T02:00:00Z', thumbnailUrl: '/pulse/chongjin-after.webp',
    compare: nkCompare('chongjin', '2025.05.23', '2026.04.30'), relatedIds: ['in-nk-shipyards'],
  }),
  wp({
    id: 'wp-rajin', title: '라진항', category: 'port', severity: 'low',
    summary: '강건함을 건선거 침수 방식으로 다시 진수한 뒤 정비 거점으로 쓰고 있습니다.',
    lng: 130.39, lat: 42.31, occurredAt: '2026-04-05T02:00:00Z', thumbnailUrl: '/pulse/rajin-after.webp',
    compare: nkCompare('rajin', '2025.06.12', '2026.04.05'), relatedIds: ['in-nk-shipyards'],
  }),
  wp({
    id: 'wp-kaesong', title: '개성공단', category: 'border-economy', severity: 'low',
    summary: '공단 안 차량 배치와 건물 사용 흔적을 계속 지켜보고 있습니다.',
    lng: 126.60, lat: 37.95, relatedIds: ['in-kaesong'],
  }),
  wp({
    id: 'wp-kumgangsan', title: '금강산 관광지구', category: 'border-economy', severity: 'low',
    summary: '남측 시설 철거 진행 상황을 분기마다 확인합니다.',
    lng: 128.17, lat: 38.67, relatedIds: ['in-kumgangsan'],
  }),
  // ── 핵·산업 ──
  wp({
    id: 'wp-fordow', title: '이란 포르도 핵시설', category: 'nuclear', severity: 'high',
    summary: '터널 입구 주변 차량·장비 움직임을 지켜보고 있습니다.',
    lng: 50.995, lat: 34.884, relatedIds: ['in-iran-nuclear'],
  }),
  wp({
    id: 'wp-tesla-shanghai', title: 'Tesla 상하이 기가팩토리', category: 'industry', severity: 'low',
    summary: '출고 대기 차량 수와 야간 조업 흔적으로 생산량 변화를 읽습니다.',
    lng: 121.77, lat: 30.88, relatedIds: ['in-tesla'],
  }),
  // ── 해상 요충지 ──
  wp({
    id: 'wp-hormuz', title: '호르무즈 해협', category: 'chokepoint', severity: 'high', active: true,
    summary: '해협 입구 대기 유조선 수가 늘고 있습니다. 푸자이라·얀부 우회 흐름과 함께 봅니다.',
    lng: 56.25, lat: 26.57, relatedIds: ['in-hormuz', 'wp-fujairah', 'wp-yanbu'],
    news: [], // Step 6
  }),
  wp({ id: 'wp-fujairah', title: '푸자이라 항', category: 'port', severity: 'medium',
    summary: '호르무즈를 피한 원유 선적이 몰리는 항구입니다.', lng: 56.36, lat: 25.17, relatedIds: ['in-hormuz'] }),
  wp({ id: 'wp-yanbu', title: '얀부 항', category: 'port', severity: 'medium',
    summary: '홍해 쪽 원유 수출 우회로의 거점입니다.', lng: 38.06, lat: 24.09, relatedIds: ['in-hormuz'] }),
  wp({ id: 'wp-bab-el-mandeb', title: '바브엘만데브 해협', category: 'chokepoint', severity: 'high',
    summary: '홍해 입구 통항 선박과 우회 항로를 지켜봅니다.', lng: 43.33, lat: 12.58 }),
  wp({ id: 'wp-suez', title: '수에즈 운하', category: 'chokepoint', severity: 'medium',
    summary: '운하 남단 대기 선박 수로 통항량 변화를 봅니다.', lng: 32.33, lat: 30.58 }),
  wp({ id: 'wp-panama', title: '파나마 운하', category: 'chokepoint', severity: 'low',
    summary: '가툰 호수 수위와 대기 선박 수를 함께 봅니다.', lng: -79.68, lat: 9.08 }),
  wp({ id: 'wp-malacca', title: '말라카 해협', category: 'chokepoint', severity: 'low',
    summary: '세계 해상 물동량의 약 4분의 1이 지나는 길목입니다.', lng: 101.3, lat: 2.5 }),
  wp({ id: 'wp-taiwan-strait', title: '대만 해협', category: 'chokepoint', severity: 'high',
    summary: '해협 중간선 주변 함정 움직임을 지켜봅니다.', lng: 119.5, lat: 24.5 }),
  wp({ id: 'wp-bosphorus', title: '보스포루스 해협', category: 'chokepoint', severity: 'low',
    summary: '흑해를 드나드는 곡물·유조선 흐름을 봅니다.', lng: 29.07, lat: 41.12 }),
  // ── 항만 ──
  wp({ id: 'wp-busan', title: '부산 신항', category: 'port', severity: 'low',
    summary: '컨테이너 적치량으로 수출 물동량을 앞서 읽습니다.', lng: 128.80, lat: 35.07 }),
  wp({ id: 'wp-yangshan', title: '상하이 양산항', category: 'port', severity: 'low',
    summary: '세계 최대 컨테이너 항의 선석 점유율을 봅니다.', lng: 122.07, lat: 30.62 }),
  wp({ id: 'wp-singapore', title: '싱가포르 항', category: 'port', severity: 'low',
    summary: '묘박지 대기 선박 수로 해운 정체를 봅니다.', lng: 103.84, lat: 1.26 }),
  wp({ id: 'wp-rotterdam', title: '로테르담 항', category: 'port', severity: 'low',
    summary: '유럽 최대 항만의 유류 저장 탱크 그림자로 재고를 추정합니다.', lng: 4.14, lat: 51.95 }),
  // ── 메탄·산불 ──
  wp({ id: 'wp-permian', title: '퍼미안 분지', category: 'methane', severity: 'high', active: true,
    summary: '석유·가스 시설 주변에서 메탄 누출 의심 신호가 반복해서 잡힙니다.', lng: -102.3, lat: 31.9,
    relatedIds: ['in-permian-methane'] }),
  wp({ id: 'wp-uzbek-gas', title: '우즈베키스탄 가스전', category: 'methane', severity: 'medium',
    summary: '대형 누출 이력이 있는 가스전을 정기적으로 다시 봅니다.', lng: 64.5, lat: 39.7,
    relatedIds: ['in-uzbek-methane'] }),
  wp({
    id: 'wp-santa-rosa', title: '산타로사 섬 산불', category: 'wildfire', severity: 'high',
    summary: '5월 15일 섬 남동부에서 시작된 산불이 강풍을 타고 번져 6월 4일에 진화됐습니다. 섬 동쪽 절반이 탔습니다.',
    lng: -120.10, lat: 33.96, occurredAt: '2026-06-09T00:00:00Z',
    thumbnailUrl: '/climate/santa-rosa-after.jpg',
    compare: {
      before: { url: '/climate/santa-rosa-before.jpg', date: '2026.04.20' },
      after: { url: '/climate/santa-rosa-after.jpg', date: '2026.06.09' },
      credit: 'EP Agent 분석',
      placement: { center: [-120.10, 33.96], widthKm: 32, aspect: 468 / 614 },
    },
    analysis: {
      type: 'burn-area',
      overlayUrl: '/climate/santa-rosa-severity.jpg',
      summary: '화재 전후 영상의 근적외선·단파적외선 반사 차이(dNBR)로 연소 강도를 계산했습니다. 섬 면적의 약 3분의 1이 탔습니다.',
      stats: [
        { label: '총 피해 면적', value: '7,428.8 ha' },
        { label: '고강도 피해', value: '2,480.1 ha' },
        { label: '진화까지', value: '21일' },
      ],
    },
    relatedIds: ['in-santa-rosa'],
    news: [], // Step 6
  }),
];
```

개수 확인: 북한 7 + 핵·산업 2 + 요충지·관련 항 9 + 항만 4 + 메탄·산불 3 = 25.

- [ ] **Step 5: 알림·항목 모음 작성**

```ts
// src/lib/pulse/alerts.ts
import type { BoardAlert } from '@/types/pulse';

export const ALERTS: BoardAlert[] = [
  { id: 'al-nampo', itemId: 'wp-nampo', message: '남포 조선소: 신규 대형 함정 정박 감지', delaySec: 6 },
  { id: 'al-santa-rosa', itemId: 'wp-santa-rosa', message: '산타로사 섬: 화재 피해 분석 완료', delaySec: 28 },
  { id: 'al-hormuz', itemId: 'wp-hormuz', message: '호르무즈 해협: 대기 유조선 증가', delaySec: 50 },
  { id: 'al-permian', itemId: 'wp-permian', message: '퍼미안 분지: 메탄 누출 의심 신호', delaySec: 72 },
  { id: 'al-taiwan', itemId: 'wp-taiwan-strait', message: '대만 해협: 함정 이동 증가', delaySec: 94 },
  { id: 'al-sinpo', itemId: 'wp-sinpo', message: '신포 남조선소: 잠수함 정박 위치 변경', delaySec: 116 },
  { id: 'al-bab', itemId: 'wp-bab-el-mandeb', message: '바브엘만데브 해협: 우회 항로 선박 증가', delaySec: 138 },
  { id: 'al-fordow', itemId: 'wp-fordow', message: '포르도 핵시설: 터널 입구 차량 활동', delaySec: 160 },
  { id: 'al-busan', itemId: 'wp-busan', message: '부산 신항: 컨테이너 적치량 증가', delaySec: 182 },
  { id: 'al-suez', itemId: 'wp-suez', message: '수에즈 운하: 남단 대기 선박 감소', delaySec: 204 },
  { id: 'al-chongjin', itemId: 'wp-chongjin', message: '청진 조선소: 진수대 굴착 진행', delaySec: 226 },
  { id: 'al-yangshan', itemId: 'wp-yangshan', message: '상하이 양산항: 야간 하역 증가', delaySec: 248 },
];

export function findAlert(id: string): BoardAlert | undefined {
  return ALERTS.find((a) => a.id === id);
}
```

```ts
// src/lib/pulse/items.ts
import type { BoardItem } from '@/types/pulse';
import { INSIGHTS } from './insights';
import { WATCHPOINTS } from './watchpoints';

export const STATIC_ITEMS: BoardItem[] = [...WATCHPOINTS, ...INSIGHTS];

const BY_ID = new Map(STATIC_ITEMS.map((i) => [i.id, i]));

export function findItem(id: string): BoardItem | undefined {
  return BY_ID.get(id);
}

/** 최신순. 날짜가 없으면 맨 뒤 */
export function sortByRecent(items: BoardItem[]): BoardItem[] {
  return [...items].sort((a, b) => (b.occurredAt ?? '').localeCompare(a.occurredAt ?? ''));
}
```

- [ ] **Step 6: 대표 건 실제 뉴스 링크 채우기**

WebSearch 로 아래 세 항목의 실제 기사를 각 2~3건 찾아 `news` 배열을 채운다. **URL 은 실제로 열리는 기사만** 쓴다 (WebFetch 로 열어 제목·날짜를 확인). 찾지 못하면 빈 배열로 둔다 — 지어내지 않는다.

| 항목 | 검색어 예 |
|---|---|
| `wp-nampo` | `최현함 남포`, `Choe Hyon destroyer Nampo` |
| `wp-hormuz` | `호르무즈 해협 유조선 2026`, `Strait of Hormuz tankers` |
| `wp-santa-rosa` | `Santa Rosa Island fire 2026`, `산타로사 섬 산불` |

형식:
```ts
news: [
  { title: '<기사 제목 그대로>', url: '<기사 URL>', source: '<매체 이름>', publishedAt: 'YYYY-MM-DD', lang: 'ko' },
],
```

- [ ] **Step 7: 통과 확인**

Run: `npx vitest run src/lib/pulse/items.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 8: Commit**

```bash
git add src/lib/pulse/insights.ts src/lib/pulse/watchpoints.ts src/lib/pulse/alerts.ts src/lib/pulse/items.ts src/lib/pulse/items.test.ts
git commit -m "feat(pulse): curated insights, watchpoints, alert script and news"
```

---

### Task 7: EP 카탈로그·견적·주문

**Files:**
- Create: `src/lib/pulse/catalog.ts`
- Test: `src/lib/pulse/catalog.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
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
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/catalog.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/catalog.ts
import type { BBox, ImageryScene, Order, Quote } from '@/types/pulse';
import type { SatelliteType } from '@/types/database';
import { SATELLITE_CONFIG } from '@/constants/satellite';
import { calculateAreaKm2, calculatePrice, validateAoi } from '@/lib/geo';

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — 같은 seed 면 같은 수열 */
export function seededRandom(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GSD: Record<SatelliteType, number> = { observer: 1.5, 'spaceeye-t': 0.25 };
const DAY_MS = 86_400_000;

export interface SceneSearch {
  bbox: BBox;
  seed: string;
  now?: Date;
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;
  maxCloud?: number;
  thumbnailUrl?: string;
}

export function searchScenes(p: SceneSearch): ImageryScene[] {
  const rand = seededRandom(`${p.seed}:${p.dateFrom ?? ''}:${p.dateTo ?? ''}:${p.maxCloud ?? ''}`);
  const now = p.now ?? new Date();
  const to = p.dateTo ? Date.parse(`${p.dateTo}T23:59:59.999Z`) : now.getTime();
  const from = p.dateFrom ? Date.parse(`${p.dateFrom}T00:00:00Z`) : to - 30 * DAY_MS;
  const maxCloud = p.maxCloud ?? 30;
  const [w, s, e, n] = p.bbox;
  const sats: SatelliteType[] = ['spaceeye-t', 'observer'];

  const scenes: ImageryScene[] = Array.from({ length: 6 }, (_, i) => {
    const satellite = sats[i % 2];
    const t = from + (to - from) * rand();
    const inset = 0.05 + rand() * 0.15;
    const dx = (e - w) * inset;
    const dy = (n - s) * inset;
    return {
      id: `${p.seed}-${i}-${Math.floor(rand() * 1e6).toString(36)}`,
      satellite,
      satelliteName: SATELLITE_CONFIG[satellite].name,
      acquiredAt: new Date(Math.min(t, to)).toISOString(),
      cloudCover: Math.round(rand() * maxCloud),
      gsdMeters: GSD[satellite],
      footprint: {
        type: 'Polygon',
        coordinates: [[[w + dx, s + dy], [e - dx, s + dy], [e - dx, n - dy], [w + dx, n - dy], [w + dx, s + dy]]],
      },
      thumbnailUrl: p.thumbnailUrl,
    };
  });
  return scenes.sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt));
}

export function quote(aoi: GeoJSON.Polygon, satellite: SatelliteType): Quote {
  const areaKm2 = calculateAreaKm2(aoi);
  const reason = validateAoi(areaKm2, satellite);
  return {
    satellite,
    satelliteName: SATELLITE_CONFIG[satellite].name,
    areaKm2,
    price: calculatePrice(areaKm2, satellite),
    valid: reason === null,
    ...(reason ? { reason } : {}),
  };
}

export function placeOrder(q: Quote, now: Date = new Date()): Order {
  const ymd = now.toISOString().slice(0, 10);
  const rand = seededRandom(`${ymd}:${q.areaKm2}:${q.satellite}`);
  const suffix = Math.floor(rand() * 0x10000).toString(16).toUpperCase().padStart(4, '0');
  return {
    orderId: `EP-${ymd.replaceAll('-', '')}-${suffix}`,
    satelliteName: q.satelliteName,
    areaKm2: q.areaKm2,
    price: q.price,
    status: 'confirmed',
    eta: new Date(now.getTime() + 3 * DAY_MS).toISOString().slice(0, 10),
  };
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/catalog.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/catalog.ts src/lib/pulse/catalog.test.ts
git commit -m "feat(pulse): deterministic EP catalog search, quote and order"
```

---

### Task 8: 상단 지표

**Files:**
- Create: `src/lib/pulse/metrics.ts`
- Test: `src/lib/pulse/metrics.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/metrics.test.ts
import { describe, it, expect } from 'vitest';
import { computeMetrics } from './metrics';
import type { BoardItem } from '@/types/pulse';

const ev = (h: number, now: number): BoardItem => ({
  id: `e${h}`, kind: 'event', title: '', summary: '', lng: 0, lat: 0, category: 'earthquake',
  source: { name: 'USGS' }, occurredAt: new Date(now - h * 3_600_000).toISOString(),
});

describe('computeMetrics', () => {
  const now = Date.parse('2026-12-10T06:00:00Z');

  it('오늘 사건 = 24시간 이내 사건 수', () => {
    const m = computeMetrics({ events: [ev(1, now), ev(23, now), ev(30, now)], watchpointCount: 25, now, startedAt: now });
    expect(m.eventsToday).toBe(2);
    expect(m.activeWatchpoints).toBe(25);
  });

  it('촬영 장면 수는 시간이 지나면 늘어난다', () => {
    const a = computeMetrics({ events: [], watchpointCount: 25, now, startedAt: now });
    const b = computeMetrics({ events: [], watchpointCount: 25, now: now + 60_000, startedAt: now });
    expect(b.scenesToday).toBeGreaterThan(a.scenesToday);
  });

  it('처리 중 주문은 12~16 사이', () => {
    for (let t = 0; t < 200_000; t += 20_000) {
      const m = computeMetrics({ events: [], watchpointCount: 0, now: now + t, startedAt: now });
      expect(m.ordersInProgress).toBeGreaterThanOrEqual(12);
      expect(m.ordersInProgress).toBeLessThanOrEqual(16);
    }
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/metrics.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/metrics.ts
import type { BoardItem } from '@/types/pulse';

export interface BoardMetrics {
  eventsToday: number;
  activeWatchpoints: number;
  scenesToday: number;
  ordersInProgress: number;
}

export function computeMetrics(p: {
  events: BoardItem[];
  watchpointCount: number;
  now: number;
  startedAt: number;
}): BoardMetrics {
  const dayAgo = p.now - 86_400_000;
  const eventsToday = p.events.filter((e) => e.occurredAt && Date.parse(e.occurredAt) >= dayAgo).length;
  const midnight = new Date(p.now);
  midnight.setUTCHours(0, 0, 0, 0);
  const minutesToday = Math.floor((p.now - midnight.getTime()) / 60_000);
  const elapsed = Math.max(0, p.now - p.startedAt);
  return {
    eventsToday,
    activeWatchpoints: p.watchpointCount,
    scenesToday: 180 + Math.floor(minutesToday / 6) + Math.floor(elapsed / 7_000),
    ordersInProgress: 12 + (Math.floor(elapsed / 20_000) % 5),
  };
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/metrics.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/metrics.ts src/lib/pulse/metrics.test.ts
git commit -m "feat(pulse): metrics strip values"
```

---

### Task 9: 색 후보

**Files:**
- Create: `src/lib/pulse/palette.ts`
- Test: `src/lib/pulse/palette.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/palette.test.ts
import { describe, it, expect } from 'vitest';
import { PALETTES, paletteFromParam, itemColor } from './palette';

describe('palette', () => {
  it('후보 3개, 모든 키가 #rrggbb', () => {
    expect(Object.keys(PALETTES)).toEqual(['a', 'b', 'c']);
    for (const p of Object.values(PALETTES)) {
      for (const v of [p.high, p.medium, p.low, p.watchpoint, p.insight, p.alert, p.analysis, p.scene]) {
        expect(v).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });
  it('알 수 없는 값은 a', () => {
    expect(paletteFromParam(null).id).toBe('a');
    expect(paletteFromParam('zzz').id).toBe('a');
    expect(paletteFromParam('c').id).toBe('c');
  });
  it('항목 색: 사건은 심각도, 감시 지점·Insight 는 고유색', () => {
    const p = PALETTES.a;
    expect(itemColor(p, 'event', 'high')).toBe(p.high);
    expect(itemColor(p, 'event', undefined)).toBe(p.low);
    expect(itemColor(p, 'watchpoint', 'high')).toBe(p.watchpoint);
    expect(itemColor(p, 'insight', undefined)).toBe(p.insight);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/palette.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

```ts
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
  return param && param in PALETTES ? PALETTES[param as Palette['id']] : PALETTES.a;
}

export function itemColor(p: Palette, kind: BoardItemKind, severity: Severity | undefined): string {
  if (kind === 'watchpoint') return p.watchpoint;
  if (kind === 'insight') return p.insight;
  return p[severity ?? 'low'];
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/palette.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/palette.ts src/lib/pulse/palette.test.ts
git commit -m "feat(pulse): three candidate data palettes switchable by query"
```

---

### Task 10: 레이어 목록

**Files:**
- Create: `src/lib/pulse/layers.ts`
- Test: `src/lib/pulse/layers.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

테스트용 가짜 지도는 쓰는 메서드만 흉내 낸다.

```ts
// src/lib/pulse/layers.test.ts
import { describe, it, expect } from 'vitest';
import type mapboxgl from 'mapbox-gl';
import { PULSE_LAYERS, gibsTileUrl, ensureLayer, setLayerVisible } from './layers';

function fakeMap() {
  const sources = new Map<string, unknown>();
  const layers = new Map<string, { layout: Record<string, unknown> }>();
  const map = {
    getSource: (id: string) => sources.get(id),
    addSource: (id: string, s: unknown) => { if (sources.has(id)) throw new Error('dup source'); sources.set(id, s); },
    getLayer: (id: string) => layers.get(id),
    addLayer: (l: { id: string; layout?: Record<string, unknown> }) => {
      if (layers.has(l.id)) throw new Error('dup layer');
      layers.set(l.id, { layout: { ...(l.layout ?? {}) } });
    },
    setLayoutProperty: (id: string, k: string, v: unknown) => { layers.get(id)!.layout[k] = v; },
  };
  return { map: map as unknown as mapboxgl.Map, sources, layers };
}

describe('gibsTileUrl', () => {
  it('시간 default 로 만든다', () => {
    expect(gibsTileUrl('VIIRS_NOAA20_CorrectedReflectance_TrueColor', 9, 'jpg')).toBe(
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    );
  });
  it('날짜를 주면 날짜로', () => {
    expect(gibsTileUrl('VIIRS_Black_Marble', 8, 'png', '2016-01-01')).toContain('/default/2016-01-01/GoogleMapsCompatible_Level8/');
  });
});

describe('PULSE_LAYERS', () => {
  it('전 세계 3 + 한국 4, id 고유', () => {
    expect(PULSE_LAYERS.filter((l) => l.group === 'global')).toHaveLength(3);
    expect(PULSE_LAYERS.filter((l) => l.group === 'korea')).toHaveLength(4);
    const ids = PULSE_LAYERS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('ensureLayer / setLayerVisible', () => {
  it('두 번 불러도 안전하고 처음엔 숨김', () => {
    const { map, layers } = fakeMap();
    const def = PULSE_LAYERS[0];
    ensureLayer(map, def);
    ensureLayer(map, def);
    for (const id of def.mapLayerIds) expect(layers.get(id)!.layout.visibility).toBe('none');
  });
  it('보이기·숨기기', () => {
    const { map, layers } = fakeMap();
    const def = PULSE_LAYERS[0];
    ensureLayer(map, def);
    setLayerVisible(map, def, true);
    for (const id of def.mapLayerIds) expect(layers.get(id)!.layout.visibility).toBe('visible');
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/layers.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

한국 레이어의 속성 이름(`grade`, `pm25`, `temp`, `congestion`, `temperature`, `sky`)과 데이터 색은 `/core` (`src/app/(main)/core/page.tsx:46-59`, `:261-500`)와 같다. 팝업·히트맵은 상황판에 필요 없어 원 하나·선 하나로 줄였다.

```ts
// src/lib/pulse/layers.ts
import type mapboxgl from 'mapbox-gl';

export interface PulseLayerDef {
  id: string;
  label: string;
  group: 'global' | 'korea';
  mapLayerIds: string[];
  dataUrl?: string; // GeoJSON 을 받아 setData 해야 하는 레이어
  /** sourceId 와 layer 들을 추가한다. 이미 있으면 아무것도 하지 않는다 */
  add: (map: mapboxgl.Map, beforeId: string | undefined) => void;
}

const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';

export function gibsTileUrl(layer: string, level: number, ext: 'jpg' | 'png', time = 'default'): string {
  return `${GIBS}/${layer}/default/${time}/GoogleMapsCompatible_Level${level}/{z}/{y}/{x}.${ext}`;
}

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function rasterLayer(id: string, label: string, gibsLayer: string, level: number, ext: 'jpg' | 'png', opacity: number, time?: string): PulseLayerDef {
  const sourceId = `pulse-src-${id}`;
  const layerId = `pulse-lyr-${id}`;
  return {
    id, label, group: 'global', mapLayerIds: [layerId],
    add: (map, beforeId) => {
      if (!map.getSource(sourceId)) {
        map.addSource(sourceId, {
          type: 'raster', tiles: [gibsTileUrl(gibsLayer, level, ext, time)], tileSize: 256, maxzoom: level,
          attribution: 'NASA GIBS',
        });
      }
      if (!map.getLayer(layerId)) {
        map.addLayer({ id: layerId, type: 'raster', source: sourceId, layout: { visibility: 'none' }, paint: { 'raster-opacity': opacity } }, beforeId);
      }
    },
  };
}

function geojsonLayer(id: string, label: string, dataUrl: string, layers: (sourceId: string) => mapboxgl.AnyLayer[]): PulseLayerDef {
  const sourceId = `pulse-src-${id}`;
  const specs = layers(sourceId);
  return {
    id, label, group: 'korea', dataUrl, mapLayerIds: specs.map((l) => l.id),
    add: (map, beforeId) => {
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: 'geojson', data: EMPTY });
      for (const spec of specs) if (!map.getLayer(spec.id)) map.addLayer(spec, beforeId);
    },
  };
}

export const PULSE_LAYERS: PulseLayerDef[] = [
  rasterLayer('truecolor', '오늘의 실제 색 영상', 'VIIRS_NOAA20_CorrectedReflectance_TrueColor', 9, 'jpg', 0.9),
  rasterLayer('clouds', '구름', 'MODIS_Aqua_Cloud_Fraction_Day', 6, 'png', 0.6),
  rasterLayer('nightlights', '야간 불빛', 'VIIRS_Black_Marble', 8, 'png', 0.85, '2016-01-01'),
  geojsonLayer('air-quality', '대기질 (PM2.5)', '/api/layers/air-quality', (src) => [{
    id: 'pulse-lyr-air-quality', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 10, 9],
      'circle-color': ['match', ['get', 'grade'],
        'good', '#4CAF50', 'moderate', '#FFC107', 'unhealthy', '#FF9800',
        'very_unhealthy', '#F44336', 'hazardous', '#9C27B0', '#FFC107'],
      'circle-opacity': 0.85,
    },
  }]),
  geojsonLayer('aws-weather', '기상 관측소', '/api/layers/aws-weather', (src) => [{
    id: 'pulse-lyr-aws-weather', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3, 10, 7], 'circle-color': '#29B6F6', 'circle-opacity': 0.85 },
  }]),
  geojsonLayer('traffic', '도로 교통', '/api/layers/traffic', (src) => [{
    id: 'pulse-lyr-traffic', type: 'line', source: src, layout: { visibility: 'none', 'line-cap': 'round' },
    paint: {
      'line-color': ['match', ['get', 'congestion'], 'smooth', '#66BB6A', 'slow', '#FFA726', 'congested', '#EF5350', '#8A8680'],
      'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.5, 14, 5],
    },
  }]),
  geojsonLayer('weather-forecast', '날씨 예보', '/api/layers/weather-forecast', (src) => [{
    id: 'pulse-lyr-weather-forecast', type: 'circle', source: src, layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 10, 10],
      'circle-color': ['match', ['get', 'sky'], 'clear', '#FFD54F', 'partly_cloudy', '#90CAF9', 'cloudy', '#78909C', 'overcast', '#546E7A', '#90CAF9'],
      'circle-opacity': 0.85,
    },
  }]),
];

export function findLayer(id: string): PulseLayerDef | undefined {
  return PULSE_LAYERS.find((l) => l.id === id);
}

export function ensureLayer(map: mapboxgl.Map, def: PulseLayerDef, beforeId?: string) {
  def.add(map, beforeId);
}

export function setLayerVisible(map: mapboxgl.Map, def: PulseLayerDef, visible: boolean) {
  for (const id of def.mapLayerIds) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
  }
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/layers.test.ts && npx tsc --noEmit`
Expected: PASS, 타입 오류 0. `mapboxgl.AnyLayer` 타입이 없다는 오류가 나면 `mapboxgl.LayerSpecification` 으로 바꾼다 (mapbox-gl 3.x 타입 이름).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/layers.ts src/lib/pulse/layers.test.ts
git commit -m "feat(pulse): layer registry — NASA GIBS global layers and Korea public layers"
```

---

### Task 11: 상태 reducer

**Files:**
- Create: `src/lib/pulse/state.ts`
- Test: `src/lib/pulse/state.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/state.test.ts
import { describe, it, expect } from 'vitest';
import { pulseReducer, initialPulseState } from './state';

const s0 = initialPulseState(true);

describe('pulseReducer', () => {
  it('초기값: 회전 중, 넓은 화면이면 피드 열림', () => {
    expect(s0.spinning).toBe(true);
    expect(s0.feedOpen).toBe(true);
    expect(initialPulseState(false).feedOpen).toBe(false);
  });

  it('focus: seq 증가, 회전 멈춤, itemId 있으면 선택', () => {
    const s1 = pulseReducer(s0, { type: 'focus', lng: 1, lat: 2, itemId: 'x' });
    expect(s1.focus).toEqual({ lng: 1, lat: 2, zoom: 11, seq: 1 });
    expect(s1.spinning).toBe(false);
    expect(s1.selectedId).toBe('x');
    const s2 = pulseReducer(s1, { type: 'focus', lng: 1, lat: 2, zoom: 4 });
    expect(s2.focus?.seq).toBe(2);
    expect(s2.selectedId).toBe('x');
  });

  it('select 하면 회전 멈춤, 다른 항목 선택 시 비교·분석 해제', () => {
    let s = pulseReducer(s0, { type: 'select', id: 'a' });
    s = pulseReducer(s, { type: 'showCompare', itemId: 'a' });
    s = pulseReducer(s, { type: 'showAnalysis', itemId: 'a', analysisType: 'change-detection' });
    expect(s.spinning).toBe(false);
    const s2 = pulseReducer(s, { type: 'select', id: 'b' });
    expect(s2.compareId).toBeNull();
    expect(s2.analysis).toBeNull();
    const s3 = pulseReducer(s, { type: 'select', id: 'a' });
    expect(s3.compareId).toBe('a');
  });

  it('레이어 켜기·끄기는 중복 없이', () => {
    let s = pulseReducer(s0, { type: 'setLayer', layerId: 'clouds', on: true });
    s = pulseReducer(s, { type: 'setLayer', layerId: 'clouds', on: true });
    expect(s.activeLayers).toEqual(['clouds']);
    s = pulseReducer(s, { type: 'setLayer', layerId: 'clouds', on: false });
    expect(s.activeLayers).toEqual([]);
  });

  it('알림: 최신이 앞, 토스트 지정, 닫기', () => {
    let s = pulseReducer(s0, { type: 'fireAlert', alertId: 'a1' });
    s = pulseReducer(s, { type: 'fireAlert', alertId: 'a2' });
    expect(s.firedAlertIds).toEqual(['a2', 'a1']);
    expect(s.toastAlertId).toBe('a2');
    s = pulseReducer(s, { type: 'dismissToast' });
    expect(s.toastAlertId).toBeNull();
  });

  it('askAgent: 패널 열고 질문 seq 증가', () => {
    const s = pulseReducer(s0, { type: 'askAgent', text: '이 지역 영상 찾아줘' });
    expect(s.agentOpen).toBe(true);
    expect(s.agentDraft).toEqual({ text: '이 지역 영상 찾아줘', seq: 1 });
  });

  it('setScenes 는 강조 해제', () => {
    let s = pulseReducer(s0, { type: 'highlightScene', id: 'x' });
    s = pulseReducer(s, { type: 'setScenes', scenes: [] });
    expect(s.highlightedSceneId).toBeNull();
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/state.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/state.ts
import type { PulseAction, PulseState } from '@/types/pulse';

export function initialPulseState(wide: boolean): PulseState {
  return {
    selectedId: null,
    hoveredId: null,
    feedFilter: 'all',
    feedOpen: wide,
    agentOpen: false,
    agentPinned: false,
    activeLayers: [],
    spinning: true,
    focus: null,
    compareId: null,
    analysis: null,
    firedAlertIds: [],
    toastAlertId: null,
    scenes: [],
    highlightedSceneId: null,
    agentDraft: null,
  };
}

export function pulseReducer(s: PulseState, a: PulseAction): PulseState {
  switch (a.type) {
    case 'select': {
      const changed = a.id !== s.selectedId;
      return {
        ...s,
        selectedId: a.id,
        spinning: a.id ? false : s.spinning,
        compareId: changed ? null : s.compareId,
        analysis: changed ? null : s.analysis,
      };
    }
    case 'hover':
      return { ...s, hoveredId: a.id };
    case 'setFeedFilter':
      return { ...s, feedFilter: a.filter };
    case 'toggleFeed':
      return { ...s, feedOpen: !s.feedOpen };
    case 'setAgentOpen':
      return { ...s, agentOpen: a.open };
    case 'toggleAgentPin':
      return { ...s, agentPinned: !s.agentPinned };
    case 'setLayer': {
      const rest = s.activeLayers.filter((id) => id !== a.layerId);
      return { ...s, activeLayers: a.on ? [...rest, a.layerId] : rest };
    }
    case 'setSpinning':
      return { ...s, spinning: a.spinning };
    case 'focus': {
      const next: PulseState = {
        ...s,
        spinning: false,
        focus: { lng: a.lng, lat: a.lat, zoom: a.zoom ?? 11, seq: (s.focus?.seq ?? 0) + 1 },
      };
      return a.itemId ? pulseReducer(next, { type: 'select', id: a.itemId }) : next;
    }
    case 'showCompare':
      return { ...s, compareId: a.itemId };
    case 'showAnalysis':
      return { ...s, analysis: { itemId: a.itemId, type: a.analysisType } };
    case 'clearAnalysis':
      return { ...s, analysis: null };
    case 'fireAlert':
      return { ...s, firedAlertIds: [a.alertId, ...s.firedAlertIds.filter((id) => id !== a.alertId)], toastAlertId: a.alertId };
    case 'dismissToast':
      return { ...s, toastAlertId: null };
    case 'setScenes':
      return { ...s, scenes: a.scenes, highlightedSceneId: null };
    case 'highlightScene':
      return { ...s, highlightedSceneId: a.id };
    case 'askAgent':
      return { ...s, agentOpen: true, agentDraft: { text: a.text, seq: (s.agentDraft?.seq ?? 0) + 1 } };
  }
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/state.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/state.ts src/lib/pulse/state.test.ts
git commit -m "feat(pulse): board reducer shared by feed, map, alerts and agent"
```

---

### Task 12: Agent 대본 엔진·서버 도구·SSE

**Files:**
- Create: `src/lib/pulse/agent/sse.ts`, `src/lib/pulse/agent/tools.ts`, `src/lib/pulse/agent/scenarios.ts`
- Test: `src/lib/pulse/agent/sse.test.ts`, `src/lib/pulse/agent/scenarios.test.ts`

- [ ] **Step 1: 실패하는 SSE 테스트 작성**

```ts
// src/lib/pulse/agent/sse.test.ts
import { describe, it, expect } from 'vitest';
import { encodeEvent, parseSseBuffer } from './sse';

describe('sse', () => {
  it('인코딩·파싱 왕복', () => {
    const buf = encodeEvent({ type: 'text', delta: '안녕' }) + encodeEvent({ type: 'done' });
    const { events, rest } = parseSseBuffer(buf);
    expect(events).toEqual([{ type: 'text', delta: '안녕' }, { type: 'done' }]);
    expect(rest).toBe('');
  });
  it('잘린 조각은 rest 로 남긴다', () => {
    const full = encodeEvent({ type: 'text', delta: 'abc' });
    const { events, rest } = parseSseBuffer(full.slice(0, 10));
    expect(events).toEqual([]);
    expect(rest).toBe(full.slice(0, 10));
  });
});
```

- [ ] **Step 2: 실패하는 대본 테스트 작성**

```ts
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
```

- [ ] **Step 3: 실패 확인**

Run: `npx vitest run src/lib/pulse/agent`
Expected: FAIL — modules not found.

- [ ] **Step 4: 구현 — SSE**

```ts
// src/lib/pulse/agent/sse.ts
import type { AgentEvent } from '@/types/pulse';

export function encodeEvent(e: AgentEvent): string {
  return `data: ${JSON.stringify(e)}\n\n`;
}

/** 완성된 이벤트만 꺼내고, 남은 조각은 rest 로 돌려준다 */
export function parseSseBuffer(buffer: string): { events: AgentEvent[]; rest: string } {
  const parts = buffer.split('\n\n');
  const rest = parts.pop() ?? '';
  const events: AgentEvent[] = [];
  for (const part of parts) {
    const line = part.split('\n').find((l) => l.startsWith('data: '));
    if (!line) continue;
    events.push(JSON.parse(line.slice(6)) as AgentEvent);
  }
  return { events, rest };
}
```

- [ ] **Step 5: 구현 — 서버 도구**

```ts
// src/lib/pulse/agent/tools.ts
// Agent 도구와 상황판 버튼이 같이 쓰는 함수들 (설계 §3)
import type { BoardItem, ImageryScene, Order, Quote } from '@/types/pulse';
import type { SatelliteType } from '@/types/database';
import { STATIC_ITEMS, findItem } from '../items';
import { searchScenes, quote, placeOrder } from '../catalog';
import { bboxAround, bboxPolygon } from '../geo';

export function findItems(query: string): BoardItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return STATIC_ITEMS.filter((i) => `${i.title} ${i.summary} ${i.category}`.toLowerCase().includes(q)).slice(0, 10);
}

/** 항목의 영상 검색·견적 범위: 정사각형, 최소 6km (36km² — SpaceEye-T 최소 주문 25km² 를 넘김).
 *  전후 영상 배치가 있으면 그 중심과 폭을 쓴다. */
export const MIN_AOI_KM = 6;
export function itemAoi(item: BoardItem): GeoJSON.Polygon {
  const placement = item.compare?.placement;
  const [lng, lat] = placement?.center ?? [item.lng, item.lat];
  return bboxPolygon(bboxAround(lng, lat, Math.max(placement?.widthKm ?? MIN_AOI_KM, MIN_AOI_KM)));
}

export function searchImageryForItem(itemId: string, now: Date): ImageryScene[] {
  const item = findItem(itemId);
  if (!item) return [];
  const ring = itemAoi(item).coordinates[0];
  const lngs = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  return searchScenes({
    bbox: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
    seed: itemId,
    now,
    thumbnailUrl: item.compare?.after.url ?? item.thumbnailUrl,
  });
}

/** 정적 데이터에 없는 사건(USGS·EONET)용 */
export function searchImageryAt(lng: number, lat: number, seed: string, now: Date): ImageryScene[] {
  return searchScenes({ bbox: bboxAround(lng, lat, MIN_AOI_KM), seed, now });
}

export function quoteForItem(itemId: string, satellite: SatelliteType): Quote | null {
  const item = findItem(itemId);
  return item ? quote(itemAoi(item), satellite) : null;
}

export function orderFromQuote(q: Quote, now: Date): Order {
  return placeOrder(q, now);
}
```

- [ ] **Step 6: 구현 — 대본 엔진**

```ts
// src/lib/pulse/agent/scenarios.ts
// 1단계 Agent: 대본 엔진. 질문 패턴 → 도구 호출 순서 + 사람이 다듬은 문장.
// 도구는 실제 함수를 부르므로 카탈로그 결과·견적은 함수가 만든다 (설계 §3 1단계).
import type { AgentEvent, AgentRequest, PulseAction } from '@/types/pulse';
import { findItem } from '../items';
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

const nampoOnestop: Scenario = {
  id: 'nampo-onestop',
  match: (m, c) =>
    /남포/.test(m) ||
    /이 변화/.test(m) ||
    (c.selectedId === 'wp-nampo' && /(분석|주문)/.test(m)),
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
    await say(ctx, `가장 최근 고해상도 영상은 ${best.acquiredAt.slice(0, 10)} SpaceEye-T 장면입니다. 이 범위로 견적을 내겠습니다.`);
    const q = await tool(ctx, 'quote_order', '견적 계산 중', () => quoteForItem(id, 'spaceeye-t'));
    if (!q) return;
    await ctx.emit({ type: 'card', card: { kind: 'quote', quote: q } });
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
  match: (m, c) => /(산불|불탄|산타로사|santa rosa)/i.test(m) || (c.selectedId === 'wp-santa-rosa' && /분석/.test(m)),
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
    await ui(ctx, { type: 'setLayer', layerId, on: true });
    if (def.group === 'global') await ui(ctx, { type: 'focus', lng: 127, lat: 30, zoom: 1.8 });
    else await ui(ctx, { type: 'focus', lng: 127.5, lat: 36.3, zoom: 6.2 });
    await say(ctx, `${def.label} 레이어를 켰습니다. 레이어 버튼에서 다른 레이어도 겹쳐 볼 수 있습니다.`);
  },
};

const imagerySearch: Scenario = {
  id: 'imagery-search',
  match: (m, c) => /영상/.test(m) && /(찾|검색|있)/.test(m) && c.selectedId !== null,
  run: async (ctx) => {
    const id = ctx.selectedId!;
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

const fallback: Scenario = {
  id: 'fallback',
  match: () => true,
  run: async (ctx) => {
    await say(ctx, '지금은 시연용 질문에 답할 수 있습니다. 아래 질문으로 시작해 보세요.');
    await ctx.emit({ type: 'card', card: { kind: 'suggestions', questions: SUGGESTED_QUESTIONS } });
  },
};

// 순서가 우선순위다
const SCENARIOS: Scenario[] = [nampoOnestop, santaRosaBurn, hormuzBrief, imagerySearch, layers, fallback];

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
```

- [ ] **Step 7: 통과 확인**

Run: `npx vitest run src/lib/pulse/agent`
Expected: PASS (2 + 18 tests). `pickScenario` 테스트에서 `'남포 조선소 분석해줘'` 가 `imagery-search` 가 아니라 `nampo-onestop` 으로 가는지 특히 본다 (순서 우선순위).

- [ ] **Step 8: Commit**

```bash
git add src/lib/pulse/agent
git commit -m "feat(pulse): scripted agent engine with real tool calls and SSE codec"
```

---

### Task 13: Agent API

**Files:**
- Create: `src/app/api/pulse/agent/route.ts`
- Test: `src/app/api/pulse/agent/route.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/app/api/pulse/agent/route.test.ts
import { describe, it, expect } from 'vitest';
import { POST } from './route';
import { parseSseBuffer } from '@/lib/pulse/agent/sse';

function req(body: unknown, ip = '10.0.0.1') {
  return new Request('http://localhost/api/pulse/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

describe('POST /api/pulse/agent', () => {
  it('SSE 로 흘리고 done 으로 끝난다', async () => {
    const res = await POST(req({ message: '안녕하세요', context: { selectedId: null } }));
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const text = await res.text();
    const { events } = parseSseBuffer(text);
    expect(events.at(-1)).toEqual({ type: 'done' });
  }, 20_000);

  it('message 가 없으면 400', async () => {
    const res = await POST(req({ context: { selectedId: null } }, '10.0.0.2'));
    expect(res.status).toBe(400);
  });

  it('분당 10회를 넘으면 429', async () => {
    let last = 200;
    for (let i = 0; i < 11; i++) {
      const r = await POST(req({ context: { selectedId: null } }, '10.0.0.3'));
      last = r.status;
    }
    expect(last).toBe(429);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/app/api/pulse/agent/route.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

Task 0 Step 4 에서 읽은 Next 16 라우트 핸들러 문서와 다르면 문서를 따른다.

```ts
// src/app/api/pulse/agent/route.ts
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { runAgent } from '@/lib/pulse/agent/scenarios';
import { encodeEvent } from '@/lib/pulse/agent/sse';
import type { AgentRequest } from '@/types/pulse';

export const dynamic = 'force-dynamic';

function validSelected(v: unknown): AgentRequest['context']['selected'] {
  if (!v || typeof v !== 'object') return undefined;
  const { lng, lat, title } = v as Record<string, unknown>;
  if (typeof lng !== 'number' || typeof lat !== 'number' || typeof title !== 'string') return undefined;
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) return undefined;
  return { lng, lat, title: title.slice(0, 200) };
}

function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`pulse-agent:${clientIp(request)}`, RATE_LIMITS.chat);
  if (!limit.allowed) {
    return Response.json({ error: '잠시 후 다시 시도해 주세요.' }, { status: 429 });
  }

  let body: Partial<AgentRequest>;
  try {
    body = (await request.json()) as Partial<AgentRequest>;
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }
  if (typeof body.message !== 'string' || body.message.trim() === '') {
    return Response.json({ error: '질문을 입력해 주세요.' }, { status: 400 });
  }

  const agentReq: AgentRequest = {
    message: body.message.slice(0, 500),
    context: {
      selectedId: body.context?.selectedId ?? null,
      selected: validSelected(body.context?.selected),
    },
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      await runAgent(agentReq, (e) => controller.enqueue(encoder.encode(encodeEvent(e))));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    },
  });
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/app/api/pulse/agent/route.test.ts`
Expected: PASS (3 tests). 첫 테스트는 실제 `sleep` 이 돌아 수 초 걸린다.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/pulse/agent
git commit -m "feat(pulse): agent SSE endpoint with rate limit"
```

---

### Task 14: EarthMap 확장 prop

**Files:**
- Modify: `src/components/map/EarthMap.tsx:35-45` (props), `:58-68` (구조 분해), `:167-251` (footprint effect), `:265-271` (Map 생성), `:292-297` (moveend), `:322-324` (초기 검색)

- [ ] **Step 1: props 추가**

`EarthMapProps` 에 두 줄을 더한다 (기존 필드는 그대로):

```ts
  /** true 면 Supabase 카탈로그 검색·footprint 표시를 하지 않는다 (Pulse 등) */
  disableCatalogSearch?: boolean;
  /** 지도 투영. 지정하지 않으면 Mapbox 기본 */
  projection?: 'mercator' | 'globe';
```

구조 분해에 `disableCatalogSearch = false, projection,` 를 더한다.

- [ ] **Step 2: Map 생성에 투영 전달**

```ts
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: MAP_STYLES[styleId].url,
      center: initialCenter ?? [127.0, 37.5],
      zoom: initialZoom ?? 6,
      ...(projection ? { projection } : {}),
      ...(hideControls ? { attributionControl: false, interactive: true } : {}),
    });
```

- [ ] **Step 3: 카탈로그 검색 끄기**

`map.current.on('moveend', handleMapMove);` 를 다음으로 바꾼다:

```ts
      if (!disableCatalogSearch) map.current.on('moveend', handleMapMove);
```

마지막 effect 를 다음으로 바꾼다:

```ts
  useEffect(() => {
    if (isLoaded && !disableCatalogSearch) searchCatalog();
  }, [isLoaded, searchCatalog, disableCatalogSearch]);
```

카탈로그 footprint effect(`// Update catalog footprints on map`, 약 167행)의 첫 줄과 의존성 배열을 바꾼다 — 꺼져 있으면 `catalog-footprints` 소스·레이어·클릭 핸들러를 만들지 않는다:

```ts
    if (!map.current || !isLoaded || disableCatalogSearch) return;
```
```ts
  }, [catalogItems, selectedItemId, isLoaded, onCatalogSelect, disableCatalogSearch]);
```

- [ ] **Step 4: 기존 동작 확인**

Run: `npx tsc --noEmit && npm test`
Expected: 오류 0, 전부 PASS. 두 prop 모두 기본값에서 기존 코드 경로와 같다 (`projection` 미지정 → 스프레드 없음, `disableCatalogSearch=false` → 기존 등록·검색 그대로).

- [ ] **Step 5: Commit**

```bash
git add src/components/map/EarthMap.tsx
git commit -m "feat(map): EarthMap opt-in globe projection and catalog-search switch"
```

---

### Task 15: 지도 레이어·물결 애니메이션 모듈

**Files:**
- Create: `src/lib/pulse/map-layers.ts`, `src/lib/pulse/pulse-animation.ts`
- Test: `src/lib/pulse/map-layers.test.ts`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// src/lib/pulse/map-layers.test.ts
import { describe, it, expect } from 'vitest';
import { itemsToGeoJSON, scenesToGeoJSON } from './map-layers';
import { PALETTES } from './palette';
import { findItem } from './items';
import type { ImageryScene } from '@/types/pulse';

describe('itemsToGeoJSON', () => {
  it('항목마다 점 하나, 색·종류·진행 여부 속성', () => {
    const nampo = findItem('wp-nampo')!;
    const fc = itemsToGeoJSON([nampo], PALETTES.a);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry).toEqual({ type: 'Point', coordinates: [nampo.lng, nampo.lat] });
    expect(fc.features[0].properties).toMatchObject({ id: 'wp-nampo', kind: 'watchpoint', color: PALETTES.a.watchpoint, active: 1 });
  });
});

describe('scenesToGeoJSON', () => {
  it('강조된 장면 표시', () => {
    const scene: ImageryScene = {
      id: 's1', satellite: 'observer', satelliteName: 'Observer', acquiredAt: '2026-12-01T00:00:00Z',
      cloudCover: 3, gsdMeters: 1.5, footprint: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
    };
    const fc = scenesToGeoJSON([scene], 's1');
    expect(fc.features[0].properties).toMatchObject({ id: 's1', highlighted: 1 });
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/lib/pulse/map-layers.test.ts`
Expected: FAIL.

- [ ] **Step 3: 구현**

```ts
// src/lib/pulse/map-layers.ts
// 상황판 지도 소스·레이어. 모든 add 함수는 여러 번 불려도 안전하다 (스타일 전환 후 onMapReady 재호출).
import type mapboxgl from 'mapbox-gl';
import type { BoardItem, ImageryScene } from '@/types/pulse';
import { itemColor, type Palette } from './palette';

export const SRC_ITEMS = 'pulse-items';
export const SRC_SCENES = 'pulse-scenes';
export const SRC_ANALYSIS = 'pulse-analysis';
export const SRC_ANALYSIS_IMAGE = 'pulse-analysis-image';

export const LYR = {
  clusters: 'pulse-clusters',
  clusterCount: 'pulse-cluster-count',
  ring: 'pulse-ring',
  points: 'pulse-points',
  selected: 'pulse-selected',
  scenesLine: 'pulse-scenes-line',
  analysisFill: 'pulse-analysis-fill',
  analysisLine: 'pulse-analysis-line',
  analysisLabel: 'pulse-analysis-label',
  analysisImage: 'pulse-analysis-image',
} as const;

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export function itemsToGeoJSON(items: BoardItem[], palette: Palette): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items.map((i) => ({
      type: 'Feature',
      properties: { id: i.id, kind: i.kind, color: itemColor(palette, i.kind, i.severity), active: i.active ? 1 : 0 },
      geometry: { type: 'Point', coordinates: [i.lng, i.lat] },
    })),
  };
}

export function scenesToGeoJSON(scenes: ImageryScene[], highlightedId: string | null): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: scenes.map((s) => ({
      type: 'Feature',
      properties: { id: s.id, highlighted: s.id === highlightedId ? 1 : 0 },
      geometry: s.footprint,
    })),
  };
}

export function addPulseLayers(map: mapboxgl.Map, palette: Palette) {
  if (!map.getSource(SRC_ITEMS)) {
    map.addSource(SRC_ITEMS, { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 36, clusterMaxZoom: 4 });
  }
  if (!map.getSource(SRC_SCENES)) map.addSource(SRC_SCENES, { type: 'geojson', data: EMPTY });
  if (!map.getSource(SRC_ANALYSIS)) map.addSource(SRC_ANALYSIS, { type: 'geojson', data: EMPTY });

  const add = (spec: mapboxgl.AnyLayer) => { if (!map.getLayer(spec.id)) map.addLayer(spec); };

  add({
    id: LYR.clusters, type: 'circle', source: SRC_ITEMS, filter: ['has', 'point_count'],
    paint: {
      'circle-color': 'rgba(14,14,16,0.75)',
      'circle-stroke-color': palette.watchpoint,
      'circle-stroke-width': 1.5,
      'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 30, 24],
    },
  });
  add({
    id: LYR.clusterCount, type: 'symbol', source: SRC_ITEMS, filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12, 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'] },
    paint: { 'text-color': '#E8E4DF' },
  });
  add({
    id: LYR.ring, type: 'circle', source: SRC_ITEMS,
    filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'active'], 1]],
    paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 1.5, 'circle-radius': 8, 'circle-stroke-opacity': 0.6 },
  });
  add({
    id: LYR.points, type: 'circle', source: SRC_ITEMS, filter: ['!', ['has', 'point_count']],
    paint: {
      // 감시 지점은 속이 빈 고리, Insight 는 작은 점 + 흰 테두리, 사건은 채운 원
      'circle-radius': ['match', ['get', 'kind'], 'watchpoint', 6, 'insight', 4.5, 5],
      'circle-color': ['match', ['get', 'kind'], 'watchpoint', 'rgba(14,14,16,0.6)', ['get', 'color']],
      'circle-stroke-color': ['match', ['get', 'kind'], 'insight', '#ffffff', ['get', 'color']],
      'circle-stroke-width': ['match', ['get', 'kind'], 'watchpoint', 2.5, 'insight', 1.2, 0.5],
    },
  });
  add({
    id: LYR.selected, type: 'circle', source: SRC_ITEMS, filter: ['==', ['get', 'id'], ''],
    paint: { 'circle-radius': 13, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 },
  });
  add({
    id: LYR.scenesLine, type: 'line', source: SRC_SCENES,
    paint: {
      'line-color': palette.scene,
      'line-width': ['case', ['==', ['get', 'highlighted'], 1], 3, 1.2],
      'line-opacity': ['case', ['==', ['get', 'highlighted'], 1], 1, 0.55],
    },
  });
  add({ id: LYR.analysisFill, type: 'fill', source: SRC_ANALYSIS, paint: { 'fill-color': palette.analysis, 'fill-opacity': 0.18 } });
  add({ id: LYR.analysisLine, type: 'line', source: SRC_ANALYSIS, paint: { 'line-color': palette.analysis, 'line-width': 2.5 } });
  add({
    id: LYR.analysisLabel, type: 'symbol', source: SRC_ANALYSIS,
    layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-anchor': 'bottom', 'text-offset': [0, -0.6] },
    paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.5 },
  });
}

/** 데이터 색이 바뀌면(팔레트 전환) 다시 칠한다 */
export function repaint(map: mapboxgl.Map, palette: Palette) {
  if (map.getLayer(LYR.clusters)) map.setPaintProperty(LYR.clusters, 'circle-stroke-color', palette.watchpoint);
  if (map.getLayer(LYR.scenesLine)) map.setPaintProperty(LYR.scenesLine, 'line-color', palette.scene);
  if (map.getLayer(LYR.analysisFill)) map.setPaintProperty(LYR.analysisFill, 'fill-color', palette.analysis);
  if (map.getLayer(LYR.analysisLine)) map.setPaintProperty(LYR.analysisLine, 'line-color', palette.analysis);
}

export function setGeoJSON(map: mapboxgl.Map, sourceId: string, data: GeoJSON.FeatureCollection) {
  const src = map.getSource(sourceId) as mapboxgl.GeoJSONSource | undefined;
  src?.setData(data);
}
```

```ts
// src/lib/pulse/pulse-animation.ts
// 진행 중 사건 물결. 기존 LayerAnimationController 와 별개 (설계: 기존 코드 무수정)
import type mapboxgl from 'mapbox-gl';
import { LYR } from './map-layers';

export function startRingPulse(map: mapboxgl.Map): () => void {
  let raf = 0;
  let last = 0;
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return () => {};
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now - last < 40) return;
    last = now;
    if (!map.getLayer(LYR.ring)) return;
    const phase = (now / 1800) % 1;
    map.setPaintProperty(LYR.ring, 'circle-radius', 7 + phase * 16);
    map.setPaintProperty(LYR.ring, 'circle-stroke-opacity', 0.7 * (1 - phase));
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
```

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/lib/pulse/map-layers.test.ts && npx tsc --noEmit`
Expected: PASS, 오류 0. `mapboxgl.AnyLayer` 가 없다는 오류면 Task 10 과 같이 `mapboxgl.LayerSpecification` 으로 바꾼다.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pulse/map-layers.ts src/lib/pulse/map-layers.test.ts src/lib/pulse/pulse-animation.ts
git commit -m "feat(pulse): map sources/layers for items, scenes, analysis and ring pulse"
```

---

### Task 16: PulseContext 와 Agent 훅

**Files:**
- Create: `src/components/pulse/PulseContext.tsx`, `src/components/pulse/useAgent.ts`

- [ ] **Step 1: Provider 작성**

```tsx
// src/components/pulse/PulseContext.tsx
'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import type { BoardItem, PulseAction, PulseState } from '@/types/pulse';
import { initialPulseState, pulseReducer } from '@/lib/pulse/state';
import { STATIC_ITEMS } from '@/lib/pulse/items';
import { paletteFromParam, type Palette } from '@/lib/pulse/palette';

interface PulseCtx {
  state: PulseState;
  dispatch: Dispatch<PulseAction>;
  items: BoardItem[];
  events: BoardItem[];
  palette: Palette;
  startedAt: number;
}

const Ctx = createContext<PulseCtx | null>(null);
const EVENTS_REFRESH_MS = 5 * 60_000;

export function PulseProvider({ children }: { children: ReactNode }) {
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1440;
  const [state, dispatch] = useReducer(pulseReducer, wide, initialPulseState);
  const [events, setEvents] = useState<BoardItem[]>([]);
  const [startedAt] = useState(() => Date.now());
  const params = useSearchParams();
  const palette = paletteFromParam(params.get('palette'));

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/pulse/events');
        if (!res.ok) return;
        const data = (await res.json()) as { items: BoardItem[] };
        if (alive) setEvents(data.items);
      } catch {
        // 화면은 비우지 않는다 — 다음 주기에 다시 시도
      }
    };
    load();
    const timer = setInterval(load, EVENTS_REFRESH_MS);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const items = useMemo(() => [...events, ...STATIC_ITEMS], [events]);
  const value = useMemo(() => ({ state, dispatch, items, events, palette, startedAt }), [state, items, events, palette, startedAt]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePulse(): PulseCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePulse must be used inside PulseProvider');
  return v;
}

export function useItem(id: string | null): BoardItem | undefined {
  const { items } = usePulse();
  return useMemo(() => (id ? items.find((i) => i.id === id) : undefined), [items, id]);
}
```

> Task 19 에서 페이지가 `PulseBoard` 를 `dynamic(..., { ssr: false })` 로 불러오므로 Provider 는 브라우저에서만 돈다. `typeof window` 확인은 예외 대비용이다.

- [ ] **Step 2: Agent 훅 작성**

```ts
// src/components/pulse/useAgent.ts
'use client';

import { useCallback, useRef, useState } from 'react';
import type { AgentCard, AgentEvent, AgentRequest, PulseAction } from '@/types/pulse';
import { parseSseBuffer } from '@/lib/pulse/agent/sse';

export interface AgentMessage {
  id: number;
  role: 'user' | 'agent';
  text: string;
  cards: AgentCard[];
  status: string | null; // 도구 실행 중 표시
}

export function useAgent(dispatch: (a: PulseAction) => void, getContext: () => AgentRequest['context']) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const patchLast = useCallback((fn: (m: AgentMessage) => AgentMessage) => {
    setMessages((prev) => prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev);
  }, []);

  const handle = useCallback((e: AgentEvent) => {
    switch (e.type) {
      case 'text': patchLast((m) => ({ ...m, text: m.text + e.delta })); break;
      case 'tool_status': patchLast((m) => ({ ...m, status: e.state === 'start' ? e.label : null })); break;
      case 'card': patchLast((m) => ({ ...m, cards: [...m.cards, e.card] })); break;
      case 'ui_action': dispatch(e.action); break;
      case 'error': patchLast((m) => ({ ...m, text: `${m.text}\n\n요청을 처리하지 못했습니다.`, status: null })); break;
      case 'done': patchLast((m) => ({ ...m, status: null })); break;
    }
  }, [dispatch, patchLast]);

  const send = useCallback(async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setMessages((prev) => [
      ...prev,
      { id: ++seq.current, role: 'user', text: message, cards: [], status: null },
      { id: ++seq.current, role: 'agent', text: '', cards: [], status: '생각 중' },
    ]);
    try {
      const res = await fetch('/api/pulse/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message, context: getContext() }),
      });
      if (!res.ok || !res.body) {
        handle({ type: 'error', message: String(res.status) });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, rest } = parseSseBuffer(buffer);
        buffer = rest;
        events.forEach(handle);
      }
    } catch {
      handle({ type: 'error', message: 'network' });
    } finally {
      setBusy(false);
      patchLast((m) => ({ ...m, status: null }));
    }
  }, [busy, getContext, handle, patchLast]);

  return { messages, busy, send };
}
```

- [ ] **Step 3: 타입 검사**

Run: `npx tsc --noEmit && npm run lint`
Expected: 오류 0 (새 파일에서 lint 경고·오류 없음).

- [ ] **Step 4: Commit**

```bash
git add src/components/pulse/PulseContext.tsx src/components/pulse/useAgent.ts
git commit -m "feat(pulse): board context provider and agent stream hook"
```

---

### Task 17: 지도 컴포넌트와 전후 비교

**Files:**
- Create: `src/components/pulse/PulseMap.tsx`, `src/components/pulse/CompareOverlay.tsx`

- [ ] **Step 1: 지도 컴포넌트**

```tsx
// src/components/pulse/PulseMap.tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type mapboxgl from 'mapbox-gl';
import { Spinner } from '@naraspace-technology/nds/components';
import { usePulse } from './PulseContext';
import { addPulseLayers, itemsToGeoJSON, LYR, repaint, scenesToGeoJSON, setGeoJSON, SRC_ANALYSIS, SRC_ANALYSIS_IMAGE, SRC_ITEMS, SRC_SCENES } from '@/lib/pulse/map-layers';
import { startRingPulse } from '@/lib/pulse/pulse-animation';
import { PULSE_LAYERS, setLayerVisible } from '@/lib/pulse/layers';
import { cornersFromPlacement, imageBoxesToGeo } from '@/lib/pulse/geo';
import CompareOverlay from './CompareOverlay';

const EarthMap = dynamic(() => import('@/components/map/EarthMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-bg-tertiary">
      <Spinner aria-label="지도 로딩 중" />
    </div>
  ),
});

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const IDLE_RESUME_MS = 45_000;

export default function PulseMap() {
  const { state, dispatch, items, palette } = usePulse();
  // 상황판은 테마와 상관없이 어두운 지구본 (설계)
  const mapStyleId = 'dark' as const;
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [styleSeq, setStyleSeq] = useState(0);
  const handlersBound = useRef(false);
  const stateRef = useRef(state);
  const paletteRef = useRef(palette);
  useEffect(() => {
    stateRef.current = state;
    paletteRef.current = palette;
  });
  const lastInteraction = useRef(0);
  useEffect(() => { lastInteraction.current = Date.now(); }, []);
  const loadedLayerData = useRef<Set<string>>(new Set());

  // 스타일 전환 때마다 다시 불린다 — 모든 add 는 멱등
  const onMapReady = useCallback((m: mapboxgl.Map) => {
    mapRef.current = m;
    m.setFog({ color: 'rgb(12,14,20)', 'high-color': 'rgb(30,40,70)', 'horizon-blend': 0.06, 'space-color': 'rgb(6,7,10)', 'star-intensity': 0.35 });
    for (const def of PULSE_LAYERS) def.add(m, undefined);
    addPulseLayers(m, paletteRef.current);
    loadedLayerData.current.clear();
    setMap(m);
    setStyleSeq((n) => n + 1);

    if (handlersBound.current) return;
    handlersBound.current = true;
    m.on('click', LYR.points, (e) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (!id) return;
      const f = e.features![0].geometry as GeoJSON.Point;
      dispatch({ type: 'focus', lng: f.coordinates[0], lat: f.coordinates[1], zoom: Math.max(m.getZoom(), 5), itemId: id });
    });
    m.on('click', LYR.clusters, (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates;
      dispatch({ type: 'focus', lng, lat, zoom: m.getZoom() + 2 });
    });
    m.on('mouseenter', LYR.points, (e) => {
      m.getCanvas().style.cursor = 'pointer';
      dispatch({ type: 'hover', id: (e.features?.[0]?.properties?.id as string) ?? null });
    });
    m.on('mouseleave', LYR.points, () => {
      m.getCanvas().style.cursor = '';
      dispatch({ type: 'hover', id: null });
    });
    const touch = () => {
      lastInteraction.current = Date.now();
      if (stateRef.current.spinning) dispatch({ type: 'setSpinning', spinning: false });
    };
    m.on('mousedown', touch);
    m.on('touchstart', touch);
    m.on('wheel', touch);
  }, [dispatch]);

  // 항목 데이터
  useEffect(() => {
    if (map) setGeoJSON(map, SRC_ITEMS, itemsToGeoJSON(items, palette));
  }, [map, items, palette, styleSeq]);

  // 팔레트 전환
  useEffect(() => { if (map) repaint(map, palette); }, [map, palette]);

  // 물결
  useEffect(() => (map ? startRingPulse(map) : undefined), [map, styleSeq]);

  // 선택·호버 강조
  useEffect(() => {
    if (!map || !map.getLayer(LYR.selected)) return;
    map.setFilter(LYR.selected, ['==', ['get', 'id'], state.selectedId ?? state.hoveredId ?? '']);
  }, [map, state.selectedId, state.hoveredId, styleSeq]);

  // 레이어 켜기·끄기 (한국 레이어는 처음 켤 때 데이터를 받는다)
  useEffect(() => {
    if (!map) return;
    for (const def of PULSE_LAYERS) {
      const on = state.activeLayers.includes(def.id);
      setLayerVisible(map, def, on);
      if (on && def.dataUrl && !loadedLayerData.current.has(def.id)) {
        loadedLayerData.current.add(def.id);
        fetch(def.dataUrl)
          .then((r) => (r.ok ? r.json() : EMPTY))
          .then((fc: GeoJSON.FeatureCollection) => setGeoJSON(map, `pulse-src-${def.id}`, fc))
          .catch(() => loadedLayerData.current.delete(def.id));
      }
    }
  }, [map, state.activeLayers, styleSeq]);

  // 이동
  useEffect(() => {
    if (!map || !state.focus) return;
    map.flyTo({ center: [state.focus.lng, state.focus.lat], zoom: state.focus.zoom, speed: 1.1, curve: 1.5, essential: true });
  }, [map, state.focus]);

  // 지구본 회전
  useEffect(() => {
    if (!map || !state.spinning) return;
    let stopped = false;
    const spin = () => {
      if (stopped) return;
      const c = map.getCenter();
      // 확대된 상태에서 회전을 다시 시작하면 먼저 지구본 크기로 물러난다
      if (map.getZoom() > 3) {
        map.easeTo({ center: [c.lng - 4, c.lat], zoom: 1.8, duration: 2500 });
        return;
      }
      map.easeTo({ center: [c.lng - 4, c.lat], duration: 1000, easing: (n) => n });
    };
    map.on('moveend', spin);
    spin();
    return () => { stopped = true; map.off('moveend', spin); };
  }, [map, state.spinning]);

  // 조작이 없으면 다시 회전
  useEffect(() => {
    const t = setInterval(() => {
      const s = stateRef.current;
      if (!s.spinning && !s.selectedId && !s.agentOpen && Date.now() - lastInteraction.current > IDLE_RESUME_MS) {
        dispatch({ type: 'setSpinning', spinning: true });
      }
    }, 5_000);
    return () => clearInterval(t);
  }, [dispatch]);

  // 영상 범위
  useEffect(() => {
    if (map) setGeoJSON(map, SRC_SCENES, scenesToGeoJSON(state.scenes, state.highlightedSceneId));
  }, [map, state.scenes, state.highlightedSceneId, styleSeq]);

  // 분석 결과
  useEffect(() => {
    if (!map) return;
    const a = state.analysis;
    const item = a ? items.find((i) => i.id === a.itemId) : undefined;
    const placement = item?.compare?.placement;
    if (map.getLayer(LYR.analysisImage)) map.removeLayer(LYR.analysisImage);
    if (map.getSource(SRC_ANALYSIS_IMAGE)) map.removeSource(SRC_ANALYSIS_IMAGE);
    setGeoJSON(map, SRC_ANALYSIS, EMPTY);
    if (!item?.analysis || !placement) return;
    const corners = cornersFromPlacement(placement);
    if (item.analysis.boxes) setGeoJSON(map, SRC_ANALYSIS, imageBoxesToGeo(corners, item.analysis.boxes));
    if (item.analysis.overlayUrl) {
      map.addSource(SRC_ANALYSIS_IMAGE, { type: 'image', url: item.analysis.overlayUrl, coordinates: corners });
      map.addLayer({ id: LYR.analysisImage, type: 'raster', source: SRC_ANALYSIS_IMAGE, paint: { 'raster-opacity': 0.85, 'raster-fade-duration': 400 } }, LYR.analysisFill);
    }
  }, [map, state.analysis, items, styleSeq]);

  return (
    <div className="absolute inset-0">
      <EarthMap
        mapStyleId={mapStyleId}
        initialStyle={mapStyleId}
        hideControls
        disableCatalogSearch
        projection="globe"
        center={[127, 25]}
        zoom={1.8}
        onMapReady={onMapReady}
      />
      {map && <CompareOverlay key={state.compareId ?? 'none'} map={map} styleSeq={styleSeq} />}
      <p className="pointer-events-none absolute bottom-6 right-8 text-body-xs-regular text-text-tertiary">
        © Mapbox © OpenStreetMap · NASA GIBS · USGS · NASA EONET
      </p>
    </div>
  );
}
```

- [ ] **Step 2: 전후 비교 오버레이**

지도 배치(`placement`)가 있으면 canvas source 하나에 전·후를 슬라이더 위치에서 나눠 그린다. 없으면 떠 있는 패널 슬라이더.

```tsx
// src/components/pulse/CompareOverlay.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import type mapboxgl from 'mapbox-gl';
import { usePulse, useItem } from './PulseContext';
import { cornersFromPlacement } from '@/lib/pulse/geo';
import { LYR } from '@/lib/pulse/map-layers';

const SRC = 'pulse-compare';
const LAYER = 'pulse-compare-layer';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export default function CompareOverlay({ map, styleSeq }: { map: mapboxgl.Map; styleSeq: number }) {
  const { state, dispatch } = usePulse();
  const item = useItem(state.compareId);
  const [ratio, setRatio] = useState(0.5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgs = useRef<{ before: HTMLImageElement; after: HTMLImageElement } | null>(null);
  const compare = item?.compare;
  const placement = compare?.placement;

  // 지도 위 canvas source
  useEffect(() => {
    if (!compare || !placement) return;
    let cancelled = false;
    const canvas = document.createElement('canvas');
    canvasRef.current = canvas;
    Promise.all([loadImage(compare.before.url), loadImage(compare.after.url)]).then(([before, after]) => {
      if (cancelled) return;
      imgs.current = { before, after };
      canvas.width = after.naturalWidth;
      canvas.height = after.naturalHeight;
      draw(canvas, before, after, 0.5);
      if (!map.getSource(SRC)) {
        map.addSource(SRC, { type: 'canvas', canvas, coordinates: cornersFromPlacement(placement), animate: true });
      }
      if (!map.getLayer(LAYER)) {
        map.addLayer({ id: LAYER, type: 'raster', source: SRC, paint: { 'raster-fade-duration': 300 } }, map.getLayer(LYR.analysisFill) ? LYR.analysisFill : undefined);
      }
    }).catch(() => { /* 이미지가 없으면 오버레이 없이 진행 */ });
    return () => {
      cancelled = true;
      if (map.getLayer(LAYER)) map.removeLayer(LAYER);
      if (map.getSource(SRC)) map.removeSource(SRC);
      imgs.current = null;
    };
  }, [map, compare, placement, styleSeq]);

  useEffect(() => {
    if (canvasRef.current && imgs.current) draw(canvasRef.current, imgs.current.before, imgs.current.after, ratio);
  }, [ratio]);

  if (!compare) return null;

  const close = () => dispatch({ type: 'showCompare', itemId: null });

  return (
    <div className="absolute bottom-112 left-1/2 z-20 w-[min(560px,calc(100%-32px))] -translate-x-1/2 rounded-md bg-bg-secondary/90 p-12 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      {!placement && (
        <div className="relative mb-12 aspect-[3/2] w-full overflow-hidden rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={compare.after.url} alt={`${item?.title} 이후`} className="absolute inset-0 h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={compare.before.url} alt={`${item?.title} 이전`} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - ratio * 100}% 0 0)` }} />
        </div>
      )}
      <div className="flex items-center gap-12">
        <span className="shrink-0 text-body-xs-regular font-medium text-text-tertiary tabular-nums">{compare.before.date}</span>
        <input
          type="range" min={0} max={1} step={0.01} value={ratio}
          onChange={(e) => setRatio(Number(e.target.value))}
          aria-label="전후 비교 슬라이더"
          className="w-full accent-[var(--accent)]"
        />
        <span className="shrink-0 text-body-xs-regular font-medium text-text-tertiary tabular-nums">{compare.after.date}</span>
        <button type="button" onClick={close} className="shrink-0 rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
          닫기
        </button>
      </div>
      <p className="mt-6 text-body-xs-regular text-text-tertiary">{compare.credit}</p>
    </div>
  );
}

/** 왼쪽은 이전, 오른쪽은 이후 */
function draw(canvas: HTMLCanvasElement, before: HTMLImageElement, after: HTMLImageElement, ratio: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const split = Math.round(w * ratio);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(after, 0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, split, h);
  ctx.clip();
  ctx.drawImage(before, 0, 0, w, h);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(split - 2, 0, 4, h);
}
```

- [ ] **Step 3: 타입 검사**

Run: `npx tsc --noEmit && npm run lint`
Expected: 오류 0 (새 파일에서 lint 경고·오류 없음). `map.setFog` 인자 타입 오류가 나면 mapbox-gl 타입의 `FogSpecification` 키 이름을 따른다. `type: 'canvas'` 소스 옵션 이름(`canvas`, `animate`)이 타입과 다르면 `node_modules/mapbox-gl/dist/mapbox-gl.d.ts` 의 `CanvasSourceSpecification` 을 확인해 맞춘다.

- [ ] **Step 4: Commit**

```bash
git add src/components/pulse/PulseMap.tsx src/components/pulse/CompareOverlay.tsx
git commit -m "feat(pulse): globe map with spin, focus, analysis overlay and before/after compare"
```

---

### Task 18: 패널 UI — 지표·피드·알림·상세·레이어

**Files:**
- Create: `src/components/pulse/MetricsStrip.tsx`, `src/components/pulse/FeedPanel.tsx`, `src/components/pulse/AlertToast.tsx`, `src/components/pulse/DetailCard.tsx`, `src/components/pulse/LayerButton.tsx`

이 태스크의 버튼은 지도 위 떠 있는 패널 안의 작은 조작이라 NDS `Button` 대신 링크형 버튼(헤더 내비와 같은 방식, NDS 토큰만)으로 만든다.

공통 패널 모양: `rounded-md bg-bg-secondary/88 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary shadow-6`.

- [ ] **Step 1: 지표 띠**

```tsx
// src/components/pulse/MetricsStrip.tsx
'use client';

import { useEffect, useState } from 'react';
import { usePulse } from './PulseContext';
import { computeMetrics } from '@/lib/pulse/metrics';
import { WATCHPOINTS } from '@/lib/pulse/watchpoints';
import { fmtNum } from '@/lib/format';

export default function MetricsStrip() {
  const { events, startedAt } = usePulse();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(t);
  }, []);
  const m = computeMetrics({ events, watchpointCount: WATCHPOINTS.length, now, startedAt });
  const utc = new Date(now).toISOString().slice(11, 19);
  const tiles = [
    { label: '오늘 감지한 사건', value: m.eventsToday },
    { label: '활성 감시 지점', value: m.activeWatchpoints },
    { label: '오늘 촬영 장면', value: m.scenesToday },
    { label: '처리 중 주문', value: m.ordersInProgress },
  ];
  return (
    <div className="pointer-events-auto flex items-stretch gap-1 overflow-x-auto rounded-md bg-bg-secondary/88 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      <div className="flex items-center gap-8 px-16 py-10">
        <span className="size-8 animate-pulse rounded-full bg-[var(--accent)]" />
        <span className="text-body-sm-medium text-text-primary">PULSE</span>
        <span className="text-body-xs-regular text-text-tertiary tabular-nums">UTC {utc}</span>
      </div>
      {tiles.map((t) => (
        <div key={t.label} className="flex flex-col justify-center border-l border-border-tertiary px-16 py-8">
          <span className="text-body-xs-regular text-text-tertiary whitespace-nowrap">{t.label}</span>
          <span className="text-body-md-medium text-text-primary tabular-nums">{fmtNum(t.value)}</span>
        </div>
      ))}
    </div>
  );
}
```

`fmtNum` 의 시그니처를 `src/lib/format.ts` 에서 확인하고 다르면 맞춘다 (`fmtNum(n: number): string` 가정).

- [ ] **Step 2: 피드**

```tsx
// src/components/pulse/FeedPanel.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BoardItem, FeedFilter } from '@/types/pulse';
import { usePulse } from './PulseContext';
import { sortByRecent } from '@/lib/pulse/items';
import { findAlert } from '@/lib/pulse/alerts';
import { categoryLabel, KIND_LABEL } from '@/lib/pulse/labels';
import { itemColor } from '@/lib/pulse/palette';

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'alert', label: '알림' },
  { id: 'event', label: '사건' },
  { id: 'watchpoint', label: '감시 지점' },
  { id: 'insight', label: 'Insight' },
];

function timeAgo(iso: string | undefined, now: number): string {
  if (!iso) return '';
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (min < 60) return `${Math.max(min, 1)}분 전`;
  if (min < 1440) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 1440)}일 전`;
}

export default function FeedPanel() {
  const { state, dispatch, items, palette } = usePulse();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const rows = useMemo(() => {
    const alerts = state.firedAlertIds
      .map((id) => findAlert(id))
      .filter((a): a is NonNullable<typeof a> => !!a)
      .map((a) => ({ key: a.id, item: items.find((i) => i.id === a.itemId), alert: a.message }));
    const filtered = state.feedFilter === 'all' || state.feedFilter === 'alert'
      ? items
      : items.filter((i) => i.kind === state.feedFilter);
    const list = state.feedFilter === 'alert' ? [] : sortByRecent(filtered).slice(0, 80).map((i) => ({ key: i.id, item: i, alert: null as string | null }));
    return state.feedFilter === 'all' || state.feedFilter === 'alert' ? [...alerts, ...list] : list;
  }, [items, state.feedFilter, state.firedAlertIds]);

  const open = (item: BoardItem | undefined) => {
    if (!item) return;
    dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: item.compare?.placement ? 12 : 6, itemId: item.id });
    if (item.compare) dispatch({ type: 'showCompare', itemId: item.id });
  };

  if (!state.feedOpen) {
    return (
      <button type="button" onClick={() => dispatch({ type: 'toggleFeed' })}
        className="pointer-events-auto rounded-md bg-bg-secondary/88 px-12 py-10 text-body-sm-medium text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        피드 열기
      </button>
    );
  }

  return (
    <aside className="pointer-events-auto flex h-full w-320 flex-col rounded-md bg-bg-secondary/88 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary shadow-6">
      <div className="flex items-center justify-between px-16 pt-12">
        <h2 className="text-body-md-medium text-text-primary">실시간 피드</h2>
        <button type="button" onClick={() => dispatch({ type: 'toggleFeed' })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
          접기
        </button>
      </div>
      <div className="flex gap-4 overflow-x-auto px-12 py-8">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" onClick={() => dispatch({ type: 'setFeedFilter', filter: f.id })}
            className={`shrink-0 rounded-sm px-10 py-6 text-body-xs-regular font-medium ${state.feedFilter === f.id ? 'bg-bg-primary text-text-interactive-primary' : 'text-text-tertiary'}`}>
            {f.label}
          </button>
        ))}
      </div>
      <ul className="flex-1 overflow-y-auto px-8 pb-8">
        {rows.map(({ key, item, alert }) => item && (
          <li key={key}>
            <button type="button" onClick={() => open(item)}
              onMouseEnter={() => dispatch({ type: 'hover', id: item.id })}
              onMouseLeave={() => dispatch({ type: 'hover', id: null })}
              className={`flex w-full gap-10 rounded-sm px-8 py-8 text-left transition-colors hover:bg-bg-primary ${state.hoveredId === item.id || state.selectedId === item.id ? 'bg-bg-primary' : ''}`}>
              <span className="mt-6 size-8 shrink-0 rounded-full" style={{ background: alert ? palette.alert : itemColor(palette, item.kind, item.severity) }} />
              <span className="min-w-0">
                <span className="block text-body-xs-regular text-text-tertiary">
                  {alert ? '알림' : KIND_LABEL[item.kind]} · {categoryLabel(item.category)}{item.occurredAt && !alert ? ` · ${timeAgo(item.occurredAt, now)}` : ''}
                </span>
                <span className="block truncate text-body-sm-medium text-text-primary">{alert ?? item.title}</span>
                {alert && <span className="block truncate text-body-xs-regular text-text-tertiary">{item.title}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
```

- [ ] **Step 3: 알림 토스트 + 스케줄러**

```tsx
// src/components/pulse/AlertToast.tsx
'use client';

import { useEffect } from 'react';
import { usePulse, useItem } from './PulseContext';
import { ALERTS, findAlert } from '@/lib/pulse/alerts';
import { findItem } from '@/lib/pulse/items';

const TOAST_MS = 9_000;

/** 알림이 뜨는 순간 전후 영상을 미리 받아 둔다 (발표 중 멈춤 방지, 설계) */
function preload(itemId: string) {
  const c = findItem(itemId)?.compare;
  if (!c) return;
  for (const url of [c.before.url, c.after.url]) {
    const img = new Image();
    img.src = url;
  }
}

export function useAlertScheduler() {
  const { dispatch } = usePulse();
  useEffect(() => {
    const timers = ALERTS.map((a) => setTimeout(() => {
      preload(a.itemId);
      dispatch({ type: 'fireAlert', alertId: a.id });
    }, a.delaySec * 1000));
    return () => timers.forEach(clearTimeout);
  }, [dispatch]);
}

export default function AlertToast() {
  const { state, dispatch, palette } = usePulse();
  const alert = state.toastAlertId ? findAlert(state.toastAlertId) : undefined;
  const item = useItem(alert?.itemId ?? null);

  useEffect(() => {
    if (!state.toastAlertId) return;
    const t = setTimeout(() => dispatch({ type: 'dismissToast' }), TOAST_MS);
    return () => clearTimeout(t);
  }, [state.toastAlertId, dispatch]);

  if (!alert || !item) return null;

  const open = () => {
    dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: item.compare?.placement ? 12.5 : 7, itemId: item.id });
    if (item.compare) dispatch({ type: 'showCompare', itemId: item.id });
    dispatch({ type: 'dismissToast' });
  };

  return (
    <div role="status" className="pointer-events-auto flex w-[min(440px,calc(100vw-32px))] items-center gap-12 rounded-md bg-bg-secondary/95 px-16 py-12 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary animate-in fade-in slide-in-from-top-2">
      <span className="size-10 shrink-0 animate-pulse rounded-full" style={{ background: palette.alert }} />
      <p className="min-w-0 flex-1 text-body-sm-medium text-text-primary">{alert.message}</p>
      <button type="button" onClick={open} className="shrink-0 rounded-sm bg-bg-primary px-12 py-6 text-body-sm-medium text-text-interactive-primary">
        보기
      </button>
    </div>
  );
}
```

> `animate-in fade-in slide-in-from-top-2` 는 이미 설치된 `tw-animate-css` 유틸리티다. 동작하지 않으면 지운다.

- [ ] **Step 4: 상세 카드**

```tsx
// src/components/pulse/DetailCard.tsx
'use client';

import Link from 'next/link';
import { usePulse, useItem } from './PulseContext';
import { categoryLabel, KIND_LABEL } from '@/lib/pulse/labels';
import { findItem } from '@/lib/pulse/items';

export default function DetailCard() {
  const { state, dispatch } = usePulse();
  const item = useItem(state.selectedId);
  if (!item) return null;

  const related = (item.relatedIds ?? []).map(findItem).filter((i): i is NonNullable<typeof i> => !!i);
  const date = item.occurredAt ? item.occurredAt.slice(0, 10).replaceAll('-', '.') : null;

  return (
    <section className="pointer-events-auto flex max-h-full w-340 flex-col overflow-hidden rounded-md bg-bg-secondary/92 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnailUrl} alt="" className="h-140 w-full object-cover" />
      )}
      <div className="flex-1 overflow-y-auto p-16">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-body-xs-regular text-text-tertiary">{KIND_LABEL[item.kind]} · {categoryLabel(item.category)}{date ? ` · ${date}` : ''}</span>
          <button type="button" onClick={() => dispatch({ type: 'select', id: null })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">닫기</button>
        </div>
        <h3 className="mb-8 text-heading-lg text-text-primary">{item.title}</h3>
        <p className="mb-12 text-body-sm-regular text-text-secondary">{item.summary}</p>

        <div className="mb-12 flex flex-wrap gap-8">
          {item.compare && (
            <button type="button" onClick={() => dispatch({ type: 'showCompare', itemId: item.id })}
              className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">전후 비교</button>
          )}
          <button type="button" onClick={() => dispatch({ type: 'askAgent', text: '이 지역 최근 영상 찾아줘' })}
            className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">이 지역 영상 찾기</button>
          {item.analysis && (
            <button type="button" onClick={() => dispatch({ type: 'askAgent', text: item.analysis!.type === 'burn-area' ? '불탄 면적 분석해줘' : '이 변화 분석하고 최신 영상 주문해줘' })}
              className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">Agent 분석</button>
          )}
        </div>

        {related.length > 0 && (
          <div className="mb-12">
            <h4 className="mb-6 text-body-xs-regular font-medium text-text-tertiary">연결된 항목</h4>
            <ul className="flex flex-col gap-4">
              {related.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => dispatch({ type: 'focus', lng: r.lng, lat: r.lat, zoom: 8, itemId: r.id })}
                    className="w-full truncate rounded-sm px-8 py-6 text-left text-body-sm-regular text-text-primary hover:bg-bg-primary">
                    {KIND_LABEL[r.kind]} · {r.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {item.news && item.news.length > 0 && (
          <div className="mb-12">
            <h4 className="mb-6 text-body-xs-regular font-medium text-text-tertiary">관련 뉴스</h4>
            <ul className="flex flex-col gap-6">
              {item.news.map((n) => (
                <li key={n.url}>
                  <a href={n.url} target="_blank" rel="noreferrer" className="block rounded-sm px-8 py-6 hover:bg-bg-primary">
                    <span className="block text-body-sm-regular text-text-primary">{n.title}</span>
                    <span className="block text-body-xs-regular text-text-tertiary">{n.source} · {n.publishedAt.replaceAll('-', '.')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-12 text-body-xs-regular">
          {item.href && <Link href={item.href} className="text-text-interactive-primary">자세히 보기</Link>}
          {item.source.url && <a href={item.source.url} target="_blank" rel="noreferrer" className="text-text-tertiary">출처 · {item.source.name}</a>}
        </div>
      </div>
    </section>
  );
}
```

타이포 토큰은 `src/styles/nds/typography.css` 에 있는 것만 쓴다 (`text-body-xs-medium`, `text-heading-sm` 은 없다 — Tailwind v4 는 없는 클래스를 조용히 버린다).

- [ ] **Step 5: 레이어 버튼**

```tsx
// src/components/pulse/LayerButton.tsx
'use client';

import { useState } from 'react';
import { usePulse } from './PulseContext';
import { PULSE_LAYERS } from '@/lib/pulse/layers';

const GROUPS = [
  { id: 'global', label: '전 세계' },
  { id: 'korea', label: '한국' },
] as const;

export default function LayerButton() {
  const { state, dispatch } = usePulse();
  const [open, setOpen] = useState(false);
  return (
    <div className="pointer-events-auto relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="rounded-md bg-bg-secondary/88 px-12 py-10 text-body-sm-medium text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        레이어{state.activeLayers.length > 0 ? ` ${state.activeLayers.length}` : ''}
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-8 w-240 rounded-md bg-bg-secondary/95 p-8 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
          {GROUPS.map((g) => (
            <div key={g.id} className="mb-4">
              <p className="px-8 py-6 text-body-xs-regular font-medium text-text-tertiary">{g.label}</p>
              {PULSE_LAYERS.filter((l) => l.group === g.id).map((l) => {
                const on = state.activeLayers.includes(l.id);
                return (
                  <label key={l.id} className="flex cursor-pointer items-center gap-8 rounded-sm px-8 py-6 hover:bg-bg-primary">
                    <input type="checkbox" checked={on} onChange={() => dispatch({ type: 'setLayer', layerId: l.id, on: !on })} className="accent-[var(--accent)]" />
                    <span className="text-body-sm-regular text-text-primary">{l.label}</span>
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 6: 타입 검사**

Run: `npx tsc --noEmit && npm run lint`
Expected: 오류 0 (새 파일에서 lint 경고·오류 없음).

- [ ] **Step 7: Commit**

```bash
git add src/components/pulse/MetricsStrip.tsx src/components/pulse/FeedPanel.tsx src/components/pulse/AlertToast.tsx src/components/pulse/DetailCard.tsx src/components/pulse/LayerButton.tsx
git commit -m "feat(pulse): metrics strip, live feed, alert toast, detail card and layer menu"
```

---

### Task 19: Agent UI 와 페이지 조립

**Files:**
- Create: `src/components/pulse/AgentCards.tsx`, `src/components/pulse/AgentDock.tsx`, `src/components/pulse/AgentPanel.tsx`, `src/components/pulse/PulseBoard.tsx`, `src/app/(main)/pulse/page.tsx`, `src/app/(main)/pulse/layout.tsx`

- [ ] **Step 1: 카드**

```tsx
// src/components/pulse/AgentCards.tsx
'use client';

import type { AgentCard } from '@/types/pulse';
import { usePulse } from './PulseContext';
import { fmtNum } from '@/lib/format';

const CARD = 'rounded-sm bg-bg-primary p-12';

export default function AgentCards({ cards, onAsk }: { cards: AgentCard[]; onAsk: (q: string) => void }) {
  const { state, dispatch } = usePulse();
  return (
    <div className="mt-8 flex flex-col gap-8">
      {cards.map((c, i) => {
        switch (c.kind) {
          case 'imagery':
            return (
              <div key={i} className={CARD}>
                <p className="mb-8 text-body-xs-regular font-medium text-text-tertiary">EP 카탈로그 · {c.scenes.length}장</p>
                <ul className="flex flex-col gap-6">
                  {c.scenes.map((s) => (
                    <li key={s.id}
                      onMouseEnter={() => dispatch({ type: 'highlightScene', id: s.id })}
                      onMouseLeave={() => dispatch({ type: 'highlightScene', id: null })}
                      className={`flex items-center gap-10 rounded-sm p-6 ${state.highlightedSceneId === s.id ? 'bg-bg-secondary' : ''}`}>
                      {s.thumbnailUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.thumbnailUrl} alt="" className="size-40 shrink-0 rounded-xs object-cover" />
                      )}
                      <span className="min-w-0 text-body-xs-regular text-text-tertiary tabular-nums">
                        <span className="block text-body-sm-medium text-text-primary">{s.satelliteName} · {s.gsdMeters}m</span>
                        {s.acquiredAt.slice(0, 10)} · 구름 {s.cloudCover}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          case 'quote':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">견적</p>
                <p className="text-body-sm-regular text-text-primary tabular-nums">{c.quote.satelliteName} · {fmtNum(c.quote.areaKm2)} km²</p>
                <p className="text-heading-lg text-text-primary tabular-nums">${fmtNum(c.quote.price, 2)}</p>
                {!c.quote.valid && <p className="mt-4 text-body-xs-regular text-text-tertiary">{c.quote.reason}</p>}
              </div>
            );
          case 'order':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-interactive-primary">주문 완료</p>
                <p className="text-body-sm-medium text-text-primary tabular-nums">{c.order.orderId}</p>
                <p className="text-body-xs-regular text-text-tertiary tabular-nums">
                  {c.order.satelliteName} · {fmtNum(c.order.areaKm2)} km² · ${fmtNum(c.order.price, 2)} · 납기 {c.order.eta.replaceAll('-', '.')}
                </p>
              </div>
            );
          case 'analysis':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">{c.title}</p>
                <div className="mb-8 grid grid-cols-3 gap-8">
                  {c.stats.map((s) => (
                    <div key={s.label}>
                      <p className="text-body-md-medium text-text-primary tabular-nums">{s.value}</p>
                      <p className="text-body-xs-regular text-text-tertiary">{s.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-body-xs-regular text-text-tertiary">{c.summary}</p>
              </div>
            );
          case 'news':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">관련 뉴스</p>
                {c.articles.map((n) => (
                  <a key={n.url} href={n.url} target="_blank" rel="noreferrer" className="block py-4 text-body-sm-regular text-text-primary hover:underline">
                    {n.title} <span className="text-body-xs-regular text-text-tertiary">· {n.source}</span>
                  </a>
                ))}
              </div>
            );
          case 'suggestions':
            return (
              <div key={i} className="flex flex-col gap-6">
                {c.questions.map((q) => (
                  <button key={q} type="button" onClick={() => onAsk(q)} className="rounded-sm bg-bg-primary px-12 py-8 text-left text-body-sm-regular text-text-interactive-primary">
                    {q}
                  </button>
                ))}
              </div>
            );
        }
      })}
    </div>
  );
}
```

- [ ] **Step 2: 하단 입력창과 오른쪽 패널**

```tsx
// src/components/pulse/AgentDock.tsx
'use client';

import { useState } from 'react';
import { SUGGESTED_QUESTIONS } from '@/lib/pulse/agent/scenarios';

export default function AgentDock({ onSend, busy }: { onSend: (q: string) => void; busy: boolean }) {
  const [text, setText] = useState('');
  const submit = (q: string) => {
    if (!q.trim()) return;
    onSend(q);
    setText('');
  };
  return (
    <div className="pointer-events-auto flex w-[min(640px,calc(100vw-32px))] flex-col gap-8">
      <div className="flex flex-wrap justify-center gap-6">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button key={q} type="button" disabled={busy} onClick={() => submit(q)}
            className="rounded-sm bg-bg-secondary/88 px-10 py-6 text-body-xs-regular text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary hover:text-text-interactive-primary">
            {q}
          </button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(text); }}
        className="flex items-center gap-8 rounded-md bg-bg-secondary/92 px-16 py-10 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        <span className="text-body-sm-medium text-text-interactive-primary">EP Agent</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="무엇이든 물어보세요"
          aria-label="Agent 에게 질문" className="min-w-0 flex-1 bg-transparent text-body-md-regular text-text-primary outline-none placeholder:text-text-tertiary" />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-sm bg-bg-interactive-primary px-12 py-6 text-body-sm-medium text-text-inverse disabled:opacity-40">
          보내기
        </button>
      </form>
    </div>
  );
}
```

```tsx
// src/components/pulse/AgentPanel.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { Spinner } from '@naraspace-technology/nds/components';
import type { AgentMessage } from './useAgent';
import AgentCards from './AgentCards';
import { usePulse } from './PulseContext';

export default function AgentPanel({ messages, busy, onSend }: { messages: AgentMessage[]; busy: boolean; onSend: (q: string) => void }) {
  const { state, dispatch } = usePulse();
  const [text, setText] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  return (
    <aside className="pointer-events-auto flex h-full w-380 flex-col rounded-md bg-bg-secondary/92 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      <div className="flex items-center justify-between border-b border-border-tertiary px-16 py-12">
        <h2 className="text-body-md-medium text-text-primary">EP Agent</h2>
        <div className="flex gap-4">
          <button type="button" onClick={() => dispatch({ type: 'toggleAgentPin' })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
            {state.agentPinned ? '고정 해제' : '고정'}
          </button>
          {!state.agentPinned && (
            <button type="button" onClick={() => dispatch({ type: 'setAgentOpen', open: false })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
              닫기
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-16 py-12">
        {messages.map((m) => (
          <div key={m.id} className={`mb-16 ${m.role === 'user' ? 'text-right' : ''}`}>
            {m.role === 'user' ? (
              <p className="inline-block rounded-sm bg-bg-primary px-12 py-8 text-body-sm-regular text-text-primary">{m.text}</p>
            ) : (
              <>
                {m.text && <p className="whitespace-pre-wrap text-body-sm-regular text-text-primary">{m.text.trim()}</p>}
                {m.status && (
                  <p className="mt-6 flex items-center gap-6 text-body-xs-regular text-text-tertiary"><Spinner size="sm" aria-label={m.status} />{m.status}</p>
                )}
                <AgentCards cards={m.cards} onAsk={onSend} />
              </>
            )}
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onSend(text); setText(''); } }} className="flex gap-8 border-t border-border-tertiary p-12">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="이어서 물어보세요" aria-label="Agent 에게 질문"
          className="min-w-0 flex-1 rounded-sm bg-bg-primary px-12 py-8 text-body-sm-regular text-text-primary outline-none placeholder:text-text-tertiary" />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-sm bg-bg-interactive-primary px-12 py-8 text-body-sm-medium text-text-inverse disabled:opacity-40">보내기</button>
      </form>
    </aside>
  );
}
```

NDS `Spinner` 의 `size` prop 이름을 문서에서 확인하고 다르면 맞춘다.

- [ ] **Step 3: 보드 조립**

```tsx
// src/components/pulse/PulseBoard.tsx
'use client';

import { useCallback, useEffect, useRef } from 'react';
import { PulseProvider, usePulse } from './PulseContext';
import PulseMap from './PulseMap';
import MetricsStrip from './MetricsStrip';
import FeedPanel from './FeedPanel';
import AlertToast, { useAlertScheduler } from './AlertToast';
import DetailCard from './DetailCard';
import LayerButton from './LayerButton';
import AgentDock from './AgentDock';
import AgentPanel from './AgentPanel';
import { useAgent } from './useAgent';
import type { AgentRequest } from '@/types/pulse';

function Board() {
  const { state, dispatch, items } = usePulse();
  useAlertScheduler();
  const contextRef = useRef<AgentRequest['context']>({ selectedId: null });
  useEffect(() => {
    const sel = state.selectedId ? items.find((i) => i.id === state.selectedId) : undefined;
    contextRef.current = {
      selectedId: state.selectedId,
      selected: sel ? { lng: sel.lng, lat: sel.lat, title: sel.title } : undefined,
    };
  });
  const getContext = useCallback(() => contextRef.current, []);
  const agent = useAgent(dispatch, getContext);

  const ask = useCallback((q: string) => {
    dispatch({ type: 'setAgentOpen', open: true });
    agent.send(q);
  }, [agent, dispatch]);

  // 상세 카드 버튼 등에서 보낸 질문
  const lastDraft = useRef(0);
  useEffect(() => {
    const d = state.agentDraft;
    if (d && d.seq !== lastDraft.current) {
      lastDraft.current = d.seq;
      agent.send(d.text);
    }
  }, [state.agentDraft, agent]);

  const agentVisible = state.agentOpen || state.agentPinned;

  return (
    <div className="relative h-[calc(100dvh-var(--header-height))] w-full overflow-hidden bg-bg-tertiary">
      <PulseMap />
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-12 p-16">
        <div className="flex items-start justify-between gap-12">
          <div className="flex items-start gap-12">
            <LayerButton />
            <MetricsStrip />
          </div>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-80 z-30 -translate-x-1/2"><AlertToast /></div>
        <div className="flex min-h-0 flex-1 gap-12">
          <div className="min-h-0">{<FeedPanel />}</div>
          <div className="flex-1" />
          <div className="flex min-h-0 gap-12">
            <div className="min-h-0"><DetailCard /></div>
            {agentVisible && <div className="min-h-0"><AgentPanel messages={agent.messages} busy={agent.busy} onSend={ask} /></div>}
          </div>
        </div>
        {!agentVisible && (
          <div className="flex justify-center"><AgentDock onSend={ask} busy={agent.busy} /></div>
        )}
      </div>
    </div>
  );
}

export default function PulseBoard() {
  return (
    <PulseProvider>
      <Board />
    </PulseProvider>
  );
}
```

- [ ] **Step 4: 페이지와 제목**

```tsx
// src/app/(main)/pulse/page.tsx
'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// window 크기·mapbox 를 쓰므로 클라이언트에서만 그린다
const PulseBoard = dynamic(() => import('@/components/pulse/PulseBoard'), { ssr: false });

export default function PulsePage() {
  return (
    <Suspense>
      <PulseBoard />
    </Suspense>
  );
}
```

```tsx
// src/app/(main)/pulse/layout.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pulse | EarthPaper',
};

export default function PulseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
```

> `useSearchParams` 는 Suspense 경계가 필요하다 (Next 16 문서 확인). Footer 는 `(main)/layout.tsx` 가 붙인다 — 지도는 화면 높이를 꽉 채우고 Footer 는 스크롤 아래에 남는다 (`/core` 와 같은 방식인지 `src/app/(main)/core/page.tsx` 최상위 컨테이너 클래스를 보고 맞춘다).

- [ ] **Step 5: 타입 검사와 테스트**

Run: `npx tsc --noEmit && npm test && npm run lint`
Expected: 오류 0, 전부 PASS, 새 파일 lint 깨끗.

- [ ] **Step 6: Commit**

```bash
git add src/components/pulse src/app/\(main\)/pulse
git commit -m "feat(pulse): agent dock, panel, cards and /pulse page assembly"
```

---

### Task 20: 기존 `/map` 정리·헤더·홈 진입점

**Files:**
- Delete: `src/app/(main)/map/page.tsx`, `src/app/(main)/map/layout.tsx`
- Modify: `src/app/(auth)/login/page.tsx:38`, `src/app/auth/callback/route.ts:7`, `src/app/(main)/daily/page.tsx:187`, `src/app/(main)/explore/page.tsx:209`, `src/app/(main)/payment/fail/page.tsx:34`, `src/app/(main)/payment/success/page.tsx:100,118,134`, `src/app/(main)/portal/page.tsx:107`, `src/app/(main)/quiz/page.tsx:230`, `next.config.ts`, `src/components/layout/Header.tsx`, `src/components/dashboard/DashboardClient.tsx:504-508`

- [ ] **Step 1: 지울 파일 확인 후 삭제**

Run: `git rm "src/app/(main)/map/page.tsx" "src/app/(main)/map/layout.tsx"`

- [ ] **Step 2: 링크 교체**

Edit 도구로 한 곳씩 바꾼다. 행선지는 두 가지다:
- **결제 페이지**(`payment/fail` 1곳, `payment/success` 3곳)의 `/map` → **`/core`**. 옛 `/map` 은 Toss 구매 화면이었고, 구매 흐름은 `/core` 에 남아 있다 (Pulse 는 구매 시연만 한다).
- **나머지**(로그인 `router.push`, `auth/callback` 의 `next ??`, `daily`·`explore`·`portal`·`quiz`) → **`/pulse`**.

바꾼 뒤:

Run: `grep -rn "'/map'\|\"/map\"" src --include=*.ts --include=*.tsx`
Expected: 출력 없음.

- [ ] **Step 3: 옛 주소 리다이렉트**

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["100.111.49.2", "172.18.128.1", "192.168.1.101"],
  async redirects() {
    return [{ source: '/map', destination: '/pulse', permanent: false }];
  },
};

export default nextConfig;
```

- [ ] **Step 4: 헤더에 Pulse**

`Header.tsx` 데스크톱 내비(`<nav className="hidden md:flex ...">`) 맨 앞, `오늘의 지구` 링크 앞에:

```tsx
            <Link href="/pulse" className={desktopNavClass(pathname.startsWith('/pulse'))}>
              Pulse
            </Link>
```

모바일 메뉴 `<div className="py-8">` 바로 안 맨 앞에:

```tsx
            <Link href="/pulse" className={mobileNavClass(pathname.startsWith('/pulse'))}>
              Pulse
            </Link>
```

- [ ] **Step 5: 홈 진입점**

`DashboardClient.tsx` "오늘의 지구" 패널 버튼(`render={<Link href="/core" />}` … `Core`)을 다음으로 바꾼다:

```tsx
                  render={<Link href="/pulse" />}
                  nativeButton={false}
                >
                  Pulse
```

(`QuickActionBtn href="/core"` 의 "위성지도"는 그대로 둔다.)

- [ ] **Step 6: 확인**

Run: `npx tsc --noEmit && npm test && npm run lint`
Expected: 오류 0, 전부 PASS. lint 는 새로 생긴 경고만 고친다 (기존 경고는 손대지 않는다).

- [ ] **Step 7: Commit**

```bash
git add -A src next.config.ts
git commit -m "feat(pulse): retire /map, add Pulse to header and home"
```

---

### Task 21: 배치 맞추기·실연동 확인·색 고르기

**Files:**
- Modify: `src/lib/pulse/watchpoints.ts` (`placement` 값)

- [ ] **Step 1: 개발 서버**

Run (background): `npm run dev`
Expected: `localhost:3000` 준비. 미들웨어가 매 요청 Supabase 를 부른다 — 페이지가 눈에 띄게 느리면 기록만 하고 넘어간다 (범위 밖).

- [ ] **Step 2: API 실연동**

```bash
curl -s localhost:3000/api/pulse/events | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const d=JSON.parse(s);console.log('items',d.items.length)})"
curl -sN -X POST localhost:3000/api/pulse/agent -H 'content-type: application/json' -d '{"message":"이 변화 분석하고 최신 영상 주문해줘","context":{"selectedId":null}}' | grep -o '"type":"[a-z_]*"' | sort | uniq -c
```
Expected: items 50개 이상. Agent 응답에 `text`, `tool_status`, `ui_action`, `card`, `done` 이 모두 있다.

- [ ] **Step 3: 화면 확인 (gstack `/browse`, mcp__claude-in-chrome 금지)**

`/browse` 스킬로 `http://localhost:3000/pulse` 를 1600×1000 에서 열고 스크린샷을 남기며 이야기 순서대로 확인한다. 사용 후 bun 데몬을 정리한다 (`feedback_bun-zombie`).

| 확인 | 기대 |
|---|---|
| 첫 화면 | 어두운 지구본이 돌고, 점·클러스터가 보이고, 지표 띠 숫자가 올라간다 |
| 6초 | "남포 조선소: 신규 대형 함정 정박 감지" 토스트 |
| 토스트 "보기" | 남포로 날아가 전후 영상이 지도에 깔리고 슬라이더가 동작 |
| 예시 칩 "남포 조선소 변화 분석하고…" | 패널이 열리고 영상 카드 → 견적 → 주문 완료 → 지도에 변화 상자 4개 |
| 28초 알림 → 산타로사 | 전후 영상, Agent "불탄 면적" → 심각도 오버레이 + 7,428.8 ha |
| 레이어 → 야간 불빛·구름·실제 색 | 타일이 깔린다 |
| 피드 필터·호버 | 지도 강조 연동 |
| 콘솔 | 오류 없음 (`/browse` 콘솔 확인) |
| `/core` 회귀 | 그리기 도구(다각형·휴지통)가 보이고, 네트워크에 `/api/catalog/search` 요청이 나간다 (Supabase 가 죽어 있어 500 이어도 요청이 나가면 기존 동작 유지) |
| `/map` | `/pulse` 로 넘어간다 |

- [ ] **Step 4: 전후 영상 배치 맞추기**

위성 배경지도(레이어 버튼 대신 `useThemedMapStyle` 기본이 dark 이므로, 임시로 `PulseMap` 의 `mapStyleId` 를 `'satellite'` 로 바꿔 확인하고 되돌린다)에서 남포 전후 영상의 해안선·부두가 배경과 겹치도록 `wp-nampo.compare.placement.center`·`widthKm` 를 조정한다. 한 번에 경도 ±0.002, 폭 ±0.2km 씩. 산타로사도 섬 윤곽이 맞을 때까지 같은 방식으로. 맞춘 값으로 테스트를 다시 돌린다.

Run: `npx vitest run src/lib/pulse`
Expected: PASS.

```bash
git add src/lib/pulse/watchpoints.ts
git commit -m "fix(pulse): calibrate before/after image placement"
```

- [ ] **Step 5: 화면 캡처 공유와 색 선택 (사용자 확인)**

데스크톱(1600×1000)과 모바일(390×844) 캡처를 `?palette=a`, `?palette=b`, `?palette=c` 각각 남포 원스톱이 끝난 장면으로 찍어 사용자에게 보내고, 색 후보 하나를 고르게 한다. 고른 후보를 `paletteFromParam` 의 기본값으로 바꾸고 커밋한다.

```bash
git add src/lib/pulse/palette.ts
git commit -m "feat(pulse): default palette chosen"
```

- [ ] **Step 6: 마무리 확인**

Run: `npx tsc --noEmit && npm test && npm run build`
Expected: 오류 0, 전부 PASS, 빌드 성공.

---

## 자체 검토 결과

- **설계 대비 바뀐 것**: GDELT 뉴스 라우트는 1단계에서 뺐고, 전후 영상 위치는 모서리 대신 `placement`(중심·폭)로 적는다. 둘 다 `docs/PULSE_DESIGN.md` 에 반영돼 있다.
- **타입 일관성**: `PulseAction` 의 `focus`·`showCompare`·`showAnalysis`·`setScenes`·`setLayer` 를 대본 엔진·reducer·화면이 같은 이름으로 쓴다. `AgentCard.kind` 6종을 `AgentCards` 가 모두 처리한다.
- **알려진 위험**: mapbox-gl 3.x 의 레이어 타입 이름(`AnyLayer` vs `LayerSpecification`), `setFog` 옵션, canvas source 옵션 — 각 태스크에 확인 방법을 적었다.

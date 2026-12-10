# Design: EP Map 상황판 — Map·Insight·Agent 통합 메인

작성 2026-12-10 · 라우트 `/map` · 브랜치 `feat/map-board` (worktree `earthpaper-map-board`)
개정 2026-12-10 — 스펙 리뷰 반영 (2단계 분할, EarthMap 확장 prop, 견적 정의, Agent 계약, 출처 축소)

## 무엇을 만드나

운영 EarthPaper(ep.naraspace.com)의 세 기능, EP Map·EP Insight·EP Agent 가 하나로 맞물린 모습을 보여주는
기획 시연 페이지. 지금 홈(블룸버그풍 Insight 메인)은 그대로 두고, Map 을 또 하나의 메인으로 세운다.

- `/map` 을 열면 전 세계 사건사고, 감시 지점, 우리 Insight 가 지도 위에 펼쳐진 **상황판**이 보인다.
- 가볍게 보는 고객은 레이어를 바꿔 시각화된 데이터를 본다 (서울·경기 데모처럼).
- 깊게 들어가는 고객은 Agent 에게 영상 검색, 구매, 분석을 맡긴다.

## 사용자 결정 (2026-12-10)

| 항목 | 결정 |
|---|---|
| 작업 방식 | 기존 `earthpaper` 저장소 대수술 (새 저장소 아님). 블룸버그풍 홈은 유지 |
| 실데이터 범위 | 사건·레이어·영상 검색은 실데이터, 구매·분석은 흐름만 시연 |
| 영상 카탈로그 | 공개 STAC. 운영 EP 카탈로그 API 는 기획 단계에서 불필요 — 어댑터 자리만 남김 |
| 사건 범위 | 자연재해(실시간) + 감시 지점(우리 Insight 장소) + 관련 뉴스 |
| 뉴스 | 지도에 따로 뿌리지 않고, 사건·감시 지점의 "관련 뉴스"로 붙인다 |
| Insight 출처 | 운영 EP 글(좌표 부여) + 저장소 깊은 Insight 페이지(북한 조선소, `/climate` 메탄 등) |
| Agent 모델 | Gemini 무료 등급 (추가 요금 불가). 한도 초과 시 시연 시나리오 모드 |
| 로그인 | 없음. 호출 횟수 제한만 |
| 화면 배치 | 지도 전면 + 하단 Agent 입력창(B). 왼쪽 피드·오른쪽 Agent 패널은 고정 가능 → 둘 다 고정하면 3단 상황실(A) |
| 구현 방식 | 새 `/map` + 상황판 전용 공통 부품 신설. 기존 `/core`·`/seoul`·`/gyeonggi` 는 건드리지 않음 (필요한 코드는 **복사**, 추출 아님) |
| 상태 공유 | React Context + useReducer (새 라이브러리 없음) |
| 색 | **DESIGN.md 팔레트에 묶지 않는다.** 상황판용 색(사건 분류, 심각도, 감시 지점, 레이어)은 구현 초반 시안으로 제안해 승인받는다. 간격·글꼴·radius·움직임은 NDS 토큰을 따른다 |

## 단계

한 번에 하기엔 크므로 두 단계로 나눠 각각 계획·구현·확인한다.

| 단계 | 범위 | 끝났을 때 보이는 것 |
|---|---|---|
| **1. 상황판** | 사건·감시 지점·Insight, 피드, 상세 카드, 관련 뉴스, 레이어·지역 프리셋, 색 시안 | 지도 위 전 세계 사건과 우리 Insight, 눌러서 상세·뉴스, 레이어 전환 |
| **2. Agent** | `/api/agent`, 도구 8개, 영상 검색(STAC), AOI 그리기, 견적·주문서·분석 시연, 시연 시나리오 모드 | 대화로 영상 찾고, 견적·주문서·분석 결과가 지도와 함께 나옴 |

1단계 화면에도 하단 Agent 입력창 자리는 두되, 2단계 전까지는 비활성("준비 중") 상태로 둔다.

## 1. 구조

저장소 배치(`components/기능`, `lib/`, `types/`, `app/api/`)를 따른다.

### 데이터 부품 — `src/lib/board/`

| 부품 | 역할 | 출처 | 단계 |
|---|---|---|---|
| `events` | 실시간 자연재해 | USGS 지진 GeoJSON 피드(M4.5+), NASA EONET v3 (산불·화산·폭풍·홍수 등, 키 불필요) | 1 |
| `watchpoints` | 감시 지점 | TS 데이터 모듈 (북한 조선소, 메탄 지점, 주요 항만 등) | 1 |
| `insights` | Insight 글 | TS 데이터 모듈 (운영 EP 글 + 저장소 깊은 Insight 페이지) | 1 |
| `news` | 항목별 관련 뉴스 | GDELT DOC API. 상세 카드를 열 때만 조회 | 1 |
| `imagery` | 영상 검색 | `ImageryCatalog` 인터페이스 + STAC 어댑터(Element84 earth-search v1, **Sentinel-2 L2A 만**) | 2 |

- 각 출처는 "원본 응답 → 공통 타입" 변환 함수를 따로 두고, 변환 함수 단위로 테스트한다.
- NASA FIRMS 는 쓰지 않는다 (키 필요, 전 세계 수천 점 집계 부담). 산불은 EONET `wildfires` 분류로 받는다.
- Landsat 은 쓰지 않는다 (earth-search 의 Landsat 자산은 요청자 부담이라 썸네일이 안 뜰 수 있음).
- `watchpoints`·`insights` 는 서버·클라이언트 양쪽에서 import 하는 정적 모듈이다. 클라이언트는 정적 import 로 바로 그리고, 서버 도구(`find_items`)도 같은 모듈을 읽는다.

### 출처별 변환 규칙

| 출처 | 가져오는 범위 | severity | 진행 중 |
|---|---|---|---|
| USGS | 최근 7일 M4.5+ | M6.0+ high, M5.0–5.9 medium, 그 밖 low (USGS `alert` 가 orange/red 면 high) | 24시간 이내 |
| EONET | `status=open`, 최근 30일 | 분류 기준: 화산·심한 폭풍 high, 산불·홍수 medium, 그 밖 low | `closed` 값 없음 |

EONET 이벤트가 여러 좌표를 가지면 가장 최근 좌표를 쓴다.

### 레이어 목록 — `src/lib/layers/registry.ts`

- 레이어마다 id, 이름, 분류, 데이터 주소, LIVE/DEMO 여부, 지도에 그리는 방법(Mapbox layer spec 생성 함수)을 적는다.
- **한국 레이어** (`/core` 공공 레이어에서 복사): 대기질·기상관측·교통·날씨예보. 모두 한국 범위 데이터다.
  - `/core` 의 KMA 지진·산불 레이어는 뺀다 (USGS·EONET 사건과 겹치고, 산불은 FIRMS 를 다시 끌어옴).
  - 이 라우트들은 실패하면 목업으로 대체하고 `X-Data-Source: mock|mock-fallback` 헤더로 알린다. 상황판은 이 헤더를 읽어 목업일 때 **DEMO 배지**를 붙인다. LIVE 배지는 실제 응답일 때만.
  - 전 세계 데이터 레이어는 이번 범위에 없다. 전 세계 수준의 정보는 사건·감시 지점·Insight 가 맡는다.
- **지역 프리셋**: 서울·경기는 일반 레이어로 넣지 않는다 (지역 밖을 가리는 마스크·고정 중심이 있어 전 세계 지도를 덮음). 대신 "지역 데모" 프리셋으로 둔다 — 고르면 해당 지역으로 이동하고 그 지역 레이어와 마스크를 켜고, 프리셋을 끄면 전부 걷는다.
- 기존 API 라우트(`/api/layers/*`)를 그대로 부른다. 기존 페이지는 이 목록으로 옮기지 않는다.
- 레이어 추가 함수는 여러 번 불려도 안전해야 한다 (`EarthMap` 은 스타일 전환 후 `onMapReady` 를 다시 부름).

### API — 전부 새로 만든다. 기존 `/api/chat` 은 건드리지 않는다

| 라우트 | 역할 | 단계 |
|---|---|---|
| `/api/board/events` | USGS·EONET 을 `BoardItem[]` 로. 서버 메모리 캐시 5분, 실패 시 직전 값 유지. 응답에 출처별 성공 여부 포함 | 1 |
| `/api/board/news?itemId=` | 항목 하나의 관련 뉴스. 항목당 캐시 30분, 타임아웃 8초 | 1 |
| `/api/imagery/search` | bbox/AOI·기간·최대 구름량으로 영상 검색 | 2 |
| `/api/agent` | 도구 호출 Agent, SSE 스트리밍 (Gemini) | 2 |

- GDELT 질의는 항목의 장소명 + 분류 키워드로 만들고, 기간은 최근 7일. GDELT 는 IP당 약 5초에 1회 제한이라 캐시가 필수다.
- 호출 제한은 기존 `lib/rate-limit.ts` 를 재사용한다. `/api/agent` 는 `RATE_LIMITS.chat`(분당 10), `/api/board/news` 는 별도 제한을 둔다.

### 화면 — `src/components/board/`

지도, 왼쪽 피드, 하단 Agent 입력창, 오른쪽 Agent 패널, 상세 카드, 레이어 버튼(지역 프리셋 포함).

지도는 기존 `components/map/EarthMap.tsx` 를 쓰되, **확장 prop 하나를 추가**한다.
- `disableCatalogSearch?: boolean` — 켜면 `moveend` 마다 `/api/catalog/search`(Supabase, 현재 죽어 있음)를 부르지 않고 `catalog-footprints` 도 그리지 않는다. 기본값 false 라 기존 페이지 동작은 그대로다.
- 상황판은 그리기 도구가 필요하므로(2단계 AOI) `hideControls` 는 쓰지 않고 이 prop 으로 카탈로그 검색만 끈다.
- `EarthMap` 의 초기화 effect 가 콜백 참조에 묶여 있으므로, 상황판에서 넘기는 콜백은 모두 `useCallback` 으로 고정한다.

### 상태 — `BoardContext` (Context + useReducer)

선택된 항목, 켜진 레이어, 지역 프리셋, 피드 필터, 패널 열림·고정, (2단계) 영상 검색 결과·강조된 영상, AOI, 주문서, 분석 결과.
피드·지도·Agent 가 같은 상태를 읽고, Agent 의 화면 명령도 같은 reducer 액션으로 들어온다.

## 2. 데이터 모델

```ts
type BoardItem = {
  id: string;
  kind: 'event' | 'watchpoint' | 'insight';
  title: string;
  summary: string;
  lng: number; lat: number;
  occurredAt?: string;            // 사건 발생 시각, 글 게시일 (ISO)
  category: string;               // earthquake, wildfire, volcano, severe-storm, flood, shipyard, methane …
  severity?: 'low' | 'medium' | 'high';
  active?: boolean;               // 진행 중 (변환 규칙 표 참고)
  source: { name: string; url?: string };
  thumbnailUrl?: string;
  relatedIds?: string[];          // 사건 ↔ 감시 지점 ↔ Insight 연결
};

type NewsArticle = { title: string; url: string; source: string; publishedAt: string; lang: string };

type ImageryScene = {
  id: string;
  provider: 'stac' | 'ep';
  satellite: string;
  acquiredAt: string;
  cloudCover?: number;
  gsdMeters?: number;
  footprint: GeoJSON.Polygon;
  thumbnailUrl?: string;
};
```

- `relatedIds` 가 세 기능을 묶는 고리다. 감시 지점을 누르면 관련 Insight 가 같이 뜨고, Agent 도 이 연결로 관련 글을 안내한다.
- 구매·분석은 DB 에 저장하지 않는다. 화면 상태의 임시 주문서로 처리한다.

### 견적의 의미

STAC 영상(Sentinel-2)은 **참고 영상**일 뿐 판매 대상이 아니다. 견적은 "이 AOI 를 EP 위성(Observer 또는 SpaceEye-T)으로 받으면 얼마"로 정의한다.
- 가격: `lib/geo.ts` 의 `calculatePrice(areaKm2, satellite)`, 면적 검증: `validateAoi` (위성별 최소 면적, 최대 10,000 km²).
- 주문서 카드에는 참고한 STAC 영상과 EP 위성 견적을 같이 보여준다.

## 3. Agent (2단계)

### 모듈 위치

도구 호출 경로는 `src/lib/llm/` 에 **새 모듈로 추가**한다. 기존 `provider.ts`·`gemini.ts`(텍스트 전용, `@google/generative-ai` 0.24, `gemini-2.0-flash`)의 시그니처는 바꾸지 않는다.
SDK(기존 `@google/generative-ai` 유지 vs 새 `@google/genai`)와 모델은 2단계 계획에서 선택지로 제시한다.

### 도구 계약

| 도구 | 인자 | 결과 | 실행 위치 |
|---|---|---|---|
| `find_items` | `{ query?, kind?, category?, bbox? }` | `BoardItem[]` (최대 10) | 서버 |
| `get_news` | `{ itemId }` | `NewsArticle[]` (최대 5) | 서버 |
| `search_imagery` | `{ bbox \| itemId, dateFrom?, dateTo?, maxCloud? }` | `ImageryScene[]` (최대 10, 기본 최근 30일·구름 30%) | 서버 |
| `quote_order` | `{ aoi \| bbox, satellite }` | `{ areaKm2, priceUsd, valid, reason? }` | 서버 |
| `focus_map` | `{ itemId } \| { lng, lat, zoom? }` | `{ ok: true }` | 화면 |
| `set_layer` | `{ layerId, on }` 또는 `{ presetId }` | `{ ok: true }` | 화면 |
| `open_order` | `{ aoi, satellite, sceneId? }` | `{ ok: true }` | 화면 |
| `run_analysis` | `{ type: 'burn-area' \| 'change-detection', aoi }` | `{ ok: true }` | 화면 |

- 서버 도구는 서버에서 실행하고 결과를 모델에게 돌려준다.
- 화면 도구는 서버가 `ui_action` 신호로 내려보내고, 모델에게는 클라이언트를 기다리지 않고 즉시 `{ ok: true }` 를 돌려준다.
- `ui_action` 의 payload 는 `BoardContext` reducer 액션과 같은 형태(`{ type, ...payload }`)로 보낸다. 화면은 받은 그대로 dispatch 한다.
- `run_analysis` 는 `lib/simulator-overlays.ts` 를 재사용한다: `burn-area` → `addCitadelOverlay`, `change-detection` → `addNorthpaperOverlay`. 선박 수 분석은 해당 오버레이가 없어 뺀다.
- 서버 도구와 상황판 버튼은 같은 함수를 부른다 (예: 상세 카드 "이 지역 영상 찾기" = `search_imagery`).
- 한 질문당 도구 호출 최대 5회.

### 맥락

매 요청에 현재 지도 범위(bbox), 선택된 항목 id, 켜진 레이어·프리셋, AOI 를 같이 보낸다.

### 스트리밍 신호 (SSE, 한 줄당 JSON 하나)

```ts
type AgentEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool_status'; tool: string; state: 'start' | 'done' | 'error' }
  | { type: 'ui_action'; action: BoardAction }
  | { type: 'card'; card: AgentCard }
  | { type: 'mode'; mode: 'live' | 'scenario' }
  | { type: 'done' }
  | { type: 'error'; message: string };

type AgentCard =
  | { kind: 'imagery'; scenes: ImageryScene[] }
  | { kind: 'quote'; quote: { areaKm2: number; priceUsd: number; satellite: string } }
  | { kind: 'order'; order: { aoi: GeoJSON.Polygon; satellite: string; sceneId?: string; priceUsd: number } }
  | { kind: 'analysis'; analysis: { type: string; summary: string } }
  | { kind: 'news'; articles: NewsArticle[] };
```

### 시연 시나리오 모드

- Gemini 가 429·오류를 내면 재시도하지 않고 시연 시나리오 모드로 바꾼다 (`mode` 신호, 패널에 "시연 모드" 표시).
- 무료 등급 일일 한도는 IP별 분당 제한으로 지킬 수 없다. 그래서 **서버 메모리의 일일 호출 수가 정한 값을 넘으면 미리 시연 시나리오 모드로 바꾼다.** 이게 실제 방어선이다.
- 시나리오 약 5개: 산불 영상 찾기, 조선소 변화 보기, 주문, 분석, 레이어 켜기. 질문 단어로 고르고, 정해진 도구 순서를 **실제로** 실행한다 (영상 검색 결과는 진짜).
- 맞는 시나리오가 없으면: "시연 모드에서는 아래 질문을 해 볼 수 있어요" + 예시 질문 칩.
- 대화 도중 실패하면: 이미 보여준 결과·지도 상태는 그대로 두고, 남은 부분만 시나리오 모드로 이어 간다.
- 무료 등급 입력은 Google 모델 개선에 쓰일 수 있어 고객 기밀은 넣지 않는다.

### 기록

대화 기록은 브라우저에만 두고 요청마다 같이 보낸다 (Supabase 저장 없음).

## 4. 화면 동작

- **지도 표시**: 사건·감시 지점·Insight 를 모양과 색으로 구분 (색은 시안). 진행 중 사건은 물결 애니메이션 — `lib/layer-animations.ts` 의 `LayerAnimationController` 가 레이어 id 를 고정으로 갖고 있으므로, id 를 인자로 받도록 확장한다 (기존 기본값 유지). 축소 시 클러스터. 사건 5분마다 갱신.
- **왼쪽 피드**: 전체·사건·감시 지점·Insight 필터, 최신순. 피드 ↔ 지도 호버 강조 연동. 1440px 이상에서 기본 열림, 접기 가능.
- **상세 카드**(지도 오른쪽 위): 요약, 출처, 연결된 감시 지점·Insight, 관련 뉴스(열 때 조회). 2단계에서 "이 지역 영상 찾기" 버튼 추가 → Agent 패널이 열리며 검색 실행.
- **레이어 버튼**(지도 왼쪽 위): 전 세계 레이어 분류별 묶음 + 지역 데모 프리셋, LIVE/DEMO 배지.
- **AOI 그리기**(2단계): 레이어 버튼 아래 "영역 그리기" 도구. Agent 가 AOI 가 필요하면 이 도구를 쓰라고 안내한다.
- **영상 표시**(2단계): STAC 결과는 영상 범위(footprint) 선 + 결과 카드 썸네일로 보여준다. 지도 위에 COG 영상을 직접 렌더링하지 않는다.
- **Agent**: 하단 가운데 입력창 + 예시 질문 칩 3개. 대화 시작 시 오른쪽 패널 열림, 고정 가능.
- **진입**: 홈(Insight 메인)에 Map 진입점 하나 추가.

## 5. 오류 처리

- 출처별로 따로 실패한다. 하나가 죽어도 나머지는 뜨고, 피드 위에 "일부 데이터를 불러오지 못했습니다" 표시.
- 서버 캐시는 새로 받기에 실패하면 마지막 성공 값을 유지.
- 뉴스 조회 실패·타임아웃 → 상세 카드에 "관련 뉴스를 불러오지 못했습니다", 다른 내용은 그대로.
- 영상 검색 실패 → Agent 가 알리고 카드에 다시 시도. 결과 없음 → 기간·구름량 완화 제안.
- 견적 면적이 범위를 벗어나면 `validateAoi` 사유를 그대로 안내.
- Gemini 실패·한도 → 시연 시나리오 모드.

## 6. 테스트

- **실제 응답 샘플 기반 단위 테스트**: USGS·EONET·GDELT·STAC 실제 응답을 `curl` 로 받아 fixture 로 저장, 변환 함수 검증. 상상으로 만든 응답 금지.
- 레이어 목록·프리셋, `BoardContext` reducer, (2단계) Agent 도구 실행기, 시나리오 선택기 단위 테스트.
- `EarthMap` 에 추가한 prop 은 기본값에서 기존 동작이 그대로인지 확인.
- **실연동 확인**: 1단계 — 서버 띄워 `/map` 에 실제 사건 표시, 항목 눌러 뉴스. 2단계 — Agent 영상 질문 → 실제 STAC 결과가 지도에 그려지는지.
- typecheck·기존 테스트 통과. 합치기 전 데스크톱·모바일 캡처 공유.

## 이번에 하지 않는 것

실제 결제·주문, 운영 EP 카탈로그 연동, 모바일 최적화, `/core`·`/seoul`·`/gyeonggi` 의 레이어 목록 이전,
Supabase 복구, 로그인, NASA FIRMS, Landsat, 선박 수 분석.

## 미결

- **헤더 Map 메뉴**: "Header.tsx 는 튜토리얼 세션만 수정" 규칙이 아직 유효한지 확인 전. 확인 전까지 헤더는 건드리지 않는다.
- **기존 `/map` 링크**: 지금 `/map` 은 `/core` 축소판이다. `/daily`·`/explore`·`/quiz`·`/portal`·결제 페이지 링크, `(auth)/login` 의 `router.push('/map')`, `auth/callback` 의 `next ?? '/map'` 이 이 주소를 쓴다. 상황판이 주소를 가져가므로 각 링크의 행선지(상황판 vs `/core`)를 1단계 계획에서 정한다.
- **상황판 색 시안**: 1단계 초반에 제안.
- **Gemini SDK·모델**: 2단계 계획에서 선택지로 제시.
- **계획 단계에서 정할 세부**: `focus_map` 을 실제 `flyTo` 로 옮기는 지도 effect, `search_imagery({itemId})` 의 bbox 여유 폭, 일일 호출 수 기준값, 견적 통화 단위(`SATELLITE_CONFIG` 에 명시 없음).

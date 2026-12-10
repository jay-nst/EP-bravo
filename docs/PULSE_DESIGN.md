# Design: EP Pulse — Map·Insight·Agent 통합 상황판 청사진

작성 2026-12-10 · 라우트 `/pulse` (이름 **Pulse**) · 브랜치 `feat/map-board` (worktree `earthpaper-map-board`)
개정 2026-12-10 (3판) — 목표를 "내부 지지를 얻는 청사진 시연"으로 재정의. 진짜·가짜 구분 표시 제거, 와우 장면 중심으로 범위 재구성.

## 무엇을 만드나

운영 EarthPaper(ep.naraspace.com)의 세 기능, EP Map·EP Insight·EP Agent 가 하나로 맞물렸을 때의 모습을
"다 있다고 가정한" 청사진으로 보여주는 시연 페이지. **목표는 내부 인원이 이 방향을 지지하게 만드는 것.**
지금 홈(블룸버그풍 Insight 메인)은 그대로 두고, 지도 상황판 **Pulse** 를 또 하나의 메인으로 세운다.

- `/pulse` 를 열면 지구본 위에 전 세계 사건사고, 감시 지점, 우리 Insight 가 펼쳐진 **상황판**이 보인다.
- 가볍게 보는 고객은 레이어를 바꿔 시각화된 데이터를 본다.
- 깊게 들어가는 고객은 Agent 에게 영상 검색, 구매, 분석을 맡긴다.

## 원칙

1. **진짜·가짜 구분을 화면에 드러내지 않는다.** LIVE/DEMO 배지 없음. 실데이터는 쉽게 되는 곳(사건, NASA 레이어)만 쓰고, 나머지는 그럴듯하게 채운다.
2. **전부 있다고 가정한다.** EP 영상 카탈로그, 주문 완료, 분석 결과까지 흐름이 끝까지 간다.
3. **발표 중에 실패하지 않는다.** 와우 장면은 대본으로 보장한다. 자유 질문만 실제 LLM 에 맡긴다(2단계).
4. **넓이와 깊이를 같이.** 상황판 전체가 살아 움직이는 느낌(넓이)과, 한 건이 끝까지 매끄럽게 도는 흐름(깊이)을 1단계에서 함께 보여준다.

## 사용자 결정 (2026-12-10)

| 항목 | 결정 |
|---|---|
| 작업 방식 | 기존 `earthpaper` 저장소 대수술. 블룸버그풍 홈은 유지 |
| 용도 | 내부 공유용 청사진 시연. 진짜·가짜 강조 불필요 |
| 와우 장면 | ① 살아 있는 지구본 ② 사건 → 위성 영상 ③ Agent 한 문장 원스톱 ④ 감시 지점 알림 → 분석 — 네 개 모두 |
| 상황판 요소 | 실제 사건, 감시 지점 20~30곳, Insight 15~20개, 흐르는 피드 + **연속 알림, 상단 지표 띠, 전 세계 위성 레이어(NASA GIBS)**. 위성 궤도 표시는 하지 않음 |
| 뉴스 | 지도에 따로 뿌리지 않고, 항목의 "관련 뉴스"로 붙인다 |
| Insight 출처 | 운영 EP 글(좌표 부여) + 저장소 깊은 Insight 페이지(북한 조선소, `/climate` 메탄·산불 등) |
| 영상 카탈로그 | EP 카탈로그를 꾸며서 사용 (Observer·SpaceEye-T 영상이 있다고 가정). 운영 EP 카탈로그 API·공개 STAC 은 쓰지 않음 |
| Agent 모델 | Gemini 무료 등급 (추가 요금 불가). 와우 장면은 대본 |
| 로그인 | 없음 |
| 화면 배치 | 지도 전면 + 하단 Agent 입력창(B). 왼쪽 피드·오른쪽 Agent 패널 고정 가능 → 둘 다 고정하면 3단 상황실(A) |
| 구현 방식 | 새 `/pulse` + 상황판 전용 부품 신설. 기존 `/core`·`/seoul`·`/gyeonggi` 는 건드리지 않음 (필요한 코드는 복사) |
| 상태 공유 | React Context + useReducer |
| 색 | DESIGN.md 팔레트에 묶지 않는다. 상황판 데이터 색은 후보 3개를 `?palette=` 로 실제 화면에서 바꿔 보고 1단계 마지막에 고른다. 간격·글꼴·radius·움직임은 NDS 토큰 |

## 시연 이야기

### 넓이 — 상황판 전체

- **지구본**: 어두운 지구본(Mapbox `globe` 투영)이 천천히 돈다. 전 세계 사건(실제 USGS·EONET)과 감시 지점, Insight 가 하나씩 떠오른다. 사용자가 지도를 만지면 회전을 멈춘다.
- **상단 지표 띠**: 오늘 감지한 사건 수, 활성 감시 지점, 오늘 촬영한 장면 수, 처리 중인 주문. 사건 수는 실제 값, 나머지는 그럴듯한 값이 천천히 올라간다.
- **왼쪽 피드**: 사건·알림·Insight 가 최신순으로 쌓이며 흐른다.
- **연속 알림**: 여러 감시 지점에서 수십 초 간격으로 알림이 뜬다 (예: "호르무즈 해협: 유조선 대기 증가", "퍼미안 분지: 메탄 누출 의심"). 누르면 그 지점으로 날아간다.
- **전 세계 위성 레이어**: NASA GIBS — 일일 실제 색 영상, 구름, 야간 불빛. 한국 레이어(`/core` 공공 레이어 복사)도 같은 레이어 버튼에 둔다.

### 깊이 — 대표 건 두 개

**A. 남포 조선소 (첫 알림)**
1. 시작 몇 초 뒤 첫 알림: "남포 조선소: 신규 대형 선박 감지 · SpaceEye-T".
2. 누르면 지구본이 남포로 날아가 확대. 지도 위에 **EP 영상 전후 비교 슬라이더**가 깔린다 (북한 조선소 인터랙티브의 실제 EP 영상, 2025-04-25 ↔ 2026-04-30). 관련 Insight "북한 5대 조선소 변화" 카드가 붙는다.
3. 추천 질문 칩 "이 변화 분석하고 최신 영상 주문해줘" → Agent 가 영상 검색(EP 카탈로그 결과 카드) → 견적 → 주문 완료 → 변화 탐지 결과(새 선박 위치 상자)를 지도에 그린다.

**B. 산불 (산타로사 섬)**
1. 산타로사 섬 산불(2026-05-15 ~ 06-04)은 EONET 실시간 사건에 잡히지 않으므로 `watchpoints` 의 정적 항목(category `wildfire`)으로 두고, 알림 대본에도 넣는다. 알림이나 지도 점을 누르면 전후 영상(`public/climate/santa-rosa-*.jpg`)이 지도에 깔린다.
2. Agent 에게 "불탄 면적 분석해줘" → 피해 심각도 지도(`santa-rosa-severity.jpg`) 오버레이 + 면적·심각도 요약 카드.

나머지 감시 지점(신포·마양도·청진·라진 등)은 전후 영상과 Insight 연결까지 보여주고, Agent 원스톱 대본은 A·B 두 건만 만든다.

## 단계

| 단계 | 범위 | 끝났을 때 |
|---|---|---|
| **1. 청사진** | 넓이 전체 + 깊이 A·B + 색 시안 + 홈 진입점 | **내부 발표 가능** |
| **2. 넓히기** | 자유 질문 Gemini(도구 호출), 서울·경기 지역 프리셋, 대표 건 추가 | 아무 질문에도 Agent 가 상황판을 움직임 |

1단계에서도 Agent 입력창은 열려 있다. 대본에 없는 질문에는 "이런 걸 물어볼 수 있어요" + 예시 질문 칩으로 안내한다.

## 1. 구조

저장소 배치(`components/기능`, `lib/`, `types/`, `app/api/`)를 따른다.

### 데이터 — `src/lib/pulse/`

| 부품 | 내용 | 출처 |
|---|---|---|
| `events` | 실시간 자연재해 | USGS 지진 GeoJSON(최근 7일 M4.5+), NASA EONET v3(`status=open`, 최근 30일) |
| `watchpoints` | 감시 지점 20~30곳 | TS 데이터 모듈. 조선소·항만·해상 요충지(호르무즈·수에즈·파나마·대만 해협 등)·메탄 지점. 전후 영상 URL·영상 범위 좌표 포함 가능 |
| `insights` | Insight 15~20개 | TS 데이터 모듈. 운영 EP 글 + 저장소 깊은 Insight 페이지 |
| `alerts` | 연속 알림 대본 | TS 데이터 모듈. 감시 지점 id, 문구, 등장 순서·간격. 첫 알림은 남포 |
| `news` | 항목별 관련 뉴스 | 1단계: 항목에 직접 붙인 실제 기사 링크. GDELT 는 2단계 (2026-12-10 이 PC 에서 차단 응답) |
| `catalog` | EP 영상 카탈로그 | 영역을 받으면 Observer·SpaceEye-T 장면 목록을 그럴듯하게 만들어 돌려주는 함수. 대표 건은 실제 EP 영상 이미지를 쓴다 |
| `metrics` | 상단 지표 | 실제 사건 수 + 천천히 올라가는 값 |

- 실데이터 출처(USGS·EONET)는 "원본 응답 → 공통 타입" 변환 함수를 두고 테스트한다. 실패하면 마지막 성공 값, 그것도 없으면 번들한 스냅샷으로 채운다 — **화면은 비지 않는다**.
- `watchpoints`·`insights`·`alerts` 는 서버·클라이언트 양쪽에서 import 하는 정적 모듈.

### 출처별 변환 규칙

| 출처 | severity | 진행 중(`active`) |
|---|---|---|
| USGS | M6.0+ 또는 `alert` orange/red → high, M5.0–5.9 medium, 그 밖 low | 24시간 이내 |
| EONET | 화산·심한 폭풍 high, 산불·홍수 medium, 그 밖 low | `closed` 값 없음 |

EONET 이벤트가 여러 좌표를 가지면 가장 최근 좌표를 쓴다.

### 레이어 — `src/lib/layers/registry.ts`

- 레이어마다 id, 이름, 분류, 데이터 주소, 지도에 그리는 방법(Mapbox source/layer 생성 함수).
- **전 세계**: NASA GIBS WMTS 래스터 — 실제 색 `VIIRS_NOAA20_CorrectedReflectance_TrueColor`, 구름 `MODIS_Aqua_Cloud_Fraction_Day`, 야간 불빛 `VIIRS_Black_Marble`(2016-01-01). 시간은 `default` (날짜를 박으면 자료마다 최신일이 달라 404). 열점은 벡터 타일이라 제외. 키 불필요.
- **한국**: `/core` 공공 레이어(대기질·기상관측·교통·날씨예보)를 복사. `/core` 의 KMA 지진·산불 레이어는 사건과 겹치므로 뺀다.
- 레이어 추가 함수는 여러 번 불려도 안전해야 한다 (`EarthMap` 은 스타일 전환 후 `onMapReady` 를 다시 부름).

### API — 전부 새로 만든다. 기존 `/api/chat` 은 건드리지 않는다

| 라우트 | 역할 |
|---|---|
| `/api/pulse/events` | USGS·EONET → `BoardItem[]`. 서버 메모리 캐시 5분 |
| `/api/pulse/agent` | Agent SSE. 1단계는 대본 엔진, 2단계에 Gemini 도구 호출 추가. **신호 형식은 두 단계가 같다** |

카탈로그 검색·견적·주문은 Agent 도구 안에서 부르는 함수로 두고, 별도 라우트는 만들지 않는다 (YAGNI).

### 화면 — `src/components/pulse/`

지구본 지도, 상단 지표 띠, 왼쪽 피드, 알림 토스트, 상세 카드, 전후 비교 오버레이, 레이어 버튼, 하단 Agent 입력창, 오른쪽 Agent 패널.

지도는 `components/map/EarthMap.tsx` 를 쓰되 **확장 prop 만 추가**한다 (기본값에서 기존 동작 그대로).
- `disableCatalogSearch?: boolean` — `moveend` 마다 Supabase 카탈로그를 부르지 않고 `catalog-footprints` 도 그리지 않는다.
- `projection?: 'mercator' | 'globe'` — 상황판은 `globe`.
- 상황판에서 넘기는 콜백은 `useCallback` 으로 고정한다 (초기화 effect 가 콜백 참조에 묶여 있음).

### 전후 비교 오버레이

- Mapbox 는 래스터 레이어를 화면의 선을 따라 자를 수 없다. 그래서 **canvas source 하나**를 영상 네 모서리 좌표에 깔고, 슬라이더가 움직일 때마다 캔버스에 전·후 영상을 슬라이더 위치에서 나눠 다시 그린다. 지도 하나로 끝나고 지구본 투영에서도 동작한다.
- 각 영상의 네 모서리 좌표는 감시 지점 데이터에 적는다 (계획 단계에서 영상마다 맞춤).
- 좌표 맞춤이 어긋나 보이는 영상은 지도에 고정된 떠 있는 패널 슬라이더로 대신한다.
- S3 원본 PNG 가 장당 약 8MB 다. 발표 중 멈춤이 없도록 **작게 줄인 사본을 `public/pulse/` 에 두고**, 알림이 뜨는 순간 미리 불러온다. S3 이미지는 CORS `*` 라 캔버스에 그릴 수 있다.

### 상태 — `PulseContext` (Context + useReducer)

선택된 항목, 켜진 레이어, 피드 필터, 패널 열림·고정, 알림 큐, 지구본 회전 여부, 전후 비교 대상, Agent 결과(카탈로그 결과·주문·분석).
피드·지도·알림·Agent 가 같은 상태를 읽고, Agent 의 화면 명령도 같은 reducer 액션으로 들어온다.

## 2. 데이터 모델

```ts
type BoardItem = {
  id: string;
  kind: 'event' | 'watchpoint' | 'insight';
  title: string;
  summary: string;
  lng: number; lat: number;
  occurredAt?: string;
  category: string;               // earthquake, wildfire, volcano, severe-storm, flood, shipyard, port, chokepoint, methane …
  severity?: 'low' | 'medium' | 'high';
  active?: boolean;
  source: { name: string; url?: string };
  thumbnailUrl?: string;
  relatedIds?: string[];          // 사건 ↔ 감시 지점 ↔ Insight 연결
  compare?: {                     // 전후 비교 영상
    before: { url: string; date: string };
    after: { url: string; date: string };
    corners: [[number, number], [number, number], [number, number], [number, number]];
    satellite: string;
  };
  news?: NewsArticle[];           // 실제 기사 링크
  analysis?: {                    // run_analysis 가 읽는 결과
    type: 'change-detection' | 'burn-area';
    boxes?: GeoJSON.FeatureCollection;   // 변화 탐지 상자 (남포)
    overlayUrl?: string;                 // 심각도 이미지 (산타로사)
    summary: string;
    stats: { label: string; value: string }[];   // 예: 불탄 면적 7,428.8 ha, 고강도 2,480.1 ha
  };
};

type BoardAlert = { id: string; itemId: string; message: string; delaySec: number };

type NewsArticle = { title: string; url: string; source: string; publishedAt: string; lang: string };

type ImageryScene = {
  id: string;
  satellite: 'Observer' | 'SpaceEye-T';
  acquiredAt: string;
  cloudCover: number;
  gsdMeters: number;
  footprint: GeoJSON.Polygon;
  thumbnailUrl?: string;
};
```

- 견적은 `lib/geo.ts` 의 `calculatePrice`·`validateAoi` 를 그대로 쓴다. 주문은 저장하지 않고 화면 상태에서 "주문 완료"까지 간다.

## 3. Agent

### 도구 (1단계는 대본이 이 순서로 부르고, 2단계는 Gemini 가 고른다)

| 도구 | 인자 | 결과 | 실행 위치 |
|---|---|---|---|
| `find_items` | `{ query?, kind?, category?, bbox? }` | `BoardItem[]` (최대 10) | 서버 |
| `get_news` | `{ itemId }` | `NewsArticle[]` (최대 5) | 서버 |
| `search_imagery` | `{ bbox \| itemId, dateFrom?, dateTo?, maxCloud? }` | `ImageryScene[]` (최대 10) | 서버 |
| `quote_order` | `{ aoi \| bbox, satellite }` | `{ areaKm2, price, valid, reason? }` | 서버 |
| `place_order` | `{ sceneId \| aoi, satellite }` | `{ orderId, status: 'confirmed', eta }` | 서버 |
| `focus_map` | `{ itemId } \| { lng, lat, zoom? }` | `{ ok: true }` | 화면 |
| `set_layer` | `{ layerId, on }` | `{ ok: true }` | 화면 |
| `show_compare` | `{ itemId }` | `{ ok: true }` | 화면 |
| `run_analysis` | `{ type: 'change-detection' \| 'burn-area', itemId }` | `{ ok: true }` + 요약 카드 | 화면 |

- 화면 도구는 `ui_action` 신호로 내려가고, 모델에게는 즉시 `{ ok: true }`. `ui_action` payload 는 `PulseContext` reducer 액션 그대로.
- `focus_map` 은 reducer 상태 변경을 지도 effect 가 받아 `flyTo` 로 옮긴다.
- 분석 결과: `run_analysis` 는 항목의 `analysis` 필드를 읽는다. `change-detection` 은 `boxes` 를 그리고, `burn-area` 는 `overlayUrl` 을 `compare.corners` 위치에 오버레이한다. 요약 카드는 `summary`·`stats`.

### 스트리밍 신호 (SSE, 한 줄당 JSON 하나)

```ts
type AgentEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool_status'; tool: string; state: 'start' | 'done' | 'error' }
  | { type: 'ui_action'; action: BoardAction }
  | { type: 'card'; card: AgentCard }
  | { type: 'done' }
  | { type: 'error'; message: string };

type AgentCard =
  | { kind: 'imagery'; scenes: ImageryScene[] }
  | { kind: 'quote'; quote: { areaKm2: number; price: number; satellite: string } }
  | { kind: 'order'; order: { orderId: string; satellite: string; price: number; eta: string } }
  | { kind: 'analysis'; analysis: { type: string; summary: string; stats: { label: string; value: string }[] } }
  | { kind: 'news'; articles: NewsArticle[] };
```

### 1단계 — 대본 엔진

- 대본 = 질문 패턴 + 도구 호출 순서 + 문장. 대표 건 A·B 와 예시 질문 몇 개.
- 실제 함수를 부르므로 카탈로그 결과·견적은 대본 안에서도 함수가 만든다. 문장은 사람 손으로 다듬은 글.
- 글자는 스트리밍처럼 흘려 보내고, 도구 사이에 짧은 "작업 중" 표시를 둬 Agent 가 일하는 느낌을 낸다.
- 대본에 없는 질문: 예시 질문 칩으로 안내.

### 2단계 — Gemini

- 도구 호출 경로는 `src/lib/llm/` 에 새 모듈로 추가 (기존 `provider.ts`·`gemini.ts` 시그니처 유지). SDK·모델은 2단계 계획에서 선택지로 제시.
- 질문이 대본과 맞으면 대본이 먼저 처리한다 (발표 안정성).
- 429·오류·서버 메모리의 일일 호출 수 초과 → 대본 모드로 전환. 한 질문당 도구 호출 최대 5회. `/api/pulse/agent` 에 기존 `lib/rate-limit.ts` 의 `RATE_LIMITS.chat` 적용.
- 무료 등급 입력은 Google 모델 개선에 쓰일 수 있어 고객 기밀은 넣지 않는다.

## 4. 화면 동작

- **지도 표시**: 사건·감시 지점·Insight 를 모양과 색으로 구분 (색은 시안). 진행 중 사건은 물결 애니메이션 — 기존 `LayerAnimationController` 는 고치지 않고 `src/lib/pulse/pulse-animation.ts` 를 새로 둔다. 축소 시 클러스터. 사건 5분마다 갱신.
- **지구본 회전**: 처음엔 천천히 회전, 사용자 조작·알림 이동 시 멈춤, 일정 시간 조작이 없으면 다시 회전.
- **알림**: 화면 위쪽 토스트, 한 번에 하나, 대본 간격대로. 누르면 이동 + 상세 카드 + (있으면) 전후 비교. 지나간 알림은 피드에 남는다.
- **왼쪽 피드**: 전체·사건·감시 지점·Insight·알림 필터, 최신순. 피드 ↔ 지도 호버 강조. 1440px 이상에서 기본 열림.
- **상세 카드**: 요약, 출처, 연결 항목, 관련 뉴스, "이 지역 영상 찾기"(→ Agent 패널 열고 `search_imagery`).
- **레이어 버튼**(지도 왼쪽 위): 전 세계·한국 묶음.
- **Agent**: 하단 가운데 입력창 + 예시 질문 칩 3개(대표 건 A·B 포함). 대화 시작 시 오른쪽 패널, 고정 가능.
- **진입**: 홈(Insight 메인)에 Map 진입점 하나.

## 5. 오류 처리

- 실데이터 출처는 각각 실패하고, 실패하면 마지막 성공 값 → 번들 스냅샷 순으로 채운다. 화면에 오류를 드러내지 않는다 (내부 시연).
- GIBS 타일 실패 → 해당 레이어만 안 그려진다 (기본 지도는 그대로).
- 2단계 Gemini 실패 → 대본 모드.

## 6. 테스트

- 실데이터 변환 함수: USGS·EONET 실제 응답을 `curl` 로 받아 fixture 로 저장, 검증. 같은 fixture 가 번들 스냅샷 역할도 한다.
- 카탈로그 생성 함수, 견적, 대본 엔진(질문 → 신호 순서), `PulseContext` reducer, 레이어 목록 단위 테스트.
- `EarthMap` 확장 prop 은 기본값에서 기존 동작 그대로인지 확인.
- **실연동 확인**: 서버를 띄워 `/pulse` 에서 이야기 전체(지구본 → 첫 알림 → 남포 전후 비교 → Agent 원스톱, 산불 B)를 처음부터 끝까지 돌려 본다.
- typecheck·기존 테스트 통과. 합치기 전 데스크톱·모바일 캡처 공유.

## 이번에 하지 않는 것

실제 결제·주문, 운영 EP 카탈로그 연동, 공개 STAC, 위성 궤도 표시, 모바일 최적화, 기존 페이지의 레이어 목록 이전, Supabase 복구, 로그인.

## 미결

- (해결) **이름**: Pulse, 주소 `/pulse`.
- (해결) **헤더**: 1단계에서 Header.tsx 에 Pulse 메뉴 추가 (사용자 지시, 튜토리얼 세션 전용 규칙보다 우선).
- (해결) **기존 `/map`**: 없앤다. `/map` 을 가리키던 링크(`/daily`·`/explore`·`/quiz`·`/portal`·결제 페이지), `(auth)/login` 의 `router.push('/map')`, `auth/callback` 의 `next ?? '/map'` 은 `/pulse` 로 바꾼다. 결제 흐름이 `/map` 에 기대던 부분은 계획 단계에서 확인.
- **상황판 색**: 1단계 마지막 확인에서 후보 3개 중 선택.
- **계획 단계 세부**: GIBS 레이어 이름·날짜 규칙, 전후 영상 모서리 좌표, 남포 변화 탐지 상자 좌표, 알림 문구·간격, 견적 통화 단위, 일일 호출 수 기준값.
- **구현 계획**: `docs/superpowers/plans/2026-12-10-pulse-phase1.md`

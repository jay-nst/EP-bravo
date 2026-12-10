# Design: EP Map 상황판 — Map·Insight·Agent 통합 메인

작성 2026-12-10 · 라우트 `/map` · 브랜치 `feat/map-board` (worktree `earthpaper-map-board`)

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
| 영상 카탈로그 | 공개 STAC (Sentinel-2·Landsat). 운영 EP 카탈로그 API 는 기획 단계에서 불필요 — 어댑터 자리만 남김 |
| 사건 범위 | 자연재해(실시간) + 감시 지점(우리 Insight 장소) + 관련 뉴스 |
| 뉴스 | 지도에 따로 뿌리지 않고, 사건·감시 지점의 "관련 뉴스"로 붙인다 |
| Insight 출처 | 운영 EP 글(좌표 부여) + 저장소 깊은 Insight 페이지(북한 조선소, `/climate` 메탄 등) |
| Agent 모델 | Gemini 무료 등급 (추가 요금 불가). 한도 초과 시 시연 시나리오 모드 |
| 로그인 | 없음. IP별 호출 횟수 제한만 |
| 화면 배치 | 지도 전면 + 하단 Agent 입력창(B). 왼쪽 피드·오른쪽 Agent 패널은 고정 가능 → 둘 다 고정하면 3단 상황실(A) |
| 구현 방식 | 새 `/map` + 공통 부품 추출. 기존 `/core`·`/seoul`·`/gyeonggi` 는 건드리지 않음 |
| 상태 공유 | React Context + useReducer (새 라이브러리 없음) |
| 색 | **DESIGN.md 팔레트에 묶지 않는다.** 지금 팔레트는 부족하다는 판단. 상황판용 색(사건 분류, 심각도, 감시 지점, 레이어)은 구현 중 시안으로 따로 제안해 승인받는다. 간격·글꼴·radius·움직임은 NDS 토큰을 따른다 |

## 1. 구조

저장소 배치(`components/기능`, `lib/`, `types/`, `app/api/`)를 따른다.

### 데이터 부품 — `src/lib/board/`

| 부품 | 역할 | 출처 |
|---|---|---|
| `events` | 실시간 자연재해 | USGS 지진 GeoJSON, NASA EONET v3(화산·폭풍·홍수 등), NASA FIRMS 산불 |
| `watchpoints` | 감시 지점 | 직접 정리한 데이터 파일 (북한 조선소, 메탄 지점, 주요 항만 등) |
| `insights` | Insight 글 | 운영 EP 글 + 저장소 깊은 Insight 페이지, 좌표를 단 데이터 파일 |
| `news` | 항목별 관련 뉴스 | GDELT. 상세 카드를 열 때만 조회 |
| `imagery` | 영상 검색 | `ImageryCatalog` 인터페이스 + STAC 어댑터. 운영 EP 어댑터는 나중에 같은 인터페이스로 추가 |

각 출처는 "원본 응답 → 공통 타입" 변환 함수를 따로 두고, 변환 함수 단위로 테스트한다.

### 레이어 목록 — `src/lib/layers/registry.ts`

- 레이어마다 id, 이름, 분류, 데이터 주소, LIVE/DEMO 여부, 지도에 그리는 방법(Mapbox layer spec 생성 함수)을 적는다.
- 처음엔 `/core` 공공 레이어 7개와 서울·경기 레이어를 옮겨 적는다. 기존 API 라우트(`/api/layers/*`)를 그대로 부른다.
- 기존 페이지는 이 목록으로 옮기지 않는다 (이번 범위 밖).

### API — 전부 새로 만든다. 기존 `/api/chat` 은 건드리지 않는다

| 라우트 | 역할 |
|---|---|
| `/api/board/events` | 재해 출처 셋을 모아 `BoardItem[]` 로. 서버 메모리 캐시 수 분, 실패 시 직전 값 유지 |
| `/api/board/news?itemId=` | 항목 하나의 관련 뉴스 |
| `/api/imagery/search` | 영역(bbox/AOI)·기간·최대 구름량으로 영상 검색 |
| `/api/agent` | 도구 호출 Agent, SSE 스트리밍 (Gemini) |

### 화면 — `src/components/board/`

지도, 왼쪽 피드, 하단 Agent 입력창, 오른쪽 Agent 패널, 상세 카드, 레이어 버튼.
지도는 기존 `components/map/EarthMap.tsx` 를 쓴다.

### 상태 — `BoardContext` (Context + useReducer)

선택된 항목, 켜진 레이어, 영상 검색 결과·강조된 영상, AOI, 피드 필터, 패널 열림·고정, 진행 중인 주문서·분석.
피드·지도·Agent 가 같은 상태를 읽고, Agent 의 화면 명령도 같은 액션으로 들어온다.

## 2. 데이터 모델

```ts
type BoardItem = {
  id: string;
  kind: 'event' | 'watchpoint' | 'insight';
  title: string;
  summary: string;
  lng: number; lat: number;
  occurredAt?: string;            // 사건 발생 시각, 글 게시일 (ISO)
  category: string;               // earthquake, wildfire, volcano, shipyard, methane …
  severity?: 'low' | 'medium' | 'high';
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
- 구매·분석은 DB 에 저장하지 않는다. 화면 상태의 임시 주문서로 처리하고, 가격은 `lib/geo.ts`·`constants/satellite.ts` 계산을 그대로 쓴다.

## 3. Agent

### 도구

| 도구 | 하는 일 | 실행 위치 |
|---|---|---|
| `find_items` | 상황판에서 사건·감시 지점·Insight 찾기 | 서버 |
| `get_news` | 항목의 관련 뉴스 | 서버 |
| `search_imagery` | 영역·기간·구름량으로 영상 검색 (STAC 실데이터) | 서버 |
| `quote_order` | 영상·AOI 가격 견적 | 서버 |
| `focus_map` | 지도 이동·항목 선택 | 화면 |
| `set_layer` | 레이어 켜기·끄기 | 화면 |
| `open_order` | 주문서 카드 (시연, 결제 없음) | 화면 |
| `run_analysis` | 변화 탐지·산불 피해·선박 수 등 분석 시연. `lib/simulator-overlays.ts` 재사용 | 화면 |

- 서버 도구는 서버에서 실행하고 결과를 모델에게 돌려준다. 화면 도구는 서버가 화면 명령으로 내려보내고 `BoardContext` 가 처리한다.
- 서버 도구와 상황판 버튼은 같은 함수를 부른다 (예: 상세 카드 "이 지역 영상 찾기" = `search_imagery`).
- 한 질문당 도구 호출은 최대 5회.

### 맥락

매 요청에 현재 지도 범위, 선택된 항목, 켜진 레이어를 같이 보낸다. "여기 영상 있어?" 같은 질문을 알아듣게 한다.

### 스트리밍 신호

`text` · `tool_status` · `ui_action` · `card` · `done` · `error`.
카드 종류: 영상 결과, 견적, 주문서, 분석 결과, 관련 뉴스.

### 한도 초과·오류 — 시연 시나리오 모드

- Gemini 가 429·오류를 내면 재시도하지 않고 바로 시연 시나리오 모드로 바꾼다. 패널에 "시연 모드" 표시.
- 대표 흐름 약 5개(산불 영상 찾기, 조선소 변화 보기, 주문, 분석, 레이어 켜기). 질문 단어로 시나리오를 고르고, 정해진 도구 순서를 **실제로** 실행한다 — 영상 검색 결과는 진짜다.
- 모델 이름은 계획 단계에서 현재 무료 등급 모델을 확인해 정한다. 무료 등급 입력은 Google 모델 개선에 쓰일 수 있어 고객 기밀은 넣지 않는다.

### 기록·남용 방지

대화 기록은 브라우저에만 두고 요청마다 같이 보낸다 (Supabase 저장 없음). IP별 분당 호출 제한(서버 메모리).

## 4. 화면 동작

- **지도 표시**: 사건·감시 지점·Insight 를 모양과 색으로 구분 (색은 별도 시안). 진행 중 사건은 기존 물결 애니메이션(`lib/layer-animations.ts`). 축소 시 클러스터. 사건 5분마다 갱신.
- **왼쪽 피드**: 전체·사건·감시 지점·Insight 필터, 최신순. 피드 ↔ 지도 호버 강조 연동. 1440px 이상에서 기본 열림, 접기 가능.
- **상세 카드**(지도 오른쪽 위): 요약, 출처, 연결된 감시 지점·Insight, 관련 뉴스(열 때 조회), "이 지역 영상 찾기" → Agent 패널이 열리며 검색 실행, 대화로 이어감.
- **레이어 버튼**(지도 왼쪽 위): 분류별 묶음, LIVE/DEMO 배지.
- **Agent**: 하단 가운데 입력창 + 예시 질문 칩 3개. 대화 시작 시 오른쪽 패널 열림, 고정 가능.
- **진입**: 홈(Insight 메인)에 Map 진입점 하나 추가.

## 5. 오류 처리

- 출처별로 따로 실패한다. 하나가 죽어도 나머지는 뜨고, 피드 위에 "일부 데이터를 불러오지 못했습니다" 표시.
- 서버 캐시는 새로 받기에 실패하면 마지막 성공 값을 유지.
- FIRMS 무료 키가 없으면 산불은 기존 `/api/layers/wildfire` 대체 경로 사용.
- 영상 검색 실패 → Agent 가 알리고 카드에 다시 시도. 결과 없음 → 기간·구름량 완화 제안.
- Gemini 실패 → 시연 시나리오 모드.

## 6. 테스트

- **실제 응답 샘플 기반 단위 테스트**: USGS·EONET·FIRMS·GDELT·STAC 실제 응답을 `curl` 로 받아 fixture 로 저장, 변환 함수 검증. 상상으로 만든 응답 금지.
- 레이어 목록, `BoardContext` reducer, Agent 도구 실행기, 시나리오 선택기 단위 테스트.
- **실연동 확인**: 서버 띄워 `/map` 사건 표시, Agent 영상 질문 → 실제 STAC 결과가 지도에 그려지는지.
- typecheck·기존 테스트 통과. 합치기 전 데스크톱·모바일 캡처 공유.

## 이번에 하지 않는 것

실제 결제·주문, 운영 EP 카탈로그 연동, 모바일 최적화, `/core`·`/seoul`·`/gyeonggi` 의 레이어 목록 이전,
Supabase 복구, 로그인.

## 미결

- **헤더 Map 메뉴**: "Header.tsx 는 튜토리얼 세션만 수정" 규칙이 아직 유효한지 확인 전. 확인 전까지 헤더는 건드리지 않는다.
- **기존 `/map`**: `/core` 축소판이며 `/daily`·`/explore`·`/quiz`·`/portal`·결제 페이지가 링크한다. 새 상황판이 이 주소를 쓰므로 기존 링크의 행선지(상황판 유지 vs `/core`)를 계획 단계에서 정한다.
- **상황판 색 시안**: 구현 초반에 제안.

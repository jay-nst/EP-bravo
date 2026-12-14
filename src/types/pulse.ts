import type { SatelliteType } from '@/types/database';

export type LngLat = [number, number];
/** Mapbox image/canvas source 순서: 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래 */
export type Corners = [LngLat, LngLat, LngLat, LngLat];
export type BBox = [number, number, number, number]; // west, south, east, north

export type BoardItemKind = 'event' | 'watchpoint' | 'insight';
/** 주제 묶음. 항목 category 에서 정해진다 (labels.ts) */
export type ItemGroup = 'disaster' | 'security' | 'economy' | 'climate';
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

export type FeedFilter = 'all' | BoardItemKind | 'alert' | ItemGroup;

/** globe = 회전하는 3D 지구본, flat = 가벼운 2D 평면 지도 */
export type PulseView = 'globe' | 'flat';

export interface PulseState {
  view: PulseView;
  selectedId: string | null;
  hoveredId: string | null;
  feedFilter: FeedFilter;
  feedOpen: boolean;
  /** 한 건을 여는 순간 피드를 접는다 — 닫으면 이 값으로 되돌린다 */
  feedRestore: boolean;
  /** 한 건을 보는 동안 조용히 쌓인 알림 수 (피드 버튼에 표시) */
  quietAlerts: number;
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
  /** 지도 숫자(묶음)를 눌러 연 목록 */
  clusterList: { lng: number; lat: number; ids: string[] } | null;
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
  | { type: 'askAgent'; text: string }
  | { type: 'setView'; view: PulseView }
  | { type: 'showClusterList'; lng: number; lat: number; ids: string[] }
  | { type: 'closeClusterList' };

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

// src/lib/pulse/watchpoints.ts
import type { BoardItem, CompareImagery } from '@/types/pulse';

const NK_ASPECT = 1067 / 1600; // nampo-*.webp 높이/폭 (Task 5 출력)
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
    lng: 125.391, lat: 38.717, occurredAt: '2026-04-30T02:00:00Z',
    thumbnailUrl: '/pulse/nampo-after.webp',
    // 배치는 Esri 위성 영상과 해안선·부두를 맞춰 잡았다 (2026-12-15)
    compare: nkCompare('nampo', '2025.04.25', '2026.04.30', { center: [125.4128, 38.7265], widthKm: 4.7, aspect: NK_ASPECT }),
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
    news: [
      { title: 'Satellite images suggest North Korea is upgrading ports for new, larger destroyers', url: 'https://rfa.org/english/korea/2026/06/16/north-korea-shipyard-chongjin-nampo/', source: 'Radio Free Asia', publishedAt: '2026-06-16', lang: 'en' },
      { title: 'Satellite images show NK building third destroyer at Nampo Shipyard', url: 'https://www.koreatimes.co.kr/amp/foreignaffairs/northkorea/20260402/satellite-images-show-nk-building-third-destroyer-at-nampo-shipyard', source: 'The Korea Times', publishedAt: '2026-04-02', lang: 'en' },
    ],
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
    lng: 128.19, lat: 40.00, occurredAt: '2026-04-02T02:00:00Z', thumbnailUrl: '/pulse/mayang-after.webp',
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
    lng: 130.29, lat: 42.25, occurredAt: '2026-04-05T02:00:00Z', thumbnailUrl: '/pulse/rajin-after.webp',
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
    news: [
      { title: 'Up to 25 oil tankers sailing to Saudi port of Yanbu as number of ships in the region struck increases', url: 'https://www.arabnews.pk/node/2636051', source: 'Arab News', publishedAt: '2026-03-12', lang: 'en' },
      { title: 'Over 350 ships stranded as Hormuz crisis sparks global supply, inflation fears', url: 'https://www.khaleejtimes.com/business/over-350-ships-stranded-as-hormuz-crisis-sparks-global-supply-inflation-fears', source: 'Khaleej Times', publishedAt: '2026-03-10', lang: 'en' },
    ],
  }),
  wp({ id: 'wp-fujairah', title: '푸자이라 항', category: 'port', severity: 'medium',
    summary: '호르무즈를 피한 원유 선적이 몰리는 항구입니다.', lng: 56.36, lat: 25.17, relatedIds: ['in-hormuz'] }),
  wp({ id: 'wp-yanbu', title: '얀부 항', category: 'port', severity: 'medium',
    summary: '홍해 쪽 원유 수출 우회로의 거점입니다.', lng: 38.06, lat: 24.09, relatedIds: ['in-hormuz'] }),
  wp({ id: 'wp-bab-el-mandeb', title: '바브엘만데브 해협', category: 'chokepoint', severity: 'high',
    summary: '홍해 입구 통항 선박과 우회 항로를 지켜봅니다.', lng: 43.33, lat: 12.58 }),
  wp({ id: 'wp-suez', title: '수에즈 운하', category: 'chokepoint', severity: 'medium',
    summary: '운하 남단 대기 선박 수로 통항량 변화를 봅니다.', lng: 32.55, lat: 29.93 }),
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
    summary: '5월 15일 섬 남동부에서 시작된 산불이 강풍을 타고 번져 6월 4일에 진화됐습니다. 섬 동부 일대가 탔습니다.',
    lng: -120.10, lat: 33.96, occurredAt: '2026-06-09T00:00:00Z',
    thumbnailUrl: '/climate/santa-rosa-after.jpg',
    compare: {
      before: { url: '/climate/santa-rosa-before.jpg', date: '2026.04.20' },
      after: { url: '/climate/santa-rosa-after.jpg', date: '2026.06.09' },
      credit: 'EP Agent 분석',
      // 배치는 Esri 위성 영상과 섬 해안선을 맞춰 잡았다 (2026-12-15)
      placement: { center: [-120.1065, 33.9492], widthKm: 26, aspect: 468 / 614 },
    },
    analysis: {
      type: 'burn-area',
      overlayUrl: '/climate/santa-rosa-severity.jpg',
      summary: '화재 전후 영상의 근적외선·단파적외선 반사 차이(dNBR)로 연소 강도를 계산했습니다. 섬 면적의 약 3분의 1이 탔습니다.',
      stats: [
        { label: '총 피해 면적', value: '7,428.8 ha' },
        { label: '고강도 피해', value: '2,480.1 ha' },
        { label: '진화까지', value: '20일' },
      ],
    },
    relatedIds: ['in-santa-rosa'],
    news: [
      { title: 'Santa Rosa Island Closed to Visitors until at Least June 30', url: 'https://www.nps.gov/chis/learn/news/2026-06-04-santa-rosa-fire.htm', source: 'National Park Service', publishedAt: '2026-06-04', lang: 'en' },
      { title: "Fire's Footprint on Santa Rosa Island", url: 'https://science.nasa.gov/earth/earth-observatory/fires-footprint-on-santa-rosa-island/', source: 'NASA Earth Observatory', publishedAt: '2026-06-02', lang: 'en' },
      { title: "Calif.'s Largest Wildfire of 2026 Burns 30% of Santa Rosa Island", url: 'https://www.govtech.com/em/safety/calif-s-largest-wildfire-of-2026-burns-30-of-santa-rosa-island', source: 'GovTech (SFGate)', publishedAt: '2026-05-20', lang: 'en' },
    ],
  }),
];

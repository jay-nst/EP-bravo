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
    category: 'shipyard', lng: 125.391, lat: 38.717, occurredAt: '2026-05-08T00:00:00Z',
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

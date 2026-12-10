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

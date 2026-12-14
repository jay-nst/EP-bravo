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

  it('평면 지도: 처음부터 멈춤, 전환하면 회전 멈추고 다시 돌리지 않음', () => {
    expect(s0.view).toBe('globe');
    expect(initialPulseState(true, 'flat').spinning).toBe(false);
    let s = pulseReducer(s0, { type: 'setView', view: 'flat' });
    expect(s.view).toBe('flat');
    expect(s.spinning).toBe(false);
    s = pulseReducer(s, { type: 'setSpinning', spinning: true });
    expect(s.spinning).toBe(false);
    s = pulseReducer(s, { type: 'setView', view: 'globe' });
    s = pulseReducer(s, { type: 'setSpinning', spinning: true });
    expect(s.spinning).toBe(true);
  });

  it('한 건에 집중: 열면 피드 접고 알림 멈춤, 닫으면 되돌림', () => {
    let s = pulseReducer(s0, { type: 'fireAlert', alertId: 'a0' });
    s = pulseReducer(s, { type: 'select', id: 'x' });
    expect(s.feedOpen).toBe(false);
    expect(s.toastAlertId).toBeNull();
    s = pulseReducer(s, { type: 'fireAlert', alertId: 'a1' });
    expect(s.toastAlertId).toBeNull();
    expect(s.firedAlertIds[0]).toBe('a1');
    expect(s.quietAlerts).toBe(1);
    s = pulseReducer(s, { type: 'select', id: 'y' });
    expect(s.feedOpen).toBe(false);
    s = pulseReducer(s, { type: 'select', id: null });
    expect(s.feedOpen).toBe(true);
    expect(s.quietAlerts).toBe(0);
  });

  it('집중 중 피드를 직접 열면 쌓인 알림 수를 지운다', () => {
    let s = pulseReducer(s0, { type: 'select', id: 'x' });
    s = pulseReducer(s, { type: 'fireAlert', alertId: 'a1' });
    s = pulseReducer(s, { type: 'toggleFeed' });
    expect(s.feedOpen).toBe(true);
    expect(s.quietAlerts).toBe(0);
  });

  it('묶음 목록: 열면 회전 멈춤, 항목으로 이동·탭 변경·닫기 때 닫힘', () => {
    const open = pulseReducer(s0, { type: 'showClusterList', lng: 1, lat: 2, ids: ['a', 'b'] });
    expect(open.clusterList).toEqual({ lng: 1, lat: 2, ids: ['a', 'b'] });
    expect(open.spinning).toBe(false);
    expect(pulseReducer(open, { type: 'focus', lng: 1, lat: 2, itemId: 'a' }).clusterList).toBeNull();
    expect(pulseReducer(open, { type: 'setFeedFilter', filter: 'security' }).clusterList).toBeNull();
    expect(pulseReducer(open, { type: 'closeClusterList' }).clusterList).toBeNull();
  });
});

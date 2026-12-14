// src/lib/pulse/state.ts
import type { PulseAction, PulseState, PulseView } from '@/types/pulse';

export function initialPulseState(wide: boolean, view: PulseView = 'globe'): PulseState {
  return {
    view,
    selectedId: null,
    hoveredId: null,
    feedFilter: 'all',
    feedOpen: wide,
    feedRestore: wide,
    quietAlerts: 0,
    agentOpen: false,
    agentPinned: false,
    activeLayers: [],
    spinning: view === 'globe',
    focus: null,
    compareId: null,
    analysis: null,
    firedAlertIds: [],
    toastAlertId: null,
    scenes: [],
    highlightedSceneId: null,
    agentDraft: null,
    clusterList: null,
  };
}

export function pulseReducer(s: PulseState, a: PulseAction): PulseState {
  switch (a.type) {
    case 'select': {
      const changed = a.id !== s.selectedId;
      // 한 건에 집중: 열 때 피드를 접고 알림을 멈추고, 닫을 때 되돌린다
      const entering = !!a.id && !s.selectedId;
      const leaving = !a.id && !!s.selectedId;
      return {
        ...s,
        ...(entering ? { feedRestore: s.feedOpen, feedOpen: false, toastAlertId: null } : {}),
        ...(leaving ? { feedOpen: s.feedRestore, quietAlerts: 0 } : {}),
        selectedId: a.id,
        spinning: a.id ? false : s.spinning,
        compareId: changed ? null : s.compareId,
        analysis: changed ? null : s.analysis,
      };
    }
    case 'hover':
      return { ...s, hoveredId: a.id };
    case 'setFeedFilter':
      // 묶음 구성이 바뀌므로 열린 목록은 닫는다
      return { ...s, feedFilter: a.filter, clusterList: null };
    case 'toggleFeed':
      return { ...s, feedOpen: !s.feedOpen, quietAlerts: 0 };
    case 'setAgentOpen':
      return { ...s, agentOpen: a.open };
    case 'toggleAgentPin':
      return { ...s, agentPinned: !s.agentPinned };
    case 'setLayer': {
      const rest = s.activeLayers.filter((id) => id !== a.layerId);
      return { ...s, activeLayers: a.on ? [...rest, a.layerId] : rest };
    }
    case 'setSpinning':
      // 평면 지도는 돌리지 않는다
      return { ...s, spinning: a.spinning && s.view === 'globe' };
    case 'focus': {
      const next: PulseState = {
        ...s,
        spinning: false,
        clusterList: null,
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
    case 'fireAlert': {
      const firedAlertIds = [a.alertId, ...s.firedAlertIds.filter((id) => id !== a.alertId)];
      // 한 건을 보는 중에는 띄우지 않고 피드에만 쌓는다
      return s.selectedId
        ? { ...s, firedAlertIds, quietAlerts: s.quietAlerts + 1 }
        : { ...s, firedAlertIds, toastAlertId: a.alertId };
    }
    case 'dismissToast':
      return { ...s, toastAlertId: null };
    case 'setScenes':
      return { ...s, scenes: a.scenes, highlightedSceneId: null };
    case 'highlightScene':
      return { ...s, highlightedSceneId: a.id };
    case 'askAgent':
      return { ...s, agentOpen: true, agentDraft: { text: a.text, seq: (s.agentDraft?.seq ?? 0) + 1 } };
    case 'setView':
      return { ...s, view: a.view, spinning: a.view === 'flat' ? false : s.spinning, clusterList: null };
    case 'showClusterList':
      return { ...s, spinning: false, clusterList: { lng: a.lng, lat: a.lat, ids: a.ids } };
    case 'closeClusterList':
      return { ...s, clusterList: null };
  }
}

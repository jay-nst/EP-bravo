// src/lib/pulse/state.ts
import type { PulseAction, PulseState, PulseView } from '@/types/pulse';

export function initialPulseState(wide: boolean, view: PulseView = 'globe'): PulseState {
  return {
    view,
    selectedId: null,
    hoveredId: null,
    feedFilter: 'all',
    feedOpen: wide,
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
      // 평면 지도는 돌리지 않는다
      return { ...s, spinning: a.spinning && s.view === 'globe' };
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
    case 'setView':
      return { ...s, view: a.view, spinning: a.view === 'flat' ? false : s.spinning };
  }
}

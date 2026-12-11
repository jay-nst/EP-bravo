// src/components/pulse/PulseBoard.tsx
'use client';

import { useCallback, useEffect, useRef } from 'react';
import { PulseProvider, usePulse } from './PulseContext';
import PulseMap from './PulseMap';
import MetricsStrip from './MetricsStrip';
import FeedPanel from './FeedPanel';
import AlertToast, { useAlertScheduler } from './AlertToast';
import DetailCard from './DetailCard';
import LayerButton from './LayerButton';
import ViewToggle from './ViewToggle';
import AgentDock from './AgentDock';
import AgentPanel from './AgentPanel';
import { useAgent } from './useAgent';
import type { AgentRequest } from '@/types/pulse';

function Board() {
  const { state, dispatch, items } = usePulse();
  useAlertScheduler();
  const contextRef = useRef<AgentRequest['context']>({ selectedId: null });
  useEffect(() => {
    const sel = state.selectedId ? items.find((i) => i.id === state.selectedId) : undefined;
    contextRef.current = {
      selectedId: state.selectedId,
      selected: sel ? { lng: sel.lng, lat: sel.lat, title: sel.title } : undefined,
    };
  });
  const getContext = useCallback(() => contextRef.current, []);
  const agent = useAgent(dispatch, getContext);

  const ask = useCallback((q: string) => {
    dispatch({ type: 'setAgentOpen', open: true });
    agent.send(q);
  }, [agent, dispatch]);

  // 상세 카드 버튼 등에서 보낸 질문
  const lastDraft = useRef(0);
  useEffect(() => {
    const d = state.agentDraft;
    if (!d || d.seq === lastDraft.current || agent.busy) return;
    lastDraft.current = d.seq;
    agent.send(d.text);
  }, [state.agentDraft, agent]);

  const agentVisible = state.agentOpen || state.agentPinned;

  return (
    <div data-pulse-view={state.view} className="relative h-[calc(100dvh-var(--header-height))] w-full overflow-hidden bg-bg-tertiary">
      <PulseMap />
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-12 p-16">
        <div className="flex items-start justify-between gap-12">
          <div className="flex min-w-0 items-start gap-12">
            <LayerButton />
            <ViewToggle />
            <MetricsStrip />
          </div>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-80 z-30 -translate-x-1/2"><AlertToast /></div>
        <div className="flex min-h-0 flex-1 gap-12">
          <div className="min-h-0">{<FeedPanel />}</div>
          <div className="flex-1" />
          <div className="flex min-h-0 gap-12">
            <div className="min-h-0"><DetailCard /></div>
            {agentVisible && <div className="min-h-0"><AgentPanel messages={agent.messages} busy={agent.busy} onSend={ask} /></div>}
          </div>
        </div>
        {!agentVisible && (
          <div className="flex justify-center"><AgentDock onSend={ask} busy={agent.busy} /></div>
        )}
      </div>
    </div>
  );
}

export default function PulseBoard() {
  return (
    <PulseProvider>
      <Board />
    </PulseProvider>
  );
}

// src/components/pulse/AgentPanel.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { Spinner } from '@naraspace-technology/nds/components';
import type { AgentMessage } from './useAgent';
import AgentCards from './AgentCards';
import { usePulse, useItem } from './PulseContext';
import { ItemHeader, ItemLinks } from './DetailCard';

export default function AgentPanel({ messages, busy, onSend }: { messages: AgentMessage[]; busy: boolean; onSend: (q: string) => void }) {
  const { state, dispatch } = usePulse();
  const item = useItem(state.selectedId);
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <aside className="pointer-events-auto flex h-full w-380 flex-col rounded-md bg-bg-secondary/92 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      <div className="flex items-center justify-between border-b border-border-tertiary px-16 py-12">
        <h2 className="text-body-md-medium text-text-primary">EP Agent</h2>
        <div className="flex gap-4">
          <button type="button" onClick={() => dispatch({ type: 'toggleAgentPin' })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
            {state.agentPinned ? '고정 해제' : '고정'}
          </button>
          {!state.agentPinned && (
            <button type="button" onClick={() => dispatch({ type: 'setAgentOpen', open: false })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
              닫기
            </button>
          )}
        </div>
      </div>
      {item && (
        <div className="border-b border-border-tertiary px-16 py-12">
          <ItemHeader item={item} compact />
          {((item.relatedIds?.length ?? 0) > 0 || (item.news?.length ?? 0) > 0) && (
            <details className="mt-8">
              <summary className="cursor-pointer text-body-xs-regular text-text-tertiary">연결된 항목 · 관련 뉴스</summary>
              <div className="mt-8 max-h-200 overflow-y-auto"><ItemLinks item={item} /></div>
            </details>
          )}
        </div>
      )}
      <div ref={list} aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain px-16 py-12">
        {messages.map((m) => (
          <div key={m.id} className={`mb-16 ${m.role === 'user' ? 'text-right' : ''}`}>
            {m.role === 'user' ? (
              <p className="inline-block rounded-sm bg-bg-primary px-12 py-8 text-body-sm-regular text-text-primary">{m.text}</p>
            ) : (
              <>
                {m.text && <p className="whitespace-pre-wrap text-body-sm-regular text-text-primary">{m.text.trim()}</p>}
                {m.status && (
                  <p className="mt-6 flex items-center gap-6 text-body-xs-regular text-text-tertiary"><Spinner size="sm" aria-label={m.status} />{m.status}</p>
                )}
                <AgentCards cards={m.cards} onAsk={onSend} busy={busy} />
              </>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onSend(text); setText(''); } }} className="flex gap-8 border-t border-border-tertiary p-12">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="이어서 물어보세요" aria-label="Agent에게 질문" autoFocus
          className="min-w-0 flex-1 rounded-sm bg-bg-primary px-12 py-8 text-body-sm-regular text-text-primary outline-none placeholder:text-text-tertiary" />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-sm bg-bg-interactive-primary px-12 py-8 text-body-sm-medium text-text-inverse disabled:opacity-40">보내기</button>
      </form>
    </aside>
  );
}

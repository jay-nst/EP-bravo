// src/components/pulse/useAgent.ts
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentCard, AgentEvent, AgentRequest, PulseAction } from '@/types/pulse';
import { parseSseBuffer } from '@/lib/pulse/agent/sse';

export interface AgentMessage {
  id: number;
  role: 'user' | 'agent';
  text: string;
  cards: AgentCard[];
  status: string | null; // 도구 실행 중 표시
}

export function useAgent(dispatch: (a: PulseAction) => void, getContext: () => AgentRequest['context']) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const patchLast = useCallback((fn: (m: AgentMessage) => AgentMessage) => {
    setMessages((prev) => prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev);
  }, []);

  const handle = useCallback((e: AgentEvent) => {
    switch (e.type) {
      case 'text': patchLast((m) => ({ ...m, text: m.text + e.delta })); break;
      case 'tool_status': patchLast((m) => ({ ...m, status: e.state === 'start' ? e.label : null })); break;
      case 'card': patchLast((m) => ({ ...m, cards: [...m.cards, e.card] })); break;
      case 'ui_action': dispatch(e.action); break;
      case 'error': patchLast((m) => ({ ...m, text: `${m.text}\n\n요청을 처리하지 못했습니다.`, status: null })); break;
      case 'done': patchLast((m) => ({ ...m, status: null })); break;
    }
  }, [dispatch, patchLast]);

  const send = useCallback(async (text: string) => {
    const message = text.trim();
    if (!message || busyRef.current) return;
    busyRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setMessages((prev) => [
      ...prev,
      { id: ++seq.current, role: 'user', text: message, cards: [], status: null },
      { id: ++seq.current, role: 'agent', text: '', cards: [], status: '생각 중' },
    ]);
    try {
      const res = await fetch('/api/pulse/agent', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message, context: getContext() }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        if (res.status === 429) {
          patchLast((m) => ({ ...m, text: `${m.text}

요청이 많습니다. 잠시 후 다시 시도해 주세요.`, status: null }));
        } else {
          handle({ type: 'error', message: String(res.status) });
        }
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, rest } = parseSseBuffer(buffer);
        buffer = rest;
        events.forEach(handle);
      }
      buffer += decoder.decode();
      parseSseBuffer(`${buffer}

`).events.forEach(handle);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) handle({ type: 'error', message: 'network' });
    } finally {
      busyRef.current = false;
      setBusy(false);
      patchLast((m) => ({ ...m, status: null }));
    }
  }, [getContext, handle, patchLast]);

  return { messages, busy, send };
}

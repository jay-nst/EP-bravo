// src/components/pulse/PulseContext.tsx
'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import type { BoardItem, PulseAction, PulseState, PulseView } from '@/types/pulse';
import { initialPulseState, pulseReducer } from '@/lib/pulse/state';
import { STATIC_ITEMS } from '@/lib/pulse/items';
import { paletteFromParam, type Palette } from '@/lib/pulse/palette';

interface PulseCtx {
  state: PulseState;
  dispatch: Dispatch<PulseAction>;
  items: BoardItem[];
  events: BoardItem[];
  palette: Palette;
  startedAt: number;
}

const Ctx = createContext<PulseCtx | null>(null);
const EVENTS_REFRESH_MS = 5 * 60_000;
const VIEW_KEY = 'pulse-view';

/** ?view=2d|3d 가 있으면 그것, 없으면 이 브라우저에서 마지막으로 고른 보기 */
function initialView(param: string | null): PulseView {
  if (param === '2d') return 'flat';
  if (param === '3d') return 'globe';
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'flat' ? 'flat' : 'globe';
  } catch {
    return 'globe';
  }
}

export function PulseProvider({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1440;
  const [state, dispatch] = useReducer(pulseReducer, wide, (w) => initialPulseState(w, initialView(params.get('view'))));
  const [events, setEvents] = useState<BoardItem[]>([]);
  const [startedAt] = useState(() => Date.now());
  const palette = paletteFromParam(params.get('palette'));

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, state.view);
    } catch {
      // 비공개 창 등 저장이 막힌 환경 — 이번 방문에만 적용
    }
  }, [state.view]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/pulse/events');
        if (!res.ok) return;
        const data = (await res.json()) as { items: BoardItem[] };
        if (alive) setEvents(data.items);
      } catch {
        // 화면은 비우지 않는다 — 다음 주기에 다시 시도
      }
    };
    load();
    const timer = setInterval(load, EVENTS_REFRESH_MS);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const items = useMemo(() => [...events, ...STATIC_ITEMS], [events]);
  const value = useMemo(() => ({ state, dispatch, items, events, palette, startedAt }), [state, items, events, palette, startedAt]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePulse(): PulseCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePulse must be used inside PulseProvider');
  return v;
}

export function useItem(id: string | null): BoardItem | undefined {
  const { items } = usePulse();
  return useMemo(() => (id ? items.find((i) => i.id === id) : undefined), [items, id]);
}

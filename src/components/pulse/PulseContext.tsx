// src/components/pulse/PulseContext.tsx
'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import type { BoardItem, PulseAction, PulseState } from '@/types/pulse';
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

export function PulseProvider({ children }: { children: ReactNode }) {
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1440;
  const [state, dispatch] = useReducer(pulseReducer, wide, initialPulseState);
  const [events, setEvents] = useState<BoardItem[]>([]);
  const [startedAt] = useState(() => Date.now());
  const params = useSearchParams();
  const palette = paletteFromParam(params.get('palette'));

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

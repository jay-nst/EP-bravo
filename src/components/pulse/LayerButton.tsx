// src/components/pulse/LayerButton.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { usePulse } from './PulseContext';
import { PULSE_LAYERS, type PulseLayerDef } from '@/lib/pulse/layers';
import { findItem } from '@/lib/pulse/items';

const GROUPS = [
  { id: 'global', label: '전 세계' },
  { id: 'korea', label: '한국' },
  { id: 'info', label: '정보 화면' },
] as const;

/** 한 곳에만 있는 데이터는 켤 때 그곳으로 날아간다 */
const FOCUS_ZOOM = 10.6;

export default function LayerButton() {
  const { state, dispatch } = usePulse();
  const [open, setOpen] = useState(false);
  const toggle = (l: PulseLayerDef, on: boolean) => {
    dispatch({ type: 'setLayer', layerId: l.id, on });
    const item = on && l.focusItemId ? findItem(l.focusItemId) : undefined;
    if (item) dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: FOCUS_ZOOM, itemId: item.id });
  };
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);
  return (
    <div ref={wrapRef} className="pointer-events-auto relative z-20">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="rounded-md bg-bg-secondary/88 px-12 py-10 text-body-sm-medium text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        레이어{state.activeLayers.length > 0 ? ` ${state.activeLayers.length}` : ''}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-8 w-240 rounded-md bg-bg-secondary/95 p-8 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
          {GROUPS.map((g) => (
            <div key={g.id} className="mb-4">
              <p className="px-8 py-6 text-body-xs-regular font-medium text-text-tertiary">{g.label}</p>
              {PULSE_LAYERS.filter((l) => l.group === g.id).map((l) => {
                const on = state.activeLayers.includes(l.id);
                return (
                  <label key={l.id} className="flex cursor-pointer items-center gap-8 rounded-sm px-8 py-6 hover:bg-bg-primary">
                    <input type="checkbox" checked={on} onChange={() => toggle(l, !on)} className="accent-[var(--accent)]" />
                    <span className="text-body-sm-regular text-text-primary">{l.label}</span>
                    {on && l.hideInTerrain && state.activeLayers.includes('terrain') && (
                      <span className="ml-auto text-body-xs-regular text-text-tertiary">3D에서는 숨김</span>
                    )}
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// src/components/pulse/AlertToast.tsx
'use client';

import { useEffect } from 'react';
import { usePulse, useItem } from './PulseContext';
import { ALERTS, findAlert } from '@/lib/pulse/alerts';
import { findItem } from '@/lib/pulse/items';

const TOAST_MS = 9_000;

/** 알림이 뜨는 순간 전후 영상을 미리 받아 둔다 (발표 중 멈춤 방지, 설계) */
function preload(itemId: string) {
  const c = findItem(itemId)?.compare;
  if (!c) return;
  for (const url of [c.before.url, c.after.url]) {
    const img = new Image();
    img.src = url;
  }
}

export function useAlertScheduler() {
  const { dispatch } = usePulse();
  useEffect(() => {
    const timers = ALERTS.map((a) => setTimeout(() => {
      preload(a.itemId);
      dispatch({ type: 'fireAlert', alertId: a.id });
    }, a.delaySec * 1000));
    return () => timers.forEach(clearTimeout);
  }, [dispatch]);
}

export default function AlertToast() {
  const { state, dispatch, palette } = usePulse();
  const alert = state.toastAlertId ? findAlert(state.toastAlertId) : undefined;
  const item = useItem(alert?.itemId ?? null);

  useEffect(() => {
    if (!state.toastAlertId) return;
    const t = setTimeout(() => dispatch({ type: 'dismissToast' }), TOAST_MS);
    return () => clearTimeout(t);
  }, [state.toastAlertId, dispatch]);

  if (!alert || !item) return null;

  const open = () => {
    dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: item.compare?.placement ? 12.5 : 7, itemId: item.id });
    if (item.compare) dispatch({ type: 'showCompare', itemId: item.id });
    dispatch({ type: 'dismissToast' });
  };

  return (
    <div role="status" className="pointer-events-auto flex w-[min(440px,calc(100vw-32px))] items-center gap-12 rounded-md bg-bg-secondary/95 px-16 py-12 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary animate-in fade-in slide-in-from-top-2">
      <span className="size-10 shrink-0 animate-pulse rounded-full" style={{ background: palette.alert }} />
      <p className="min-w-0 flex-1 text-body-sm-medium text-text-primary">{alert.message}</p>
      <button type="button" onClick={open} className="shrink-0 rounded-sm bg-bg-primary px-12 py-6 text-body-sm-medium text-text-interactive-primary">
        보기
      </button>
    </div>
  );
}

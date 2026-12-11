// src/components/pulse/FeedPanel.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BoardItem, FeedFilter } from '@/types/pulse';
import { usePulse } from './PulseContext';
import { sortByRecent } from '@/lib/pulse/items';
import { findAlert } from '@/lib/pulse/alerts';
import { categoryLabel, KIND_LABEL } from '@/lib/pulse/labels';
import { itemColor } from '@/lib/pulse/palette';

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'alert', label: '알림' },
  { id: 'event', label: '사건' },
  { id: 'watchpoint', label: '감시 지점' },
  { id: 'insight', label: 'Insight' },
];

function timeAgo(iso: string | undefined, now: number): string {
  if (!iso) return '';
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (min < 60) return `${Math.max(min, 1)}분 전`;
  if (min < 1440) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 1440)}일 전`;
}

export default function FeedPanel() {
  const { state, dispatch, items, palette } = usePulse();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const rows = useMemo(() => {
    const alerts = state.firedAlertIds
      .map((id) => findAlert(id))
      .filter((a): a is NonNullable<typeof a> => !!a)
      .map((a) => ({ key: a.id, item: items.find((i) => i.id === a.itemId), alert: a.message }));
    const filtered = state.feedFilter === 'all' || state.feedFilter === 'alert'
      ? items
      : items.filter((i) => i.kind === state.feedFilter);
    const list = state.feedFilter === 'alert' ? [] : sortByRecent(filtered).slice(0, 80).map((i) => ({ key: i.id, item: i, alert: null as string | null }));
    return state.feedFilter === 'all' || state.feedFilter === 'alert' ? [...alerts, ...list] : list;
  }, [items, state.feedFilter, state.firedAlertIds]);

  const open = (item: BoardItem | undefined) => {
    if (!item) return;
    dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: item.compare?.placement ? 12 : 6, itemId: item.id });
    if (item.compare) dispatch({ type: 'showCompare', itemId: item.id });
  };

  if (!state.feedOpen) {
    return (
      <button type="button" onClick={() => dispatch({ type: 'toggleFeed' })}
        className="pointer-events-auto rounded-md bg-bg-secondary/88 px-12 py-10 text-body-sm-medium text-text-primary backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
        피드 열기
        {state.quietAlerts > 0 && <span className="ml-6 text-text-interactive-primary tabular-nums">새 알림 {state.quietAlerts}</span>}
      </button>
    );
  }

  return (
    <aside className="pointer-events-auto flex h-full w-320 flex-col rounded-md bg-bg-secondary/88 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary shadow-6">
      <div className="flex items-center justify-between px-16 pt-12">
        <h2 className="text-body-md-medium text-text-primary">실시간 피드</h2>
        <button type="button" onClick={() => dispatch({ type: 'toggleFeed' })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
          접기
        </button>
      </div>
      <div className="flex gap-4 overflow-x-auto px-12 py-8">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={state.feedFilter === f.id} onClick={() => dispatch({ type: 'setFeedFilter', filter: f.id })}
            className={`shrink-0 rounded-sm px-10 py-6 text-body-xs-regular font-medium ${state.feedFilter === f.id ? 'bg-bg-primary text-text-interactive-primary' : 'text-text-tertiary'}`}>
            {f.label}
          </button>
        ))}
      </div>
      <ul className="flex-1 overflow-y-auto overscroll-contain px-8 pb-8">
        {rows.map(({ key, item, alert }) => item && (
          <li key={key}>
            <button type="button" onClick={() => open(item)}
              onMouseEnter={() => dispatch({ type: 'hover', id: item.id })}
              onMouseLeave={() => dispatch({ type: 'hover', id: null })}
              className={`flex w-full gap-10 rounded-sm px-8 py-8 text-left transition-colors hover:bg-bg-primary ${state.hoveredId === item.id || state.selectedId === item.id ? 'bg-bg-primary' : ''}`}>
              <span className="mt-6 size-8 shrink-0 rounded-full" style={{ background: alert ? palette.alert : itemColor(palette, item.kind, item.severity) }} />
              <span className="min-w-0">
                <span className="block text-body-xs-regular text-text-tertiary">
                  {alert ? '알림' : KIND_LABEL[item.kind]} · {categoryLabel(item.category)}{item.occurredAt && !alert ? ` · ${timeAgo(item.occurredAt, now)}` : ''}
                </span>
                <span className="block truncate text-body-sm-medium text-text-primary">{alert ?? item.title}</span>
                {alert && <span className="block truncate text-body-xs-regular text-text-tertiary">{item.title}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

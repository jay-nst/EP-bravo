// src/components/pulse/MetricsStrip.tsx
'use client';

import { useEffect, useState } from 'react';
import { usePulse } from './PulseContext';
import { computeMetrics } from '@/lib/pulse/metrics';
import { WATCHPOINTS } from '@/lib/pulse/watchpoints';
import { fmtNum } from '@/lib/format';

export default function MetricsStrip() {
  const { events, startedAt } = usePulse();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(t);
  }, []);
  const m = computeMetrics({ events, watchpointCount: WATCHPOINTS.length, now, startedAt });
  const utc = new Date(now).toISOString().slice(11, 19);
  const tiles = [
    { label: '오늘 감지한 사건', value: m.eventsToday },
    { label: '활성 감시 지점', value: m.activeWatchpoints },
    { label: '오늘 촬영 장면', value: m.scenesToday },
    { label: '처리 중 주문', value: m.ordersInProgress },
  ];
  return (
    <div className="pointer-events-auto flex items-stretch gap-1 overflow-x-auto rounded-md bg-bg-secondary/88 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      <div className="flex items-center gap-8 px-16 py-10">
        <span className="size-8 animate-pulse rounded-full bg-[var(--accent)]" />
        <span className="text-body-sm-medium text-text-primary">PULSE</span>
        <span className="text-body-xs-regular text-text-tertiary tabular-nums">UTC {utc}</span>
      </div>
      {tiles.map((t) => (
        <div key={t.label} className="flex flex-col justify-center border-l border-border-tertiary px-16 py-8">
          <span className="text-body-xs-regular text-text-tertiary whitespace-nowrap">{t.label}</span>
          <span className="text-body-md-medium text-text-primary tabular-nums">{fmtNum(t.value)}</span>
        </div>
      ))}
    </div>
  );
}

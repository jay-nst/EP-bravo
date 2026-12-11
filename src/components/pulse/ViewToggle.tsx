'use client';

import { usePulse } from './PulseContext';
import type { PulseView } from '@/types/pulse';

const OPTIONS: { view: PulseView; label: string; title: string }[] = [
  { view: 'globe', label: '3D', title: '지구본' },
  { view: 'flat', label: '2D', title: '평면 지도 (가벼운 보기)' },
];

export default function ViewToggle() {
  const { state, dispatch } = usePulse();
  return (
    <div role="group" aria-label="지도 보기"
      className="pointer-events-auto flex gap-2 rounded-md bg-bg-secondary/88 p-4 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      {OPTIONS.map((o) => {
        const on = state.view === o.view;
        return (
          <button key={o.view} type="button" title={o.title} aria-pressed={on}
            onClick={() => { if (!on) dispatch({ type: 'setView', view: o.view }); }}
            className={`rounded-sm px-10 py-6 text-body-sm-medium ${on ? 'bg-bg-primary text-text-primary' : 'text-text-tertiary hover:text-text-primary'}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

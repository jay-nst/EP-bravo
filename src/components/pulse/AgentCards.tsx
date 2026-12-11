// src/components/pulse/AgentCards.tsx
'use client';

import { useState } from 'react';
import type { AgentCard, ImageryScene } from '@/types/pulse';
import { usePulse } from './PulseContext';
import { fmtNum } from '@/lib/format';

const CARD = 'rounded-sm bg-bg-primary p-12';
const SCENES_SHOWN = 3;

function ImageryCard({ scenes }: { scenes: ImageryScene[] }) {
  const { state, dispatch } = usePulse();
  const [all, setAll] = useState(false);
  const shown = all ? scenes : scenes.slice(0, SCENES_SHOWN);
  return (
    <div className={CARD}>
      <p className="mb-8 text-body-xs-regular font-medium text-text-tertiary">EP 카탈로그 · {scenes.length}장</p>
      <ul className="flex flex-col gap-6">
        {shown.map((s) => (
          <li key={s.id}
            onMouseEnter={() => dispatch({ type: 'highlightScene', id: s.id })}
            onMouseLeave={() => dispatch({ type: 'highlightScene', id: null })}
            className={`flex items-center gap-10 rounded-sm p-6 ${state.highlightedSceneId === s.id ? 'bg-bg-secondary' : ''}`}>
            {s.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.thumbnailUrl} alt="" className="size-40 shrink-0 rounded-xs object-cover" />
            )}
            <span className="min-w-0 text-body-xs-regular text-text-tertiary tabular-nums">
              <span className="block text-body-sm-medium text-text-primary">{s.satelliteName} · {s.gsdMeters}m</span>
              {s.acquiredAt.slice(0, 10)} · 구름 {s.cloudCover}%
            </span>
          </li>
        ))}
      </ul>
      {scenes.length > SCENES_SHOWN && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-6 rounded-sm px-6 py-4 text-body-xs-regular text-text-tertiary hover:text-text-primary">
          {all ? '접기' : `${scenes.length - SCENES_SHOWN}장 더 보기`}
        </button>
      )}
    </div>
  );
}

export default function AgentCards({ cards, onAsk, busy }: { cards: AgentCard[]; onAsk: (q: string) => void; busy: boolean }) {
  // 주문까지 끝났으면 견적은 주문 카드와 같은 내용이라 뺀다
  const ordered = cards.some((c) => c.kind === 'order');
  return (
    <div className="mt-8 flex flex-col gap-8">
      {cards.map((c, i) => {
        switch (c.kind) {
          case 'imagery':
            return <ImageryCard key={i} scenes={c.scenes} />;
          case 'quote':
            if (ordered) return null;
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">견적</p>
                <p className="text-body-sm-regular text-text-primary tabular-nums">{c.quote.satelliteName} · {fmtNum(c.quote.areaKm2)} km²</p>
                <p className="text-heading-lg text-text-primary tabular-nums">${fmtNum(c.quote.price, 2)}</p>
                {!c.quote.valid && <p className="mt-4 text-body-xs-regular text-text-tertiary">{c.quote.reason}</p>}
              </div>
            );
          case 'order':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-interactive-primary">주문 완료</p>
                <p className="text-body-sm-medium text-text-primary tabular-nums">{c.order.orderId}</p>
                <p className="text-body-xs-regular text-text-tertiary tabular-nums">
                  {c.order.satelliteName} · {fmtNum(c.order.areaKm2)} km² · ${fmtNum(c.order.price, 2)} · 납기 {c.order.eta.replaceAll('-', '.')}
                </p>
              </div>
            );
          case 'analysis':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">{c.title}</p>
                <div className="mb-8 grid grid-cols-3 gap-8">
                  {c.stats.map((s) => (
                    <div key={s.label}>
                      <p className="text-body-md-medium text-text-primary tabular-nums">{s.value}</p>
                      <p className="text-body-xs-regular text-text-tertiary">{s.label}</p>
                    </div>
                  ))}
                </div>
                <p className="text-body-xs-regular text-text-tertiary">{c.summary}</p>
              </div>
            );
          case 'news':
            return (
              <div key={i} className={CARD}>
                <p className="mb-6 text-body-xs-regular font-medium text-text-tertiary">관련 뉴스</p>
                {c.articles.map((n) => (
                  <a key={n.url} href={n.url} target="_blank" rel="noreferrer" className="block py-4 text-body-sm-regular text-text-primary hover:underline">
                    {n.title} <span className="text-body-xs-regular text-text-tertiary">· {n.source}</span>
                  </a>
                ))}
              </div>
            );
          case 'suggestions':
            return (
              <div key={i} className="flex flex-col gap-6">
                {c.questions.map((q) => (
                  <button key={q} type="button" disabled={busy} onClick={() => onAsk(q)} className="rounded-sm bg-bg-primary px-12 py-8 text-left text-body-sm-regular text-text-interactive-primary disabled:opacity-40">
                    {q}
                  </button>
                ))}
              </div>
            );
        }
      })}
    </div>
  );
}

// src/components/pulse/DetailCard.tsx
'use client';

import Link from 'next/link';
import { usePulse, useItem } from './PulseContext';
import { categoryLabel, KIND_LABEL } from '@/lib/pulse/labels';
import { findItem } from '@/lib/pulse/items';
import type { BoardItem } from '@/types/pulse';

/** 항목 머리 — 상세 카드와 Agent 패널 맨 위(한 건 집중)가 같이 쓴다 */
export function ItemHeader({ item, compact = false }: { item: BoardItem; compact?: boolean }) {
  const { dispatch } = usePulse();
  const date = item.occurredAt ? item.occurredAt.slice(0, 10).replaceAll('-', '.') : null;
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <span className="text-body-xs-regular text-text-tertiary">{KIND_LABEL[item.kind]} · {categoryLabel(item.category)}{date ? ` · ${date}` : ''}</span>
        <button type="button" onClick={() => dispatch({ type: 'select', id: null })} className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">닫기</button>
      </div>
      <h3 className={`mb-8 text-text-primary ${compact ? 'text-body-md-medium' : 'text-heading-lg'}`}>{item.title}</h3>
      <p className={`mb-12 text-body-sm-regular text-text-secondary ${compact ? 'line-clamp-2' : ''}`}>{item.summary}</p>

      <div className={`flex flex-wrap gap-8 ${compact ? '' : 'mb-12'}`}>
        {item.compare && (
          <button type="button" onClick={() => dispatch({ type: 'showCompare', itemId: item.id })}
            className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">전후 비교</button>
        )}
        <button type="button" onClick={() => dispatch({ type: 'askAgent', text: '이 지역 최근 영상 찾아줘' })}
          className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">이 지역 영상 찾기</button>
        {item.analysis && (
          <button type="button" onClick={() => dispatch({ type: 'askAgent', text: item.analysis!.type === 'burn-area' ? '불탄 면적 분석해줘' : '이 변화 분석하고 최신 영상 주문해줘' })}
            className="rounded-sm bg-bg-primary px-12 py-8 text-body-sm-medium text-text-interactive-primary">Agent 분석</button>
        )}
      </div>
    </>
  );
}

/** 연결된 항목·관련 뉴스 */
export function ItemLinks({ item }: { item: BoardItem }) {
  const { dispatch } = usePulse();
  const related = (item.relatedIds ?? []).map(findItem).filter((i): i is NonNullable<typeof i> => !!i);
  return (
    <>
      {related.length > 0 && (
        <div className="mb-12">
          <h4 className="mb-6 text-body-xs-regular font-medium text-text-tertiary">연결된 항목</h4>
          <ul className="flex flex-col gap-4">
            {related.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => dispatch({ type: 'focus', lng: r.lng, lat: r.lat, zoom: 8, itemId: r.id })}
                  className="w-full truncate rounded-sm px-8 py-6 text-left text-body-sm-regular text-text-primary hover:bg-bg-primary">
                  {KIND_LABEL[r.kind]} · {r.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.news && item.news.length > 0 && (
        <div className="mb-12">
          <h4 className="mb-6 text-body-xs-regular font-medium text-text-tertiary">관련 뉴스</h4>
          <ul className="flex flex-col gap-6">
            {item.news.map((n) => (
              <li key={n.url}>
                <a href={n.url} target="_blank" rel="noreferrer" className="block rounded-sm px-8 py-6 hover:bg-bg-primary">
                  <span className="block text-body-sm-regular text-text-primary">{n.title}</span>
                  <span className="block text-body-xs-regular text-text-tertiary">{n.source} · {n.publishedAt.replaceAll('-', '.')}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export default function DetailCard() {
  const { state } = usePulse();
  const item = useItem(state.selectedId);
  // Agent 패널이 열려 있으면 그 맨 위에 합쳐서 보여 준다 (오른쪽 패널은 하나만)
  if (!item || state.agentOpen || state.agentPinned) return null;

  return (
    <section className="pointer-events-auto flex max-h-full w-340 flex-col overflow-hidden rounded-md bg-bg-secondary/92 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnailUrl} alt="" className="h-140 w-full object-cover" />
      )}
      <div className="flex-1 overflow-y-auto p-16">
        <ItemHeader item={item} />

        <ItemLinks item={item} />

        <div className="flex flex-wrap gap-12 text-body-xs-regular">
          {item.href && <Link href={item.href} className="text-text-interactive-primary">자세히 보기</Link>}
          {item.source.url && <a href={item.source.url} target="_blank" rel="noreferrer" className="text-text-tertiary">출처 · {item.source.name}</a>}
        </div>
      </div>
    </section>
  );
}

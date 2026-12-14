// src/components/pulse/ClusterList.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import type mapboxgl from 'mapbox-gl';
import type { BoardItem } from '@/types/pulse';
import { usePulse } from './PulseContext';
import { sortByRank } from '@/lib/pulse/items';
import { categoryLabel, KIND_LABEL } from '@/lib/pulse/labels';
import { groupColor } from '@/lib/pulse/palette';

const MAX_ROWS = 20;
const WIDTH = 280;
const MAX_HEIGHT = 340;
const GAP = 20;

/** 지도 숫자(묶음)를 누르면 그 옆에 뜨는 목록. 지도를 움직이면 묶음을 따라간다 */
export default function ClusterList({ map }: { map: mapboxgl.Map }) {
  const { state, dispatch, items, palette } = usePulse();
  const list = state.clusterList;
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!list) return;
    const update = () => setPt(map.project([list.lng, list.lat]));
    update();
    map.on('move', update);
    return () => { map.off('move', update); };
  }, [map, list]);

  useEffect(() => {
    if (!list) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dispatch({ type: 'closeClusterList' }); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [list, dispatch]);

  const rows = useMemo(() => {
    if (!list) return [];
    const ids = new Set(list.ids);
    return sortByRank(items.filter((i) => ids.has(i.id)));
  }, [list, items]);

  if (!list || !pt || rows.length === 0) return null;

  // 오른쪽이 모자라면 왼쪽에, 위아래는 화면 안으로
  const box = map.getContainer();
  const left = pt.x + GAP + WIDTH > box.clientWidth ? pt.x - GAP - WIDTH : pt.x + GAP;
  const top = Math.max(8, Math.min(pt.y - 24, box.clientHeight - MAX_HEIGHT - 8));

  // 피드에서 누를 때와 같게: 전후 영상이 있으면 바짝 확대해 깐다
  const open = (item: BoardItem) => {
    dispatch({ type: 'focus', lng: item.lng, lat: item.lat, zoom: item.compare?.placement ? 12 : 6, itemId: item.id });
    if (item.compare) dispatch({ type: 'showCompare', itemId: item.id });
  };

  return (
    <div role="dialog" aria-label={`이 지역 ${rows.length}건`} style={{ left, top, width: WIDTH, maxHeight: MAX_HEIGHT }}
      className="absolute z-10 flex flex-col rounded-md bg-bg-secondary/95 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      <div className="flex items-center justify-between px-12 pt-10">
        <h2 className="text-body-sm-medium text-text-primary">이 지역 <span className="tabular-nums">{rows.length}</span>건</h2>
        <button type="button" onClick={() => dispatch({ type: 'closeClusterList' })}
          className="rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
          닫기
        </button>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
        {rows.slice(0, MAX_ROWS).map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => open(item)}
              className="flex w-full gap-10 rounded-sm px-8 py-6 text-left transition-colors hover:bg-bg-primary">
              <span className="mt-6 size-8 shrink-0 rounded-full" style={{ background: groupColor(palette, item.category) }} />
              <span className="min-w-0">
                <span className="block text-body-xs-regular text-text-tertiary">{KIND_LABEL[item.kind]} · {categoryLabel(item.category)}</span>
                <span className={`block truncate text-body-sm-medium ${item.kind === 'event' ? 'text-text-secondary' : 'text-text-primary'}`}>{item.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {rows.length > MAX_ROWS && (
        <p className="px-16 pb-10 text-body-xs-regular text-text-tertiary">외 <span className="tabular-nums">{rows.length - MAX_ROWS}</span>건은 확대해서 보세요</p>
      )}
    </div>
  );
}

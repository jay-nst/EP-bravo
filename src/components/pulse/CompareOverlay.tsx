// src/components/pulse/CompareOverlay.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import type mapboxgl from 'mapbox-gl';
import { usePulse, useItem } from './PulseContext';
import { cornersFromPlacement } from '@/lib/pulse/geo';
import { LYR } from '@/lib/pulse/map-layers';

const SRC = 'pulse-compare';
const LAYER = 'pulse-compare-layer';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export default function CompareOverlay({ map, styleSeq }: { map: mapboxgl.Map; styleSeq: number }) {
  const { state, dispatch } = usePulse();
  const item = useItem(state.compareId);
  const [ratio, setRatio] = useState(0.5);
  const ratioRef = useRef(0.5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgs = useRef<{ before: HTMLImageElement; after: HTMLImageElement } | null>(null);
  const compare = item?.compare;
  const placement = compare?.placement;

  // 지도 위 canvas source
  useEffect(() => {
    if (!compare || !placement) return;
    let cancelled = false;
    const canvas = document.createElement('canvas');
    canvasRef.current = canvas;
    Promise.all([loadImage(compare.before.url), loadImage(compare.after.url)]).then(([before, after]) => {
      if (cancelled) return;
      imgs.current = { before, after };
      canvas.width = after.naturalWidth;
      canvas.height = after.naturalHeight;
      draw(canvas, before, after, ratioRef.current);
      if (!map.getSource(SRC)) {
        map.addSource(SRC, { type: 'canvas', canvas, coordinates: cornersFromPlacement(placement), animate: false });
      }
      if (!map.getLayer(LAYER)) {
        // 산불 심각도 오버레이가 사진 위에 오도록 분석 레이어 아래에 둔다
        const beforeId = map.getLayer(LYR.analysisImage) ? LYR.analysisImage : map.getLayer(LYR.analysisFill) ? LYR.analysisFill : undefined;
        map.addLayer({ id: LAYER, type: 'raster', source: SRC, paint: { 'raster-fade-duration': 300 } }, beforeId);
      }
      refreshCanvas(map);
    }).catch(() => { /* 이미지가 없으면 오버레이 없이 진행 */ });
    return () => {
      cancelled = true;
      if (!map.getStyle()) return; // map.remove() 이후에는 정리할 것이 없다
      if (map.getLayer(LAYER)) map.removeLayer(LAYER);
      if (map.getSource(SRC)) map.removeSource(SRC);
      imgs.current = null;
    };
  }, [map, compare, placement, styleSeq]);

  useEffect(() => {
    ratioRef.current = ratio;
    if (canvasRef.current && imgs.current) {
      draw(canvasRef.current, imgs.current.before, imgs.current.after, ratio);
      refreshCanvas(map);
    }
  }, [map, ratio]);

  if (!compare) return null;

  const close = () => dispatch({ type: 'showCompare', itemId: null });

  return (
    <div className="absolute bottom-112 left-1/2 z-20 w-[min(560px,calc(100%-32px))] -translate-x-1/2 rounded-md bg-bg-secondary/90 p-12 shadow-6 backdrop-blur-md inset-ring-1 inset-ring-border-tertiary">
      {!placement && (
        <div className="relative mb-12 aspect-[3/2] w-full overflow-hidden rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={compare.after.url} alt={`${item?.title} 이후`} className="absolute inset-0 h-full w-full object-contain" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={compare.before.url} alt={`${item?.title} 이전`} className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 ${100 - ratio * 100}% 0 0)` }} />
        </div>
      )}
      <div className="flex items-center gap-12">
        <span className="shrink-0 text-body-xs-regular font-medium text-text-tertiary tabular-nums">{compare.before.date}</span>
        <input
          type="range" min={0} max={1} step={0.01} value={ratio}
          onChange={(e) => setRatio(Number(e.target.value))}
          aria-label="전후 비교 슬라이더"
          className="w-full accent-[var(--accent)]"
        />
        <span className="shrink-0 text-body-xs-regular font-medium text-text-tertiary tabular-nums">{compare.after.date}</span>
        <button type="button" onClick={close} className="shrink-0 rounded-sm px-8 py-4 text-body-xs-regular text-text-tertiary hover:bg-bg-primary">
          닫기
        </button>
      </div>
      <p className="mt-6 text-body-xs-regular text-text-tertiary">{compare.credit}</p>
    </div>
  );
}

/** animate:false 캔버스는 한 프레임만 play 해서 텍스처를 다시 올린다 */
function refreshCanvas(map: mapboxgl.Map) {
  const s = map.getSource(SRC) as mapboxgl.CanvasSource | undefined;
  s?.play();
  requestAnimationFrame(() => {
    if (map.getStyle()) (map.getSource(SRC) as mapboxgl.CanvasSource | undefined)?.pause();
  });
}

/** 왼쪽은 이전, 오른쪽은 이후 */
function draw(canvas: HTMLCanvasElement, before: HTMLImageElement, after: HTMLImageElement, ratio: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const split = Math.round(w * ratio);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(after, 0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, split, h);
  ctx.clip();
  ctx.drawImage(before, 0, 0, w, h);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(split - 2, 0, 4, h);
}

// src/lib/pulse/pulse-animation.ts
// 진행 중 사건 물결. 기존 LayerAnimationController 와 별개 (설계: 기존 코드 무수정)
import type mapboxgl from 'mapbox-gl';
import { LYR } from './map-layers';

export function startRingPulse(map: mapboxgl.Map): () => void {
  let raf = 0;
  let last = 0;
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return () => {};
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now - last < 40) return;
    last = now;
    if (!map.getLayer(LYR.ring)) return;
    const phase = (now / 1800) % 1;
    map.setPaintProperty(LYR.ring, 'circle-radius', 7 + phase * 16);
    map.setPaintProperty(LYR.ring, 'circle-stroke-opacity', 0.7 * (1 - phase));
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

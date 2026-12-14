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
    // 고리 하나 갱신마다 지도 전체를 다시 그리므로 초당 15번이면 충분하다 (멈춘 지구본도 계속 그려짐)
    if (now - last < 66) return;
    last = now;
    const phase = (now / 1800) % 1;
    for (const id of [LYR.ring, LYR.eventRing]) {
      if (!map.getLayer(id)) continue;
      map.setPaintProperty(id, 'circle-radius', 7 + phase * 16);
      map.setPaintProperty(id, 'circle-stroke-opacity', 0.7 * (1 - phase));
    }
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

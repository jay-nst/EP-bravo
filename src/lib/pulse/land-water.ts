// 상황판 지도의 땅·물 색 시안. 공용 어두운 스타일은 땅 #0e0e10, 물 #111318 로 거의 같아 면이 구분되지 않는다.
// ?land=a|b|c 로 비교하고, 값이 없으면 공용 스타일 그대로.
import type mapboxgl from 'mapbox-gl';

export interface LandWater {
  id: 'a' | 'b' | 'c';
  name: string;
  land: string;
  water: string;
}

export const LAND_WATER: Record<LandWater['id'], LandWater> = {
  a: { id: 'a', name: '남색 바다', land: '#0e0e10', water: '#0b1a2b' },
  b: { id: 'b', name: '밝은 땅', land: '#1d1e22', water: '#0a0b0e' },
  c: { id: 'c', name: '둘 다 약하게', land: '#17181b', water: '#0c1624' },
};

export function landWaterFromParam(param: string | null): LandWater | null {
  return param && Object.hasOwn(LAND_WATER, param) ? LAND_WATER[param as LandWater['id']] : null;
}

export function applyLandWater(map: mapboxgl.Map, lw: LandWater | null) {
  if (!lw) return;
  for (const layer of map.getStyle()?.layers ?? []) {
    const id = layer.id;
    if (id === 'land' && layer.type === 'background') map.setPaintProperty(id, 'background-color', lw.land);
    // 낮은 줌에서 대륙 대부분을 덮는 landcover 도 같은 색으로 (아니면 얼룩진다)
    else if ((id === 'land' || id === 'landcover' || id.includes('landuse') || id.includes('park')) && layer.type === 'fill') map.setPaintProperty(id, 'fill-color', lw.land);
    else if ((id === 'water' || id === 'water-shadow') && layer.type === 'fill') map.setPaintProperty(id, 'fill-color', lw.water);
  }
}

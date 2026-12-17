// src/components/pulse/PulseMap.tsx
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import type mapboxgl from 'mapbox-gl';
import { Spinner } from '@naraspace-technology/nds/components';
import { usePulse } from './PulseContext';
import { filterItems, findItem } from '@/lib/pulse/items';
import { addCoastline, addPulseLayers, applyBorderOpacity, itemsToGeoJSON, LYR, repaint, scenesToGeoJSON, setGeoJSON, splitForMap, SRC_ANALYSIS, SRC_ANALYSIS_IMAGE, SRC_EVENTS, SRC_ITEMS, SRC_SCENES } from '@/lib/pulse/map-layers';
import { startRingPulse } from '@/lib/pulse/pulse-animation';
import { applyInfoRamp, LYR_SATELLITE, PULSE_LAYERS, setLayerVisible, SRC_COVERAGE } from '@/lib/pulse/layers';
import { areaContains, coverageAges, coverageArea, coverageToGeoJSON, viewArea, type CoverageArea } from '@/lib/pulse/coverage';
import { infoRampFromParam } from '@/lib/pulse/palette';
import { cornersFromPlacement, imageBoxesToGeo } from '@/lib/pulse/geo';
import { focusPadding } from '@/lib/pulse/focus-padding';
import type { PulseView } from '@/types/pulse';
import { applyLandWater, landWaterFromParam } from '@/lib/pulse/land-water';
import CompareOverlay from './CompareOverlay';
import ClusterList from './ClusterList';

const EarthMap = dynamic(() => import('@/components/map/EarthMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-bg-tertiary">
      <Spinner aria-label="지도 로딩 중" />
    </div>
  ),
});

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const IDLE_RESUME_MS = 45_000;
/** 누르고 가리킬 수 있는 점 (우리 항목 + 외부 사건) */
const POINT_LAYERS = [LYR.points, LYR.eventPoints];

/** 지형을 켜면 지도를 이만큼 기울여 높낮이가 보이게 한다 */
const TERRAIN_PITCH = 60;
/** 멀리서 지형을 켜면 날아갈 곳: 산과 강이 있어 높낮이가 잘 보이는 가평 북한강 일대 */
const TERRAIN_DEMO = { lng: 127.515, lat: 37.815, zoom: 12.4 };
/** 관측 신선도 시연용 촬영 지점 (감시 지점이 아니라 피드에는 나오지 않는다) */
const DEMO_SPOTS = [{ id: 'demo-gapyeong', lng: TERRAIN_DEMO.lng, lat: TERRAIN_DEMO.lat }];
/** 칸 사이 틈 (칸 한 변 대비) */
const COVERAGE_INSET = 0.06;
/** 칸 계산을 다시 할 간격 (위성이 지나가며 칸이 바뀐다) */
const COVERAGE_REFRESH_MS = 10 * 60_000;

/** 3D 지구본의 대기·별. 평면 지도에서는 끈다 (그리는 비용만 들고 보이지 않음). 지형을 켜 기울이면 지평선이 보여 평면에도 넣는다 */
function applyFog(m: mapboxgl.Map, view: PulseView, terrain: boolean) {
  m.setFog(view === 'globe'
    ? { color: 'rgb(12,14,20)', 'high-color': 'rgb(30,40,70)', 'horizon-blend': 0.06, 'space-color': 'rgb(6,7,10)', 'star-intensity': 0.35 }
    : terrain
      ? { color: 'rgb(12,14,20)', 'high-color': 'rgb(30,40,70)', 'horizon-blend': 0.12, 'space-color': 'rgb(6,7,10)', 'star-intensity': 0 }
      : null);
}

export default function PulseMap() {
  const { state, dispatch, items, palette } = usePulse();
  // 상황판은 테마와 상관없이 어두운 지구본 (설계)
  const mapStyleId = 'dark' as const;
  const params = useSearchParams();
  const landWater = landWaterFromParam(params.get('land'));
  const landWaterRef = useRef(landWater);
  const ramp = infoRampFromParam(params.get('grid'));
  const rampRef = useRef(ramp);
  const terrainOn = state.activeLayers.includes('terrain');
  // 칸은 위에서 내려다볼 때만 (3D 에서는 영상과 등고선만)
  const coverageOn = state.activeLayers.includes('coverage') && !terrainOn;
  const spots = useMemo(() => [...items.filter((i) => i.kind === 'watchpoint').map(({ id, lng, lat }) => ({ id, lng, lat })), ...DEMO_SPOTS], [items]);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [styleSeq, setStyleSeq] = useState(0);
  const handlersBound = useRef(false);
  const stateRef = useRef(state);
  const paletteRef = useRef(palette);
  useEffect(() => {
    stateRef.current = state;
    paletteRef.current = palette;
    rampRef.current = ramp;
  });
  const lastInteraction = useRef(0);
  useEffect(() => { lastInteraction.current = Date.now(); }, []);
  const loadedLayerData = useRef<Set<string>>(new Set());
  const spinActive = useRef(false);
  const hoveredId = useRef<string | null>(null);

  // 스타일 전환 때마다 다시 불린다 — 모든 add 는 멱등
  const onMapReady = useCallback((m: mapboxgl.Map) => {
    mapRef.current = m;
    applyFog(m, stateRef.current.view, stateRef.current.activeLayers.includes('terrain'));
    applyLandWater(m, landWaterRef.current);
    // 위성·한국 레이어는 지도 라벨 아래에 둔다
    const beforeId = m.getStyle()?.layers.find((l) => l.type === 'symbol')?.id;
    for (const def of PULSE_LAYERS) def.add(m, beforeId);
    applyInfoRamp(m, rampRef.current);
    addCoastline(m);
    addPulseLayers(m, paletteRef.current);
    loadedLayerData.current.clear();
    setMap(m);
    setStyleSeq((n) => n + 1);

    if (handlersBound.current) return;
    handlersBound.current = true;
    m.on('click', POINT_LAYERS, (e) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (!id) return;
      const f = e.features![0].geometry as GeoJSON.Point;
      dispatch({ type: 'focus', lng: f.coordinates[0], lat: f.coordinates[1], zoom: Math.max(m.getZoom(), 5), itemId: id });
    });
    // 숫자(묶음)를 누르면 확대 대신 그 안의 항목 목록
    m.on('click', LYR.clusters, (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates;
      const clusterId = f.properties?.cluster_id as number;
      const count = f.properties?.point_count as number;
      m.stop();
      (m.getSource(SRC_EVENTS) as mapboxgl.GeoJSONSource).getClusterLeaves(clusterId, count, 0, (err, leaves) => {
        if (err || !leaves) return;
        dispatch({ type: 'showClusterList', lng, lat, ids: leaves.map((l) => l.properties?.id as string) });
      });
    });
    // 빈 곳을 누르거나 직접 확대·축소하면 목록을 닫는다
    m.on('click', (e) => {
      if (!stateRef.current.clusterList) return;
      if (m.queryRenderedFeatures(e.point, { layers: [LYR.clusters, ...POINT_LAYERS] }).length === 0) dispatch({ type: 'closeClusterList' });
    });
    m.on('zoomstart', (e) => {
      if ('originalEvent' in e && e.originalEvent && stateRef.current.clusterList) dispatch({ type: 'closeClusterList' });
    });
    m.on('mousemove', POINT_LAYERS, (e) => {
      m.getCanvas().style.cursor = 'pointer';
      const id = (e.features?.[0]?.properties?.id as string) ?? null;
      if (id === hoveredId.current) return;
      hoveredId.current = id;
      dispatch({ type: 'hover', id });
    });
    m.on('mouseleave', POINT_LAYERS, () => {
      m.getCanvas().style.cursor = '';
      hoveredId.current = null;
      dispatch({ type: 'hover', id: null });
    });
    const touch = () => {
      lastInteraction.current = Date.now();
      spinActive.current = false;
      if (stateRef.current.spinning) dispatch({ type: 'setSpinning', spinning: false });
    };
    m.on('mousedown', touch);
    m.on('touchstart', touch);
    m.on('wheel', touch);
  }, [dispatch]);

  // 항목 데이터
  useEffect(() => {
    // 피드에서 고른 주제만 지도에 남긴다 (알림 등으로 연 항목은 주제가 달라도 보이게)
    if (!map) return;
    const shown = filterItems(items, state.feedFilter);
    const sel = state.selectedId && !shown.some((i) => i.id === state.selectedId) ? items.find((i) => i.id === state.selectedId) : undefined;
    const { ours, events } = splitForMap(sel ? [...shown, sel] : shown);
    setGeoJSON(map, SRC_ITEMS, itemsToGeoJSON(ours, palette));
    setGeoJSON(map, SRC_EVENTS, itemsToGeoJSON(events, palette));
  }, [map, items, palette, state.feedFilter, state.selectedId, styleSeq]);

  // 팔레트 전환
  useEffect(() => { if (map) repaint(map, palette); }, [map, palette]);

  // 정보 화면 색 후보 (?grid=)
  useEffect(() => { if (map) applyInfoRamp(map, ramp); }, [map, ramp]);

  // 관측 신선도 칸: 화면이 계산한 범위를 벗어나거나 칸 단계가 바뀔 때만 다시 계산
  useEffect(() => {
    if (!map || !coverageOn) return;
    let done: CoverageArea | null = null;
    const update = (force: boolean) => {
      const b = map.getBounds();
      if (!b) return;
      const bounds: [number, number, number, number] = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
      const next = coverageArea(bounds, map.getZoom());
      if (!force && done && done.level === next.level && areaContains(done, viewArea(bounds, done.level))) return;
      done = next;
      setGeoJSON(map, SRC_COVERAGE, coverageToGeoJSON(next, coverageAges(next, Date.now(), spots), COVERAGE_INSET));
    };
    const onMoveEnd = () => update(false);
    update(true);
    map.on('moveend', onMoveEnd);
    const t = setInterval(() => update(true), COVERAGE_REFRESH_MS);
    return () => {
      map.off('moveend', onMoveEnd);
      clearInterval(t);
    };
  }, [map, coverageOn, spots, styleSeq]);

  // 지형: 켜면 기울여 높낮이를 보이고(멀리 있으면 가평으로), 끄면 바로 위에서 보는 시점으로
  const terrainWasOn = useRef(false);
  useEffect(() => {
    if (!map || terrainWasOn.current === terrainOn) return;
    terrainWasOn.current = terrainOn;
    applyFog(map, stateRef.current.view, terrainOn);
    if (terrainOn && map.getZoom() >= 7) map.easeTo({ pitch: TERRAIN_PITCH, duration: 1200 });
    else if (terrainOn) dispatch({ type: 'focus', ...TERRAIN_DEMO });
    if (!terrainOn && map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 800 });
  }, [map, terrainOn, dispatch]);

  // 물결
  useEffect(() => (map ? startRingPulse(map) : undefined), [map, styleSeq]);

  // 선택·호버 강조
  useEffect(() => {
    if (!map) return;
    const filter: mapboxgl.FilterSpecification = ['==', ['get', 'id'], state.selectedId ?? state.hoveredId ?? ''];
    for (const id of [LYR.selected, LYR.eventSelected]) if (map.getLayer(id)) map.setFilter(id, filter);
  }, [map, state.selectedId, state.hoveredId, styleSeq]);

  // 레이어 켜기·끄기 (한국 레이어는 처음 켤 때 데이터를 받는다)
  useEffect(() => {
    if (!map) return;
    for (const def of PULSE_LAYERS) {
      const on = state.activeLayers.includes(def.id) && !(def.hideInTerrain && state.activeLayers.includes('terrain'));
      setLayerVisible(map, def, on);
      if (on && def.dataUrl && !loadedLayerData.current.has(def.id)) {
        loadedLayerData.current.add(def.id);
        fetch(def.dataUrl)
          .then((r) => (r.ok ? r.json() : EMPTY))
          .then((fc: GeoJSON.FeatureCollection) => setGeoJSON(map, `pulse-src-${def.id}`, fc))
          .catch(() => loadedLayerData.current.delete(def.id));
      }
    }
  }, [map, state.activeLayers, styleSeq]);

  // 위성 영상 바탕: 칸(2D)이나 지형(3D)을 켜면 깐다
  const satelliteOn = state.activeLayers.includes('coverage') || terrainOn;
  useEffect(() => {
    if (map && map.getLayer(LYR_SATELLITE)) map.setLayoutProperty(LYR_SATELLITE, 'visibility', satelliteOn ? 'visible' : 'none');
  }, [map, satelliteOn, styleSeq]);

  // 이동
  useEffect(() => {
    if (!map || !state.focus) return;
    const s = stateRef.current;
    const padding = focusPadding(
      // 상세 카드는 Agent 패널이 열리면 그 안으로 합쳐진다
      { feedOpen: s.feedOpen, detailOpen: s.selectedId !== null && !(s.agentOpen || s.agentPinned), agentOpen: s.agentOpen || s.agentPinned },
      map.getContainer().clientWidth,
    );
    const pitch = s.activeLayers.includes('terrain') ? { pitch: TERRAIN_PITCH } : {};
    map.flyTo({ center: [state.focus.lng, state.focus.lat], zoom: state.focus.zoom, padding, ...pitch, speed: 1.1, curve: 1.5, essential: true });
  }, [map, state.focus]);

  // 3D 지구본 ↔ 2D 평면 (지도를 새로 만들지 않고 투영만 바꾼다)
  useEffect(() => {
    if (!map) return;
    const name = state.view === 'flat' ? 'mercator' : 'globe';
    if (map.getProjection().name !== name) {
      map.setProjection(name);
      // 돌던 지구본에서 평면으로 넘어오면 아시아가 가운데 오게 (확대해 보던 곳은 그대로)
      if (name === 'mercator' && map.getZoom() <= 3) {
        map.stop();
        map.jumpTo({ center: [127, 25], zoom: 1.8, pitch: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
      }
    }
    applyFog(map, state.view, stateRef.current.activeLayers.includes('terrain'));
  }, [map, state.view]);

  // 국경·해안선 진하기 (스타일 전환 때 공용 값으로 돌아가므로 styleSeq 도 본다)
  useEffect(() => {
    if (map) applyBorderOpacity(map, state.view);
  }, [map, state.view, styleSeq]);

  // 지구본 회전
  useEffect(() => {
    if (!map || !state.spinning || state.view === 'flat') return;
    // 동작 줄이기: easeTo 가 즉시 끝나 moveend 가 재귀하므로 회전하지 않는다
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    spinActive.current = true;
    let raf = 0;
    const spin = () => {
      if (!spinActive.current) return;
      const c = map.getCenter();
      // 확대된 상태거나 패널 여백이 남아 있으면 먼저 지구본 크기로 물러난다
      const pad = map.getPadding();
      const padded = [pad.left, pad.right, pad.top, pad.bottom].some((v) => (v ?? 0) > 0);
      if (map.getZoom() > 3 || padded || map.getPitch() > 0) {
        // 이동 때 넣은 패널 여백도 함께 걷어 지구본을 다시 가운데로
        map.easeTo({ center: [c.lng - 4, c.lat], zoom: 1.8, pitch: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 2500 });
        return;
      }
      map.easeTo({ center: [c.lng - 4, c.lat], duration: 1000, easing: (n) => n });
    };
    // moveend 안에서 바로 easeTo 하지 않고 다음 프레임에 이어간다
    const onMoveEnd = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(spin);
    };
    map.on('moveend', onMoveEnd);
    spin();
    return () => {
      spinActive.current = false;
      cancelAnimationFrame(raf);
      map.off('moveend', onMoveEnd);
    };
  }, [map, state.spinning, state.view]);

  // 조작이 없으면 다시 회전
  useEffect(() => {
    const t = setInterval(() => {
      const s = stateRef.current;
      if (s.view === 'globe' && !s.spinning && !s.selectedId && !s.agentOpen && !s.clusterList && Date.now() - lastInteraction.current > IDLE_RESUME_MS) {
        dispatch({ type: 'setSpinning', spinning: true });
      }
    }, 5_000);
    return () => clearInterval(t);
  }, [dispatch]);

  // 영상 범위
  useEffect(() => {
    if (!map) return;
    // 범위 선이 겹겹이 쌓이지 않게 하나만: 카드에서 가리킨 장면, 없으면 가장 최근 장면
    const hl = state.scenes.find((sc) => sc.id === state.highlightedSceneId);
    setGeoJSON(map, SRC_SCENES, scenesToGeoJSON(hl ? [hl] : state.scenes.slice(0, 1), state.highlightedSceneId));
  }, [map, state.scenes, state.highlightedSceneId, styleSeq]);

  // 분석 결과
  useEffect(() => {
    if (!map) return;
    const a = state.analysis;
    const item = a ? findItem(a.itemId) : undefined;
    const placement = item?.compare?.placement;
    if (map.getLayer(LYR.analysisImage)) map.removeLayer(LYR.analysisImage);
    if (map.getSource(SRC_ANALYSIS_IMAGE)) map.removeSource(SRC_ANALYSIS_IMAGE);
    setGeoJSON(map, SRC_ANALYSIS, EMPTY);
    if (!item?.analysis || !placement) return;
    const corners = cornersFromPlacement(placement);
    if (item.analysis.boxes) setGeoJSON(map, SRC_ANALYSIS, imageBoxesToGeo(corners, item.analysis.boxes));
    if (item.analysis.overlayUrl) {
      map.addSource(SRC_ANALYSIS_IMAGE, { type: 'image', url: item.analysis.overlayUrl, coordinates: corners });
      map.addLayer({ id: LYR.analysisImage, type: 'raster', source: SRC_ANALYSIS_IMAGE, paint: { 'raster-opacity': 0.85, 'raster-fade-duration': 400 } }, LYR.analysisFill);
    }
  }, [map, state.analysis, styleSeq]);

  return (
    <div className="absolute inset-0">
      <EarthMap
        mapStyleId={mapStyleId}
        initialStyle={mapStyleId}
        hideControls
        disableCatalogSearch
        projection={state.view === 'flat' ? 'mercator' : 'globe'}
        center={[127, 25]}
        zoom={1.8}
        onMapReady={onMapReady}
      />
      {map && <CompareOverlay key={state.compareId ?? 'none'} map={map} styleSeq={styleSeq} />}
      {map && <ClusterList map={map} />}
      <p className="pointer-events-none absolute bottom-6 right-8 text-body-xs-regular text-text-tertiary">
        © Mapbox © OpenStreetMap · NASA GIBS · USGS · NASA EONET
      </p>
    </div>
  );
}

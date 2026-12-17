// src/lib/pulse/coverage.ts
// 관측 신선도 칸: 칸 가운데 지점을 우리 위성이 마지막으로 찍은 지 몇 시간 지났는가.
// 위성 궤도는 청사진용 모의 값이다 (극궤도 12기, 폭 40km 띠 + 감시 지점 촬영 띠). 같은 시각이면 같은 결과.
// 칸은 지도 타일 격자라 화면에서 늘 비슷한 크기(약 23~45px)로 보인다. 지구본 단계는 지구 전체.

export interface CoverageSpot {
  id: string;
  lng: number;
  lat: number;
}

export interface CoverageArea {
  level: number;
  x0: number;
  x1: number; // 포함
  y0: number;
  y1: number; // 포함
}

/** 나이 구간 경계(시간). 마지막 구간 너머는 '안개' */
export const AGE_BUCKETS_H = [6, 24, 72, 168] as const;
export const FOG_BUCKET = AGE_BUCKETS_H.length;

const MAX_CELLS = 16_000;
/** 이 단계 이하는 지구 전체를 한 번에 계산한다 (최대 64×64 칸) */
const WORLD_LEVEL = 6;
const MERC_MAX_LAT = 85.0511;

const SATS = 12;
const INCLINATION = (97.6 * Math.PI) / 180;
const PERIOD_S = 95 * 60;
const EARTH_ROT = 7.2921159e-5; // rad/s
const SWATH_KM = 40;
const STEP_S = 6; // 6초에 약 42km. 궤도가 거의 남북이라 표본 상자를 남북으로 그만큼 늘려 빈틈을 막는다
const STEP_HALF_KM = 22;
const WINDOW_H = AGE_BUCKETS_H[AGE_BUCKETS_H.length - 1];
/** 해가 이 높이 아래면 광학 위성은 찍지 못한다 (태양 천정각 cos) */
const MIN_SUN_COS = 0.15;

/** 화면 확대 단계 → 칸 단계. 512px 타일 하나를 16×16 으로 나눈 크기 (약 32px) */
export function gridLevel(zoom: number): number {
  return Math.max(3, Math.min(16, Math.round(zoom) + 4));
}

export function lngToTileX(lng: number, level: number): number {
  return ((lng + 180) / 360) * 2 ** level;
}

export function latToTileY(lat: number, level: number): number {
  const clamped = Math.max(-MERC_MAX_LAT, Math.min(MERC_MAX_LAT, lat));
  const s = Math.sin((clamped * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** level;
}

export function tileXToLng(x: number, level: number): number {
  return (x / 2 ** level) * 360 - 180;
}

export function tileYToLat(y: number, level: number): number {
  const n = Math.PI * (1 - (2 * y) / 2 ** level);
  return (Math.atan(Math.sinh(n)) * 180) / Math.PI;
}

type Bounds = [number, number, number, number];

/** 한 단계에서 화면 범위([서,남,동,북]) 를 덮는 칸 범위. pad 는 화면 폭·높이 대비 사방 여유 */
export function viewArea([w, s, e, n]: Bounds, level: number, pad = 0): CoverageArea {
  const size = 2 ** level;
  if (level <= WORLD_LEVEL || e - w >= 360) return { level, x0: 0, x1: size - 1, y0: 0, y1: size - 1 };
  const padX = (e - w) * pad;
  const padY = (n - s) * pad;
  return {
    level,
    x0: Math.floor(lngToTileX(w - padX, level)),
    x1: Math.floor(lngToTileX(e + padX, level)),
    y0: Math.max(0, Math.floor(latToTileY(Math.min(MERC_MAX_LAT, n + padY), level))),
    y1: Math.min(size - 1, Math.floor(latToTileY(Math.max(-MERC_MAX_LAT, s - padY), level))),
  };
}

/** 계산할 칸 범위. 화면을 조금 끌어도 다시 계산하지 않게 사방 1/4 화면씩 여유를 두고, 칸이 너무 많으면 한 단계씩 굵게 */
export function coverageArea(bounds: Bounds, zoom: number): CoverageArea {
  for (let level = gridLevel(zoom); ; level--) {
    const a = viewArea(bounds, level, 0.25);
    if (level <= WORLD_LEVEL || (a.x1 - a.x0 + 1) * (a.y1 - a.y0 + 1) <= MAX_CELLS) return a;
  }
}

/** 지금 화면이 이미 계산한 칸 범위 안에 있으면 다시 계산하지 않는다 */
export function areaContains(outer: CoverageArea, inner: CoverageArea): boolean {
  return outer.level === inner.level && inner.x0 >= outer.x0 && inner.x1 <= outer.x1 && inner.y0 >= outer.y0 && inner.y1 <= outer.y1;
}

export function ageBucket(ageH: number): number {
  const i = AGE_BUCKETS_H.findIndex((b) => ageH < b);
  return i === -1 ? FOG_BUCKET : i;
}

/** 태양 적위(라디안). 하루 안에서는 거의 그대로라 계산 한 번에 하나만 쓴다 */
function sunDeclination(ms: number): number {
  const year = new Date(ms).getUTCFullYear();
  const dayOfYear = (ms - Date.UTC(year, 0, 0)) / 86_400_000;
  return ((-23.44 * Math.PI) / 180) * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
}

/** 태양 천정각 cos. tS 는 유닉스 초 */
function sunCos(lng: number, lat: number, tS: number, decl: number): number {
  const utcH = (((tS / 3600) % 24) + 24) % 24;
  const hourAngle = ((lng - (12 - utcH) * 15) * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  return Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(hourAngle);
}

interface Sample {
  lng: number;
  lat: number;
  ageH: number;
  /** 상자 반폭(km): 동서, 남북 */
  halfXKm: number;
  halfYKm: number;
}

/** 궤도 표본은 수십만 개라 객체 대신 배열에 담는다 */
interface OrbitSamples {
  lng: Float32Array;
  lat: Float32Array;
  ageH: Float32Array;
  count: number;
}

/** 위성 12기가 지난 7일 동안 낮에 지나간 지점 */
function orbitSamples(now: number): OrbitSamples {
  const steps = Math.floor((WINDOW_H * 3600) / STEP_S);
  const max = steps * SATS;
  const out: OrbitSamples = { lng: new Float32Array(max), lat: new Float32Array(max), ageH: new Float32Array(max), count: 0 };
  const n = (2 * Math.PI) / PERIOD_S;
  const nowS = now / 1000;
  const decl = sunDeclination(now);
  for (let k = 0; k < SATS; k++) {
    const raan = (k * Math.PI) / SATS;
    const phase = k * 1.7;
    for (let i = 0; i < steps; i++) {
      const t = nowS - i * STEP_S;
      const u = phase + n * t;
      const lat = (Math.asin(Math.sin(INCLINATION) * Math.sin(u)) * 180) / Math.PI;
      const lngRad = raan - EARTH_ROT * t + Math.atan2(Math.cos(INCLINATION) * Math.sin(u), Math.cos(u));
      const lng = ((((lngRad * 180) / Math.PI + 180) % 360) + 360) % 360 - 180;
      if (sunCos(lng, lat, t, decl) < MIN_SUN_COS) continue;
      out.lng[out.count] = lng;
      out.lat[out.count] = lat;
      out.ageH[out.count] = (i * STEP_S) / 3600;
      out.count++;
    }
  }
  return out;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** 감시 지점마다 따로 찍은 좁은 띠 두 개 (최근 하나, 이틀쯤 전 하나) */
function taskedSamples(spots: CoverageSpot[]): Sample[] {
  const out: Sample[] = [];
  for (const sp of spots) {
    const r = hash(sp.id);
    const strips = [
      { ageH: 1 + r * 9, offsetKm: (r - 0.5) * 10, heading: (r - 0.5) * 0.5 },
      { ageH: 30 + r * 30, offsetKm: (0.5 - r) * 24, heading: (0.5 - r) * 0.5 },
    ];
    const kmLng = 111.32 * Math.cos((sp.lat * Math.PI) / 180);
    for (const st of strips) {
      // 거의 남북으로 지나가는 띠 (heading 은 북쪽에서 기운 각도, 라디안)
      const ex = Math.sin(st.heading);
      const ny = Math.cos(st.heading);
      for (let along = -30; along <= 30; along += 3) {
        const xKm = along * ex + st.offsetKm * ny;
        const yKm = along * ny - st.offsetKm * ex;
        out.push({ lng: sp.lng + xKm / kmLng, lat: sp.lat + yKm / 111.32, ageH: st.ageH, halfXKm: 7, halfYKm: 7 });
      }
    }
  }
  return out;
}

const sampleCache: { key: number; samples: OrbitSamples | null } = { key: -1, samples: null };

/** 10분 단위로 묶어 궤도 계산을 다시 쓴다 */
function cachedOrbitSamples(now: number): OrbitSamples {
  const key = Math.floor(now / 600_000);
  if (sampleCache.key !== key) {
    sampleCache.key = key;
    sampleCache.samples = orbitSamples(key * 600_000);
  }
  return sampleCache.samples!;
}

/** 칸마다 마지막 관측 후 지난 시간(시간). 한 번도 못 본 칸은 Infinity */
export function coverageAges(area: CoverageArea, now: number, spots: CoverageSpot[]): Float64Array {
  const nx = area.x1 - area.x0 + 1;
  const ny = area.y1 - area.y0 + 1;
  const size = 2 ** area.level;
  const world = nx >= size;
  const ages = new Float64Array(nx * ny).fill(Infinity);
  const mark = (sm: Sample) => {
    const dLat = sm.halfYKm / 111.32;
    const dLng = sm.halfXKm / (111.32 * Math.max(0.05, Math.cos((sm.lat * Math.PI) / 180)));
    // 칸 가운데(x+0.5, y+0.5) 가 띠 상자 안에 드는 칸만
    const yA = Math.ceil(latToTileY(sm.lat + dLat, area.level) - 0.5);
    const yB = Math.floor(latToTileY(sm.lat - dLat, area.level) - 0.5);
    const ys = Math.max(yA, area.y0);
    const ye = Math.min(yB, area.y1);
    if (ys > ye) return;
    // 화면이 날짜 변경선을 넘을 수 있어 한 바퀴 앞뒤도 본다
    for (const shift of world ? [0] : [-360, 0, 360]) {
      const xA = Math.ceil(lngToTileX(sm.lng + shift - dLng, area.level) - 0.5);
      const xB = Math.floor(lngToTileX(sm.lng + shift + dLng, area.level) - 0.5);
      const xs = world ? xA : Math.max(xA, area.x0);
      const xe = world ? xB : Math.min(xB, area.x1);
      for (let x = xs; x <= xe; x++) {
        const cx = world ? (((x % size) + size) % size) : x - area.x0;
        for (let y = ys; y <= ye; y++) {
          const i = (y - area.y0) * nx + cx;
          if (sm.ageH < ages[i]) ages[i] = sm.ageH;
        }
      }
    }
  };
  const orbit = cachedOrbitSamples(now);
  const sm: Sample = { lng: 0, lat: 0, ageH: 0, halfXKm: SWATH_KM / 2, halfYKm: STEP_HALF_KM };
  for (let i = 0; i < orbit.count; i++) {
    sm.lng = orbit.lng[i];
    sm.lat = orbit.lat[i];
    sm.ageH = orbit.ageH[i];
    mark(sm);
  }
  for (const sm of taskedSamples(spots)) mark(sm);
  return ages;
}

/** 칸 폴리곤. bucket 0(6시간 안) ~ 3(일주일 안). 일주일 넘게 못 본 칸은 넣지 않는다.
 *  inset 은 칸 한 변 대비 사방으로 줄이는 비율 (칸 사이 틈) */
export function coverageToGeoJSON(area: CoverageArea, ages: Float64Array, inset = 0): GeoJSON.FeatureCollection {
  const nx = area.x1 - area.x0 + 1;
  const features: GeoJSON.Feature[] = [];
  for (let y = area.y0; y <= area.y1; y++) {
    const n = tileYToLat(y + inset, area.level);
    const s = tileYToLat(y + 1 - inset, area.level);
    for (let x = area.x0; x <= area.x1; x++) {
      const w = tileXToLng(x + inset, area.level);
      const e = tileXToLng(x + 1 - inset, area.level);
      const age = ages[(y - area.y0) * nx + (x - area.x0)];
      if (ageBucket(age) === FOG_BUCKET) continue;
      features.push({
        type: 'Feature',
        properties: { bucket: ageBucket(age) },
        geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

// Pulse 산타로사 섬 연소 강도 등고선 생성.
//
// 실행: node scripts/gen-pulse-burn-contours.mjs
// 입력: public/climate/santa-rosa-severity.jpg  (dNBR 연소 강도를 위성 영상 위에 칠한 그림)
// 출력: public/data/pulse/santa-rosa-burn-contours.json  (단계별 MultiPolygon, 낮은 단계부터)
//
// 그림 속 연소 색(노랑 → 주황 → 빨강 → 검붉은색)을 0~1 강도로 되돌린 뒤 d3-contour 로 묶는다.
// 탄 땅만 채도가 높다: 안 탄 땅(황토색)은 채도 0.35 안팎, 구름·바다는 색상이 다르다.
// 배치는 src/lib/pulse/watchpoints.ts 의 wp-santa-rosa placement 와 반드시 같아야 그림과 겹친다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { contours } from 'd3-contour';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'public', 'climate', 'santa-rosa-severity.jpg');
const OUT_DIR = path.join(ROOT, 'public', 'data', 'pulse');
const OUT = path.join(OUT_DIR, 'santa-rosa-burn-contours.json');

// watchpoints.ts wp-santa-rosa compare.placement 복제
const PLACEMENT = { center: [-120.1065, 33.9492], widthKm: 26, aspect: 468 / 614 };
// 그림 2px 을 칸 하나로 줄이고, 반경 2칸으로 두 번 흐려 경계를 부드럽게 한다
const BLOCK = 2;
const BLUR_RADIUS = 2;
const LEVELS = [0.2, 0.42, 0.6, 0.78];

function cornersFromPlacement({ center: [lng, lat], widthKm, aspect }) {
  const halfW = widthKm / 2 / (111.32 * Math.cos((lat * Math.PI) / 180));
  const halfH = (widthKm * aspect) / 2 / 111.32;
  return { west: lng - halfW, east: lng + halfW, north: lat + halfH, south: lat - halfH };
}

function rgbToHsv(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max / 255];
}

/** 연소 색 → 강도. 노란 주황 0.25~0.35, 붉은 주황 0.55 안팎, 검붉은색 1 */
function burnScore(r, g, b) {
  const [h, s, v] = rgbToHsv(r, g, b);
  if (s < 0.55 || v < 0.2) return 0;
  const hue = h > 300 ? 0 : h;
  if (hue > 45) return 0;
  const red = 1 - Math.min(hue, 40) / 40;
  const dark = Math.min(1, Math.max(0, (1 - v) / 0.6));
  return 0.25 + 0.45 * red + 0.3 * dark;
}

function boxBlur(values, w, h, r) {
  const tmp = new Float64Array(w * h);
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < w) { sum += values[y * w + xx]; n++; }
      }
      tmp[y * w + x] = sum / n;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < h) { sum += tmp[yy * w + x]; n++; }
      }
      out[y * w + x] = sum / n;
    }
  }
  return out;
}

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const gw = Math.floor(info.width / BLOCK);
const gh = Math.floor(info.height / BLOCK);
let grid = new Float64Array(gw * gh);
for (let gy = 0; gy < gh; gy++) {
  for (let gx = 0; gx < gw; gx++) {
    let sum = 0;
    for (let dy = 0; dy < BLOCK; dy++) {
      for (let dx = 0; dx < BLOCK; dx++) {
        const i = ((gy * BLOCK + dy) * info.width + gx * BLOCK + dx) * info.channels;
        sum += burnScore(data[i], data[i + 1], data[i + 2]);
      }
    }
    grid[gy * gw + gx] = sum / (BLOCK * BLOCK);
  }
}
grid = boxBlur(boxBlur(grid, gw, gh, BLUR_RADIUS), gw, gh, BLUR_RADIUS);

const box = cornersFromPlacement(PLACEMENT);
const toGeo = ([x, y]) => [
  Math.round((box.west + ((box.east - box.west) * x) / gw) * 1e5) / 1e5,
  Math.round((box.north + ((box.south - box.north) * y) / gh) * 1e5) / 1e5,
];

const features = contours().size([gw, gh]).thresholds(LEVELS)(Array.from(grid)).map((c, level) => ({
  type: 'Feature',
  properties: { level, value: c.value },
  geometry: {
    type: 'MultiPolygon',
    coordinates: c.coordinates.map((poly) => poly.map((ring) => ring.map(toGeo))),
  },
}));

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ type: 'FeatureCollection', features }));
const counts = features.map((f) => f.geometry.coordinates.reduce((n, p) => n + p.reduce((m, r) => m + r.length, 0), 0));
console.log(`grid ${gw}x${gh}, levels ${LEVELS.join('/')}, vertices ${counts.join('/')}, ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);

// src/lib/pulse/geo.ts
import type { BBox, Corners, ImageBox, ImagePlacement } from '@/types/pulse';

const KM_PER_DEG_LAT = 111.32;

function kmPerDegLng(lat: number): number {
  return KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

export function cornersFromPlacement(p: ImagePlacement): Corners {
  const [lng, lat] = p.center;
  const halfW = p.widthKm / 2 / kmPerDegLng(lat);
  const halfH = (p.widthKm * p.aspect) / 2 / KM_PER_DEG_LAT;
  return [
    [lng - halfW, lat + halfH],
    [lng + halfW, lat + halfH],
    [lng + halfW, lat - halfH],
    [lng - halfW, lat - halfH],
  ];
}

function lerpPoint(c: Corners, x: number, y: number): [number, number] {
  const [tl, tr, , bl] = c;
  const lng = tl[0] + (tr[0] - tl[0]) * x;
  const lat = tl[1] + (bl[1] - tl[1]) * y;
  return [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6];
}

export function imageBoxesToGeo(corners: Corners, boxes: ImageBox[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: boxes.map((b) => ({
      type: 'Feature',
      properties: { label: b.label },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          lerpPoint(corners, b.x0, b.y0),
          lerpPoint(corners, b.x1, b.y0),
          lerpPoint(corners, b.x1, b.y1),
          lerpPoint(corners, b.x0, b.y1),
          lerpPoint(corners, b.x0, b.y0),
        ]],
      },
    })),
  };
}

export function bboxOfCorners(c: Corners): BBox {
  const lngs = c.map((p) => p[0]);
  const lats = c.map((p) => p[1]);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

export function bboxPolygon([w, s, e, n]: BBox): GeoJSON.Polygon {
  return { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] };
}

export function bboxAround(lng: number, lat: number, sizeKm: number): BBox {
  const halfW = sizeKm / 2 / kmPerDegLng(lat);
  const halfH = sizeKm / 2 / KM_PER_DEG_LAT;
  return [lng - halfW, lat - halfH, lng + halfW, lat + halfH];
}

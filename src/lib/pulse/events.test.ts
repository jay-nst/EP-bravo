// src/lib/pulse/events.test.ts
import { describe, it, expect } from 'vitest';
import { normalizeUsgs, normalizeEonet, severityFromMagnitude, type UsgsFeed, type EonetResponse } from './events';
import usgsFixture from './__fixtures__/usgs-4.5_week.json';
import eonetFixture from './__fixtures__/eonet-open.json';

const NOW = Date.parse('2026-12-10T06:00:00Z');

const usgsOne: UsgsFeed = {
  features: [{
    id: 'us6000uhet',
    properties: {
      mag: 4.9, place: '227 km NW of Port-Olry, Vanuatu', time: 1796879388093,
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us6000uhet', alert: null,
    },
    geometry: { type: 'Point', coordinates: [165.3717, -13.8232, 10] },
  }],
};

const eonetOne: EonetResponse = {
  events: [{
    id: 'EONET_26968', title: 'Tropical Cyclone Kaani', link: 'https://eonet.gsfc.nasa.gov/api/v3/events/EONET_26968',
    closed: null,
    categories: [{ id: 'severeStorms', title: 'Severe Storms' }],
    sources: [{ id: 'JTWC', url: 'https://www.metoc.navy.mil/jtwc/products/io0626.tcw' }],
    geometry: [
      { date: '2026-12-08T06:00:00Z', type: 'Point', coordinates: [80.8, 3.6] },
      { date: '2026-12-09T06:00:00Z', type: 'Point', coordinates: [78.9, 1.4] },
    ],
  }],
};

describe('severityFromMagnitude', () => {
  it('규모 기준', () => {
    expect(severityFromMagnitude(6.1, null)).toBe('high');
    expect(severityFromMagnitude(5.4, null)).toBe('medium');
    expect(severityFromMagnitude(4.9, null)).toBe('low');
  });
  it('USGS alert orange/red 는 high', () => {
    expect(severityFromMagnitude(4.6, 'orange')).toBe('high');
    expect(severityFromMagnitude(4.6, 'red')).toBe('high');
    expect(severityFromMagnitude(4.6, 'green')).toBe('low');
  });
});

describe('normalizeUsgs', () => {
  it('지진 하나를 BoardItem 으로', () => {
    const [item] = normalizeUsgs(usgsOne, NOW);
    expect(item).toMatchObject({
      id: 'usgs-us6000uhet',
      kind: 'event',
      category: 'earthquake',
      title: 'M4.9 지진',
      summary: '227 km NW of Port-Olry, Vanuatu',
      lng: 165.3717,
      lat: -13.8232,
      severity: 'low',
      source: { name: 'USGS', url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us6000uhet' },
    });
    expect(item.occurredAt).toBe(new Date(1796879388093).toISOString());
  });
  it('24시간 이내면 active', () => {
    const recent = structuredClone(usgsOne);
    recent.features[0].properties.time = NOW - 3_600_000;
    expect(normalizeUsgs(recent, NOW)[0].active).toBe(true);
    const old = structuredClone(usgsOne);
    old.features[0].properties.time = NOW - 48 * 3_600_000;
    expect(normalizeUsgs(old, NOW)[0].active).toBe(false);
  });
  it('규모가 null 이면 0 으로 취급한다', () => {
    const nul = structuredClone(usgsOne);
    nul.features[0].properties.mag = null;
    const [item] = normalizeUsgs(nul, NOW);
    expect(item.title).toBe('M0.0 지진');
    expect(item.severity).toBe('low');
  });
  it('실제 응답 전체가 유효한 좌표로 변환된다', () => {
    const items = normalizeUsgs(usgsFixture as UsgsFeed, NOW);
    expect(items.length).toBe((usgsFixture as UsgsFeed).features.length);
    for (const i of items) {
      expect(Math.abs(i.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(i.lng)).toBeLessThanOrEqual(180);
    }
  });
});

describe('normalizeEonet', () => {
  it('가장 최근 좌표와 분류 라벨을 쓴다', () => {
    const [item] = normalizeEonet(eonetOne);
    expect(item).toMatchObject({
      id: 'eonet-EONET_26968',
      kind: 'event',
      category: 'severe-storm',
      title: 'Tropical Cyclone Kaani',
      lng: 78.9,
      lat: 1.4,
      severity: 'high',
      active: true,
      occurredAt: '2026-12-09T06:00:00Z',
      source: { name: 'JTWC', url: 'https://www.metoc.navy.mil/jtwc/products/io0626.tcw' },
    });
  });
  it('산불은 medium, 해빙은 low', () => {
    const fire = structuredClone(eonetOne);
    fire.events[0].categories = [{ id: 'wildfires', title: 'Wildfires' }];
    expect(normalizeEonet(fire)[0]).toMatchObject({ category: 'wildfire', severity: 'medium' });
    const ice = structuredClone(eonetOne);
    ice.events[0].categories = [{ id: 'seaLakeIce', title: 'Sea and Lake Ice' }];
    expect(normalizeEonet(ice)[0]).toMatchObject({ category: 'sea-ice', severity: 'low' });
  });
  it('geometry 가 역순이어도 가장 최근 지점을 쓴다', () => {
    const rev = structuredClone(eonetOne);
    rev.events[0].geometry.reverse();
    const [item] = normalizeEonet(rev);
    expect(item).toMatchObject({ lng: 78.9, lat: 1.4, occurredAt: '2026-12-09T06:00:00Z' });
  });
  it('Polygon 은 닫힘 꼭짓점을 빼고 평균한다', () => {
    const poly = structuredClone(eonetOne);
    poly.events[0].geometry = [{
      date: '2026-12-09T06:00:00Z', type: 'Polygon',
      coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]],
    }];
    const [item] = normalizeEonet(poly);
    expect(item.lng).toBe(2);
    expect(item.lat).toBe(2);
  });
  it('EONET earthquakes 는 USGS 와 중복이라 제외한다', () => {
    const eq = structuredClone(eonetOne);
    eq.events[0].categories = [{ id: 'earthquakes', title: 'Earthquakes' }];
    expect(normalizeEonet(eq)).toEqual([]);
  });
  it('dustHaze/drought/landslides 는 전용 분류로 매핑한다', () => {
    const cases: [string, string, string][] = [
      ['dustHaze', 'dust-haze', 'low'],
      ['drought', 'drought', 'low'],
      ['landslides', 'landslide', 'medium'],
    ];
    for (const [id, category, severity] of cases) {
      const e = structuredClone(eonetOne);
      e.events[0].categories = [{ id, title: id }];
      expect(normalizeEonet(e)[0]).toMatchObject({ category, severity });
    }
  });
  it('실제 응답 전체 변환', () => {
    const items = normalizeEonet(eonetFixture as EonetResponse);
    expect(items.length).toBe((eonetFixture as EonetResponse).events.length);
    expect(items.every((i) => Number.isFinite(i.lng) && Number.isFinite(i.lat))).toBe(true);
  });
});

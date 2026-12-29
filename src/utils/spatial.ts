import * as turf from '@turf/turf';
import type { Feature, Geometry, MultiPolygon, Polygon } from 'geojson';
import type { GisFeature, PublicFacility } from '@/types/gis';

export function formatNumber(val: number, decimals = 0): string {
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatArea(sqm: number, unit: 'sqkm' | 'ha' = 'sqkm'): string {
  if (!Number.isFinite(sqm) || sqm <= 0) return '—';
  if (sqm < 10_000) return `${formatNumber(sqm, 0)} m²`;
  if (unit === 'ha') return `${formatNumber(sqm / 10_000, 2)} ha`;
  return `${formatNumber(sqm / 1_000_000, 2)} km²`;
}

export function formatDistance(meters: number, unit: 'km' | 'm' = 'km'): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (unit === 'km' && meters >= 1000) {
    return `${formatNumber(meters / 1000, 2)} km`;
  }
  if (meters >= 1000) {
    return `${formatNumber(meters / 1000, 2)} km (${formatNumber(meters, 0)} m)`;
  }
  return `${formatNumber(meters, 1)} m`;
}

export function toDMS(deg: number, isLat: boolean): string {
  const absolute = Math.abs(deg);
  const degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesNotTruncated);
  const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(2);
  const dir = isLat ? (deg >= 0 ? 'LU' : 'LS') : deg >= 0 ? 'BT' : 'BB';
  return `${degrees}°${String(minutes).padStart(2, '0')}'${String(seconds).padStart(5, '0')}" ${dir}`;
}

export function formatCoords(lat: number, lng: number, format: 'DD' | 'DMS' = 'DD'): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '—';
  if (format === 'DMS') {
    return `${toDMS(lat, true)}, ${toDMS(lng, false)}`;
  }
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

export function computeFeatureGeometryStats(feature: Feature<Geometry>): {
  area_sqm: number;
  area_ha: number;
  area_sqkm: number;
  perimeter_m: number;
  length_m: number;
  centroid_lat: number;
  centroid_lng: number;
} {
  let area_sqm = 0;
  let perimeter_m = 0;
  let length_m = 0;
  let centroid_lat = 0;
  let centroid_lng = 0;

  try {
    const geom = feature.geometry;
    if (!geom) {
      return {
        area_sqm: 0,
        area_ha: 0,
        area_sqkm: 0,
        perimeter_m: 0,
        length_m: 0,
        centroid_lat: 0,
        centroid_lng: 0,
      };
    }

    if (geom.type === 'Polygon' || geom.type === 'MultiPolygon') {
      area_sqm = Number(turf.area(feature).toFixed(2));
      const line = turf.polygonToLine(feature as Feature<Polygon | MultiPolygon>);
      perimeter_m = Number((turf.length(line, { units: 'meters' }) || 0).toFixed(2));
    } else if (geom.type === 'LineString' || geom.type === 'MultiLineString') {
      length_m = Number((turf.length(feature, { units: 'meters' }) || 0).toFixed(2));
    }

    const c = turf.centroid(feature);
    centroid_lng = Number(c.geometry.coordinates[0].toFixed(6));
    centroid_lat = Number(c.geometry.coordinates[1].toFixed(6));
  } catch {
    // Fallback if invalid geometry
  }

  return {
    area_sqm,
    area_ha: Number((area_sqm / 10_000).toFixed(4)),
    area_sqkm: Number((area_sqm / 1_000_000).toFixed(4)),
    perimeter_m,
    length_m,
    centroid_lat,
    centroid_lng,
  };
}

export function getFeatureBounds(
  feature: Feature<Geometry>
): [[number, number], [number, number]] | null {
  try {
    const [minX, minY, maxX, maxY] = turf.bbox(feature);
    if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
    const pad = minX === maxX && minY === maxY ? 0.003 : 0;
    return [
      [minY - pad, minX - pad],
      [maxY + pad, maxX + pad],
    ];
  } catch {
    return null;
  }
}

export function getCollectionBounds(
  features: Feature<Geometry>[]
): [[number, number], [number, number]] | null {
  if (!features.length) return null;
  try {
    const [minX, minY, maxX, maxY] = turf.bbox(turf.featureCollection(features));
    if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
    return [
      [minY, minX],
      [maxY, maxX],
    ];
  } catch {
    return null;
  }
}

export function createGeodesicBuffer(
  target: Feature<Geometry> | [number, number],
  radiusMeters: number
): Feature<Polygon | MultiPolygon> | null {
  try {
    const feat = Array.isArray(target) ? turf.point([target[1], target[0]]) : target;
    const buffered = turf.buffer(feat, radiusMeters / 1000, { units: 'kilometers' });
    return (buffered as Feature<Polygon | MultiPolygon>) || null;
  } catch {
    return null;
  }
}

export function measureDistanceAndBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): { meters: number; kilometers: number; bearingDeg: number } {
  const from = turf.point([lng1, lat1]);
  const to = turf.point([lng2, lat2]);
  const meters = turf.distance(from, to, { units: 'meters' });
  const bearingDeg = (turf.bearing(from, to) + 360) % 360;
  return {
    meters: Number(meters.toFixed(2)),
    kilometers: Number((meters / 1000).toFixed(4)),
    bearingDeg: Number(bearingDeg.toFixed(1)),
  };
}

export function measurePolygonGeodesic(latLngs: Array<[number, number]>): {
  areaSqm: number;
  areaSqkm: number;
  areaHa: number;
  perimeterMeters: number;
  polygon: Feature<Polygon> | null;
} {
  if (latLngs.length < 3) {
    return { areaSqm: 0, areaSqkm: 0, areaHa: 0, perimeterMeters: 0, polygon: null };
  }
  const ring = latLngs.map(([lat, lng]) => [lng, lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([...first]);
  }
  try {
    const polygon = turf.polygon([ring]);
    const areaSqm = Number(turf.area(polygon).toFixed(2));
    const line = turf.polygonToLine(polygon);
    const perimeterMeters = Number((turf.length(line, { units: 'meters' }) || 0).toFixed(2));
    return {
      areaSqm,
      areaSqkm: Number((areaSqm / 1_000_000).toFixed(4)),
      areaHa: Number((areaSqm / 10_000).toFixed(4)),
      perimeterMeters,
      polygon,
    };
  } catch {
    return { areaSqm: 0, areaSqkm: 0, areaHa: 0, perimeterMeters: 0, polygon: null };
  }
}

export function findContainingRegion(
  lat: number,
  lng: number,
  boundaryFeatures: GisFeature[]
): GisFeature | null {
  const pt = turf.point([lng, lat]);
  for (const ft of boundaryFeatures) {
    if (ft.geometry.type !== 'Polygon' && ft.geometry.type !== 'MultiPolygon') continue;
    try {
      if (turf.booleanPointInPolygon(pt, ft as Feature<Polygon | MultiPolygon>)) {
        return ft;
      }
    } catch {
      // ignore invalid geometry
    }
  }
  return null;
}

export function findFacilitiesWithinBuffer(
  bufferPolygon: Feature<Polygon | MultiPolygon>,
  facilities: PublicFacility[]
): Array<PublicFacility & { distanceMeters: number }> {
  const center = turf.centroid(bufferPolygon);
  const results: Array<PublicFacility & { distanceMeters: number }> = [];

  for (const fac of facilities) {
    const pt = turf.point([fac.longitude, fac.latitude]);
    try {
      if (turf.booleanPointInPolygon(pt, bufferPolygon)) {
        const dist = turf.distance(center, pt, { units: 'meters' });
        results.push({ ...fac, distanceMeters: Number(dist.toFixed(1)) });
      }
    } catch {
      // skip
    }
  }

  return results.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export function findProximityFacilities(
  originLat: number,
  originLng: number,
  facilities: PublicFacility[],
  maxDistanceMeters: number,
  categoryFilter: string = 'Semua'
): Array<PublicFacility & { distanceMeters: number }> {
  const origin = turf.point([originLng, originLat]);
  const results: Array<PublicFacility & { distanceMeters: number }> = [];

  for (const fac of facilities) {
    if (categoryFilter !== 'Semua' && fac.category !== categoryFilter) continue;
    const pt = turf.point([fac.longitude, fac.latitude]);
    const dist = turf.distance(origin, pt, { units: 'meters' });
    if (dist <= maxDistanceMeters) {
      results.push({ ...fac, distanceMeters: Number(dist.toFixed(1)) });
    }
  }

  return results.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

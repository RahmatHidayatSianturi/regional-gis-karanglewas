import fs from 'node:fs';
import path from 'node:path';

const QGIS_LAYERS_DIR = 'c:/Bintang/qgis2web_2026_12_15-13_10_12_506221/layers';
const OUT_DIR = 'c:/Bintang/public/data';

const EARTH_RADIUS = 6378137;
const RAD = Math.PI / 180;

function ringArea(coords) {
  let total = 0;
  if (!coords || coords.length < 3) return 0;
  const len = coords.length;
  for (let i = 0; i < len; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % len];
    const p3 = coords[(i + 2) % len];
    const lowerIndex = i;
    const middleIndex = (i + 1) % len;
    const upperIndex = (i + 2) % len;
    const x1 = coords[lowerIndex][0] * RAD;
    const x3 = coords[upperIndex][0] * RAD;
    const y2 = coords[middleIndex][1] * RAD;
    total += (x3 - x1) * Math.sin(y2);
  }
  return Math.abs((total * EARTH_RADIUS * EARTH_RADIUS) / 2);
}

function polygonArea(rings) {
  if (!rings || rings.length === 0) return 0;
  let area = ringArea(rings[0]);
  for (let i = 1; i < rings.length; i++) {
    area -= ringArea(rings[i]);
  }
  return Math.max(0, area);
}

function haversineDistance(a, b) {
  const dLat = (b[1] - a[1]) * RAD;
  const dLon = (b[0] - a[0]) * RAD;
  const lat1 = a[1] * RAD;
  const lat2 = b[1] * RAD;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * EARTH_RADIUS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function ringPerimeter(coords) {
  let perim = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    perim += haversineDistance(coords[i], coords[i + 1]);
  }
  if (
    coords.length > 2 &&
    (coords[0][0] !== coords[coords.length - 1][0] ||
      coords[0][1] !== coords[coords.length - 1][1])
  ) {
    perim += haversineDistance(coords[coords.length - 1], coords[0]);
  }
  return perim;
}

function geometryStats(geometry) {
  let area = 0;
  let perimeter = 0;
  let sumLon = 0;
  let sumLat = 0;
  let count = 0;

  const processRing = (ring) => {
    for (let i = 0; i < ring.length - 1; i++) {
      sumLon += ring[i][0];
      sumLat += ring[i][1];
      count++;
    }
  };

  if (geometry.type === 'Polygon') {
    area = polygonArea(geometry.coordinates);
    perimeter = ringPerimeter(geometry.coordinates[0] || []);
    processRing(geometry.coordinates[0] || []);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      area += polygonArea(poly);
      perimeter += ringPerimeter(poly[0] || []);
      processRing(poly[0] || []);
    }
  }

  return {
    area_sqm: Number(area.toFixed(2)),
    area_ha: Number((area / 10000).toFixed(4)),
    perimeter_m: Number(perimeter.toFixed(2)),
    centroid_lat: count > 0 ? Number((sumLat / count).toFixed(6)) : 0,
    centroid_lng: count > 0 ? Number((sumLon / count).toFixed(6)) : 0,
  };
}

function readQgisJsLayer(filename) {
  const raw = fs.readFileSync(path.join(QGIS_LAYERS_DIR, filename), 'utf8');
  const idx = raw.indexOf('=');
  const jsonText = raw.slice(idx + 1).trim().replace(/;$/, '');
  return JSON.parse(jsonText);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Administrative boundaries
const boundaryFiles = [
  { src: 'KecamatanBaturraden_1.js', out: 'kecamatan_baturraden.geojson', layerId: 'kecamatan-baturraden' },
  { src: 'KelurahanPandak_2.js', out: 'kelurahan_pandak.geojson', layerId: 'kelurahan-pandak' },
  { src: 'KelurahanKebumen_3.js', out: 'kelurahan_kebumen.geojson', layerId: 'kelurahan-kebumen' },
  { src: 'KelurahanPamijen_4.js', out: 'kelurahan_pamijen.geojson', layerId: 'kelurahan-pamijen' },
  { src: 'KelurahanRempoah_5.js', out: 'kelurahan_rempoah.geojson', layerId: 'kelurahan-rempoah' },
];

const villageCentroids = {};

for (const b of boundaryFiles) {
  const fc = readQgisJsLayer(b.src);
  const enrichedFeatures = fc.features.map((ft, idx) => {
    const stats = geometryStats(ft.geometry);
    const kelName = ft.properties.kel_desa || ft.properties.ori_name || `Area ${idx + 1}`;
    if (b.layerId === 'kecamatan-baturraden') {
      villageCentroids[kelName] = { lat: stats.centroid_lat, lng: stats.centroid_lng, kode_kd: ft.properties.kode_kd };
    }
    return {
      type: 'Feature',
      id: `${b.layerId}-${ft.properties.kode_kd || idx + 1}`,
      properties: {
        ...ft.properties,
        feature_id: `${b.layerId}-${ft.properties.kode_kd || idx + 1}`,
        layer_id: b.layerId,
        category: 'Administrative Boundary',
        data_source: 'Verified QGIS Data',
        ...stats,
      },
      geometry: ft.geometry,
    };
  });

  const outJson = {
    type: 'FeatureCollection',
    name: fc.name,
    features: enrichedFeatures,
  };
  fs.writeFileSync(path.join(OUT_DIR, b.out), JSON.stringify(outJson));
  console.log(`Wrote ${b.out}: ${enrichedFeatures.length} features`);
}

// 2. Building footprint layers (split MultiPolygon into individual Polygon features)
const buildingFiles = [
  { src: 'PolygonKelKebumen_6.js', out: 'buildings_kebumen.geojson', layerId: 'buildings-kebumen', prefix: 'KBM', village: 'Kebumen' },
  { src: 'PolygonKelRempoah_7.js', out: 'buildings_rempoah.geojson', layerId: 'buildings-rempoah', prefix: 'RMP', village: 'Rempoah' },
  { src: 'PolygonKelPandak_8.js', out: 'buildings_pandak.geojson', layerId: 'buildings-pandak', prefix: 'PND', village: 'Pandak' },
  { src: 'PolygonKelPamijen_9.js', out: 'buildings_pamijen.geojson', layerId: 'buildings-pamijen', prefix: 'PMJ', village: 'Pamijen' },
];

for (const bf of buildingFiles) {
  const fc = readQgisJsLayer(bf.src);
  const outFeatures = [];
  let seq = 1;

  for (const ft of fc.features) {
    const polys =
      ft.geometry.type === 'MultiPolygon'
        ? ft.geometry.coordinates
        : ft.geometry.type === 'Polygon'
        ? [ft.geometry.coordinates]
        : [];

    for (const polyCoords of polys) {
      const polyGeom = { type: 'Polygon', coordinates: polyCoords };
      const stats = geometryStats(polyGeom);
      const code = `${bf.prefix}-${String(seq).padStart(4, '0')}`;
      let sizeClass = 'Medium (100–250 m²)';
      if (stats.area_sqm < 100) sizeClass = 'Small (<100 m²)';
      else if (stats.area_sqm > 250) sizeClass = 'Large (>250 m²)';

      outFeatures.push({
        type: 'Feature',
        id: code,
        properties: {
          fid: ft.properties.fid,
          structure_id: code,
          feature_id: code,
          layer_id: bf.layerId,
          kode_kec: ft.properties.kode_kec,
          kode_kd: ft.properties.kode_kd,
          kode_kk: ft.properties.kode_kk,
          kode_pro: ft.properties.kode_pro,
          kecamata: ft.properties.kecamata,
          kel_desa: ft.properties.kel_desa || bf.village,
          kab_kota: ft.properties.kab_kota,
          provinsi: ft.properties.provinsi,
          jenis_kd: ft.properties.jenis_kd,
          nama: `Structure ${code}`,
          ori_name: ft.properties.ori_name,
          category: 'Building Footprint',
          size_class: sizeClass,
          label: `Structure ${code} — Desa ${bf.village}, Kec. Baturraden`,
          data_source: 'Verified QGIS Data',
          ...stats,
        },
        geometry: polyGeom,
      });
      seq++;
    }
  }

  const outJson = {
    type: 'FeatureCollection',
    name: fc.name,
    features: outFeatures,
  };
  fs.writeFileSync(path.join(OUT_DIR, bf.out), JSON.stringify(outJson));
  console.log(`Wrote ${bf.out}: ${outFeatures.length} individual building polygons`);
}

// 3. Clearly labeled Sample Reference Data (Civic Facilities & Monitoring Nodes anchored on real village coordinates)
const samplePoints = [
  { id: 'SMP-001', nama: 'Baturraden District Command Center', kel_desa: 'Rempoah', type: 'Government Hub', status: 'Active', coords: [109.2289, -7.3492] },
  { id: 'SMP-002', nama: 'Rempoah Public Health Post (Puskesmas)', kel_desa: 'Rempoah', type: 'Health Facility', status: 'Active', coords: [109.2314, -7.3518] },
  { id: 'SMP-003', nama: 'Kebumen Village Service Hall', kel_desa: 'Kebumen', type: 'Government Hub', status: 'Active', coords: [109.2269, -7.3652] },
  { id: 'SMP-004', nama: 'Kebumen Irrigation Monitoring Node', kel_desa: 'Kebumen', type: 'Hydro Sensor', status: 'Online', coords: [109.2248, -7.3712] },
  { id: 'SMP-005', nama: 'Pandak Community Civic Center', kel_desa: 'Pandak', type: 'Government Hub', status: 'Active', coords: [109.2406, -7.3768] },
  { id: 'SMP-006', nama: 'Pandak Emergency Relay Tower', kel_desa: 'Pandak', type: 'Telecom Node', status: 'Online', coords: [109.2428, -7.3795] },
  { id: 'SMP-007', nama: 'Pamijen Village Administration Office', kel_desa: 'Pamijen', type: 'Government Hub', status: 'Active', coords: [109.2361, -7.3621] },
  { id: 'SMP-008', nama: 'Pamijen School Zone Marker', kel_desa: 'Pamijen', type: 'Education Facility', status: 'Active', coords: [109.2348, -7.3685] },
  { id: 'SMP-009', nama: 'Ketenger Highland Weather Station', kel_desa: 'Ketenger', type: 'Weather Sensor', status: 'Online', coords: [109.2245, -7.3095] },
  { id: 'SMP-010', nama: 'Karangmangu Tourism Gateway', kel_desa: 'Karangmangu', type: 'Public Facility', status: 'Active', coords: [109.2292, -7.3145] },
  { id: 'SMP-011', nama: 'Karang Tengah Micro-Grid Station', kel_desa: 'Karang Tengah', type: 'Utility Node', status: 'Online', coords: [109.2275, -7.3442] },
  { id: 'SMP-012', nama: 'Kemutug Lor Slope Sensor #4', kel_desa: 'Kemutug Lor', type: 'Geo Sensor', status: 'Warning', coords: [109.2495, -7.3265] },
  { id: 'SMP-013', nama: 'Kemutug Kidul Agricultural Station', kel_desa: 'Kemutug Kidul', type: 'Public Facility', status: 'Active', coords: [109.2385, -7.3478] },
  { id: 'SMP-014', nama: 'Karangsalam Lor Eco-Park Post', kel_desa: 'Karangsalam Lor', type: 'Public Facility', status: 'Active', coords: [109.2392, -7.3235] },
  { id: 'SMP-015', nama: 'Kutasari Water Distribution Hub', kel_desa: 'Kutasari', type: 'Utility Node', status: 'Online', coords: [109.2175, -7.3695] },
  { id: 'SMP-016', nama: 'Purwosari Southern Transit Point', kel_desa: 'Purwosari', type: 'Public Facility', status: 'Active', coords: [109.2225, -7.3812] },
];

const sampleCollection = {
  type: 'FeatureCollection',
  name: 'sample_civic_pois',
  features: samplePoints.map((pt) => {
    const vc = villageCentroids[pt.kel_desa];
    const lng = vc ? Number(((pt.coords[0] + vc.lng) / 2).toFixed(6)) : pt.coords[0];
    const lat = vc ? Number(((pt.coords[1] + vc.lat) / 2).toFixed(6)) : pt.coords[1];
    return {
      type: 'Feature',
      id: pt.id,
      properties: {
        feature_id: pt.id,
        layer_id: 'sample-civic-pois',
        nama: pt.nama,
        kel_desa: pt.kel_desa,
        kode_kd: vc?.kode_kd || '33.02.22',
        kecamata: 'Baturraden',
        kab_kota: 'Banyumas',
        provinsi: 'Jawa Tengah',
        category: pt.type,
        status: pt.status,
        area_sqm: 0,
        area_ha: 0,
        perimeter_m: 0,
        centroid_lat: lat,
        centroid_lng: lng,
        label: `${pt.nama} (${pt.kel_desa}) [Sample Reference]`,
        data_source: 'Sample Reference Data',
      },
      geometry: {
        type: 'Point',
        coordinates: [lng, lat],
      },
    };
  }),
};

fs.writeFileSync(path.join(OUT_DIR, 'sample_civic_pois.geojson'), JSON.stringify(sampleCollection, null, 2));
console.log(`Wrote sample_civic_pois.geojson: ${sampleCollection.features.length} sample point features`);

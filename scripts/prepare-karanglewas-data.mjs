import fs from 'node:fs';
import path from 'node:path';
import * as turf from '@turf/turf';

const QGIS_LAYERS_DIR =
  'd:/SI24C/SEMESTER 5/GEOGRAFI SISTEM INFORMASI/QGIS WEB/qgis2web_2026_12_29-18_00_00_359185/layers';
const OUT_DIR = 'c:/Bintang/public/data';

fs.mkdirSync(OUT_DIR, { recursive: true });

function readQgisJs(filename) {
  const raw = fs.readFileSync(path.join(QGIS_LAYERS_DIR, filename), 'utf8');
  const eq = raw.indexOf('=');
  const jsonText = raw.slice(eq + 1).trim().replace(/;$/, '');
  return JSON.parse(jsonText);
}

function enrichPolygonStats(feature) {
  const areaSqm = Number(turf.area(feature).toFixed(2));
  const line = turf.polygonToLine(feature);
  const perimM = Number((turf.length(line, { units: 'meters' }) || 0).toFixed(2));
  const c = turf.centroid(feature);
  return {
    area_sqm: areaSqm,
    area_ha: Number((areaSqm / 10000).toFixed(4)),
    area_sqkm: Number((areaSqm / 1_000_000).toFixed(4)),
    perimeter_m: perimM,
    centroid_lng: Number(c.geometry.coordinates[0].toFixed(6)),
    centroid_lat: Number(c.geometry.coordinates[1].toFixed(6)),
  };
}

// 1. Batas Terluar Kecamatan Karanglewas (MultiPolygon garis merah di QGIS)
{
  const fc = readQgisJs('KecamatanKaranglewasKECAMATAN_PL_1.js');
  const outFeatures = fc.features.map((feat, idx) => {
    const stats = enrichPolygonStats(feat);
    return {
      type: 'Feature',
      id: `KEC-${feat.properties.kode_kec || idx + 1}`,
      properties: {
        ...feat.properties,
        feature_id: `KEC-${feat.properties.kode_kec || idx + 1}`,
        layer_id: 'batas-kecamatan-outer',
        nama: feat.properties.nama || 'Kecamatan Karanglewas',
        data_source: 'Verified Data',
        ...stats,
      },
      geometry: feat.geometry,
    };
  });
  fs.writeFileSync(
    path.join(OUT_DIR, 'kecamatan_karanglewas_outer.geojson'),
    JSON.stringify({ type: 'FeatureCollection', name: 'kecamatan_karanglewas_outer', features: outFeatures })
  );
  console.log(`Converted kecamatan_karanglewas_outer.geojson: ${outFeatures.length} feature(s)`);
}

// 2. Batas 4 Desa Kecamatan Karanglewas
const villageInputs = [
  { file: 'DesaKediri_7.js', slug: 'kediri' },
  { file: 'DesaPangebatan_12.js', slug: 'pangebatan' },
  { file: 'DesaTamansari_6.js', slug: 'tamansari' },
  { file: 'DesaKaranglewasKidul_8.js', slug: 'karanglewas_kidul' },
];

const karanglewasFeatures = [];
const villagePolygonsByName = {};

for (const v of villageInputs) {
  const fc = readQgisJs(v.file);
  for (const feat of fc.features) {
    const stats = enrichPolygonStats(feat);
    const props = {
      ...feat.properties,
      feature_id: `WIL-${feat.properties.kode_kd}`,
      layer_id: 'batas-administrasi',
      nama: feat.properties.nama || `Desa ${feat.properties.kel_desa}`,
      kel_desa: feat.properties.kel_desa,
      kecamata: 'Karanglewas',
      kab_kota: 'Banyumas',
      provinsi: 'Jawa Tengah',
      level: 'Desa',
      data_source: 'Verified Data',
      ...stats,
    };
    const enriched = {
      type: 'Feature',
      id: props.feature_id,
      properties: props,
      geometry: feat.geometry,
    };
    karanglewasFeatures.push(enriched);
    villagePolygonsByName[feat.properties.kel_desa] = enriched;
  }
}

fs.writeFileSync(
  path.join(OUT_DIR, 'kecamatan_karanglewas.geojson'),
  JSON.stringify({ type: 'FeatureCollection', name: 'kecamatan_karanglewas', features: karanglewasFeatures })
);
console.log(`Converted kecamatan_karanglewas.geojson: ${karanglewasFeatures.length} villages`);

// 3. Poligon Tapak Bangunan 4 Desa
const buildingInputs = [
  { file: 'PolygonDesaKediri_2.js', out: 'buildings_karanglewas_kediri.geojson', desa: 'Kediri', kode: 'KDR' },
  { file: 'PolygonDesaPangebatan_3.js', out: 'buildings_karanglewas_pangebatan.geojson', desa: 'Pangebatan', kode: 'PGB' },
  { file: 'PolygonKaranglewasKidul_4.js', out: 'buildings_karanglewas_kidul.geojson', desa: 'Karanglewas Kidul', kode: 'KLK' },
  { file: 'PolygonTamansari_5.js', out: 'buildings_karanglewas_tamansari.geojson', desa: 'Tamansari', kode: 'TMS' },
];

for (const b of buildingInputs) {
  const fc = readQgisJs(b.file);
  const outFeatures = [];
  let idx = 1;
  for (const feat of fc.features) {
    const polys =
      feat.geometry.type === 'MultiPolygon'
        ? feat.geometry.coordinates
        : [feat.geometry.coordinates];

    for (const coords of polys) {
      const single = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: coords } };
      const stats = enrichPolygonStats(single);
      const sizeClass =
        stats.area_sqm < 100 ? 'Kecil (<100 m²)' : stats.area_sqm <= 250 ? 'Sedang (100–250 m²)' : 'Besar (>250 m²)';
      const fid = `BGN-KL-${b.kode}-${String(idx).padStart(4, '0')}`;
      outFeatures.push({
        type: 'Feature',
        id: fid,
        properties: {
          feature_id: fid,
          layer_id: 'infrastruktur-wilayah',
          nama: `Bangunan ${b.desa} #${idx}`,
          kel_desa: b.desa,
          kode_kd: feat.properties.kode_kd,
          kode_kec: feat.properties.kode_kec,
          kecamata: 'Karanglewas',
          kab_kota: 'Banyumas',
          provinsi: 'Jawa Tengah',
          category: 'Bangunan / Infrastruktur',
          size_class: sizeClass,
          data_source: 'Verified Data',
          ...stats,
        },
        geometry: single.geometry,
      });
      idx++;
    }
  }
  fs.writeFileSync(
    path.join(OUT_DIR, b.out),
    JSON.stringify({ type: 'FeatureCollection', name: b.out.replace('.geojson', ''), features: outFeatures })
  );
  console.log(`Converted ${b.out}: ${outFeatures.length} building polygons`);
}

// 4. Jaringan Jalan (6 layer jalan dari QGIS)
const roadInputs = [
  { file: 'Jaringan_Jalan_Desa_16.js', level: 'Jalan Desa', desaDefault: 'Pangebatan' },
  { file: 'JalanRW_15.js', level: 'Jalan RW', desaDefault: 'Pangebatan' },
  { file: 'JalanRT_14.js', level: 'Jalan RT', desaDefault: 'Pangebatan' },
  { file: 'JalanTamansari_9.js', level: 'Jalan Utama/OSM', desaDefault: 'Tamansari' },
  { file: 'JalanKediri_10.js', level: 'Jalan Utama/OSM', desaDefault: 'Kediri' },
  { file: 'JalanKaranglewasKidul_11.js', level: 'Jalan Utama/OSM', desaDefault: 'Karanglewas Kidul' },
];

const roadFeatures = [];
let roadIdx = 1;
for (const r of roadInputs) {
  const fc = readQgisJs(r.file);
  for (const feat of fc.features) {
    if (!feat.geometry) continue;
    const p = feat.properties || {};
    const lengthM = Number((turf.length(feat, { units: 'meters' }) || 0).toFixed(1));
    const c = turf.centroid(feat).geometry.coordinates;
    const nama = String(
      p.Nama_Jalan || p.NamaJalan || p.name || p.alt_name || p.highway || `${r.level} #${roadIdx}`
    );
    const fid = `JLN-${String(roadIdx).padStart(4, '0')}`;
    roadFeatures.push({
      type: 'Feature',
      id: fid,
      properties: {
        feature_id: fid,
        layer_id: 'jaringan-jalan',
        nama,
        road_level: r.level,
        kel_desa: r.desaDefault,
        kecamata: 'Karanglewas',
        kab_kota: 'Banyumas',
        provinsi: 'Jawa Tengah',
        jenis_jalan: String(p.Jenis || p.JenisJalan || p.surface || p.highway || '-'),
        lebar_m: p.Lebar || p.LebarJalan || '-',
        length_m: lengthM,
        centroid_lng: Number(c[0].toFixed(6)),
        centroid_lat: Number(c[1].toFixed(6)),
        data_source: 'Verified Data',
      },
      geometry: feat.geometry,
    });
    roadIdx++;
  }
}

fs.writeFileSync(
  path.join(OUT_DIR, 'jaringan_jalan_karanglewas.geojson'),
  JSON.stringify({ type: 'FeatureCollection', name: 'jaringan_jalan_karanglewas', features: roadFeatures })
);
console.log(`Converted jaringan_jalan_karanglewas.geojson: ${roadFeatures.length} road segments`);

// 5. Sungai (Sungai_13.js)
{
  const fc = readQgisJs('Sungai_13.js');
  const riverFeatures = fc.features.map((feat, idx) => {
    const p = feat.properties || {};
    const lengthM = Number((turf.length(feat, { units: 'meters' }) || 0).toFixed(1));
    const c = turf.centroid(feat).geometry.coordinates;
    const fid = `SNG-${String(idx + 1).padStart(3, '0')}`;
    return {
      type: 'Feature',
      id: fid,
      properties: {
        feature_id: fid,
        layer_id: 'sungai-wilayah',
        nama: String(p.NamaSungai || `Sungai #${idx + 1}`),
        lebar_m: p.Lebar ?? '-',
        kedalaman_m: p.Kedalaman ?? '-',
        length_m: lengthM,
        kecamata: 'Karanglewas',
        kab_kota: 'Banyumas',
        provinsi: 'Jawa Tengah',
        centroid_lng: Number(c[0].toFixed(6)),
        centroid_lat: Number(c[1].toFixed(6)),
        data_source: 'Verified Data',
      },
      geometry: feat.geometry,
    };
  });
  fs.writeFileSync(
    path.join(OUT_DIR, 'sungai_karanglewas.geojson'),
    JSON.stringify({ type: 'FeatureCollection', name: 'sungai_karanglewas', features: riverFeatures })
  );
  console.log(`Converted sungai_karanglewas.geojson: ${riverFeatures.length} river features`);
}

// 6. Titik Fasilitas Asli QGIS (Desa Pangebatan) + Titik Sampel 3 Desa Lain (Kediri, Tamansari, Karanglewas Kidul)
function inferEducationSubcategory(nama) {
  const n = nama.toLowerCase();
  if (n.includes('smp')) return 'SMP';
  if (n.includes('sma')) return 'SMA';
  if (n.includes('smk')) return 'SMK';
  if (n.includes('tk') || n.includes('paud')) return 'PAUD / TK';
  if (n.includes('lpq') || n.includes('tpq')) return 'LPQ / TPQ';
  if (n.includes('mi ')) return 'MI';
  return 'SD';
}

function inferIbadahSubcategory(nama) {
  const n = nama.toLowerCase();
  if (n.includes('masjid')) return 'Masjid';
  if (n.includes('mushola') || n.includes('musala')) return 'Mushola';
  return 'Tempat Ibadah';
}

const qgisPointSpecs = [
  { file: 'LayananPublik_23.js', category: 'Pemerintahan', subFn: () => 'Kantor Desa/Kelurahan', desc: 'Kantor pemerintahan dan pelayanan warga Desa Pangebatan (data QGIS terverifikasi).' },
  { file: 'Kesehatan_24.js', category: 'Kesehatan', subFn: (p) => String(p.Jenis || 'Apotek'), desc: 'Fasilitas kesehatan hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'PointPendidikan_19.js', category: 'Pendidikan', subFn: (p) => inferEducationSubcategory(String(p.Nama || '')), desc: 'Fasilitas pendidikan formal/non-formal hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'Fasilitas_Publik_21.js', category: 'Ruang Publik', subFn: (p) => String(p.Jenis || 'Ruang Publik'), desc: 'Fasilitas ruang publik, olahraga, dan wisata hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'PointIbadah_18.js', category: 'Ibadah', subFn: (p) => inferIbadahSubcategory(String(p.Nama || '')), desc: 'Sarana tempat ibadah hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'Pemakaman_17.js', category: 'Pemakaman', subFn: () => 'Pemakaman Umum', desc: 'Area pemakaman warga hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'Kuliner_20.js', category: 'Kuliner', subFn: (p) => String(p.Jenis || 'Kuliner'), desc: 'Lokasi UMKM kuliner hasil digitasi QGIS di Desa Pangebatan.' },
  { file: 'PerdaganganDanNiaga_22.js', category: 'Perdagangan & Niaga', subFn: (p) => String(p.Jenis || 'Niaga'), desc: 'Titik usaha perdagangan, toko, dan jasa warga hasil digitasi QGIS di Desa Pangebatan.' },
];

const allFacilityFeatures = [];
let facIdx = 1;
const pangebatanKode = villagePolygonsByName['Pangebatan']?.properties?.kode_kd || '33.02.18.2002';

for (const spec of qgisPointSpecs) {
  const fc = readQgisJs(spec.file);
  for (const feat of fc.features) {
    if (!feat.geometry || feat.geometry.type !== 'Point') continue;
    const p = feat.properties || {};
    const [lng, lat] = feat.geometry.coordinates;
    const nama = String(p.Nama || `${spec.category} #${facIdx}`).trim();
    const rawAlamat = String(p.Alamat || 'Desa Pangebatan').trim();
    const alamat = rawAlamat.toLowerCase().includes('pangebatan')
      ? `${rawAlamat}, Kec. Karanglewas`
      : `${rawAlamat}, Desa Pangebatan, Kec. Karanglewas`;
    const fid = `FAS-QGIS-${String(facIdx).padStart(3, '0')}`;
    allFacilityFeatures.push({
      type: 'Feature',
      id: fid,
      properties: {
        feature_id: fid,
        layer_id: `fasilitas-${spec.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        nama,
        category: spec.category,
        subcategory: spec.subFn(p),
        alamat,
        provinsi: 'Jawa Tengah',
        kab_kota: 'Banyumas',
        kecamata: 'Karanglewas',
        kel_desa: 'Pangebatan',
        kode_kd: pangebatanKode,
        kode_kec: '33.02.18',
        status: 'Aktif',
        data_source: 'Verified Data',
        deskripsi: spec.desc,
        jam_operasional: spec.category === 'Pemerintahan' ? 'Senin–Jumat, 08.00–15.30 WIB' : 'Sesuai Jam Operasional',
        kapasitas: 'Terverifikasi Digitasi QGIS',
        centroid_lat: Number(lat.toFixed(6)),
        centroid_lng: Number(lng.toFixed(6)),
        area_sqm: 0,
        area_ha: 0,
        perimeter_m: 0,
        label: `${nama} (Pangebatan, Kec. Karanglewas)`,
      },
      geometry: {
        type: 'Point',
        coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
      },
    });
    facIdx++;
  }
}

// Helper for placing Sample Data points cleanly inside Kediri, Tamansari, and Karanglewas Kidul
const usedSampleCoords = [];
function pointInsideVillage(villageName, dLng = 0, dLat = 0) {
  const poly = villagePolygonsByName[villageName];
  if (!poly) throw new Error(`Unknown village: ${villageName}`);
  const c = turf.centroid(poly).geometry.coordinates;
  const pof = turf.pointOnFeature(poly).geometry.coordinates;
  const candidate = [Number((c[0] + dLng).toFixed(6)), Number((c[1] + dLat).toFixed(6))];
  if (
    turf.booleanPointInPolygon(turf.point(candidate), poly) &&
    !usedSampleCoords.some((u) => Math.hypot(u[0] - candidate[0], u[1] - candidate[1]) < 0.0008)
  ) {
    usedSampleCoords.push(candidate);
    return candidate;
  }

  for (const anchor of [c, pof]) {
    for (let r = 0.0009; r <= 0.007; r += 0.0007) {
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = (deg * Math.PI) / 180;
        const cand = [
          Number((anchor[0] + r * Math.cos(rad)).toFixed(6)),
          Number((anchor[1] + r * Math.sin(rad)).toFixed(6)),
        ];
        if (
          turf.booleanPointInPolygon(turf.point(cand), poly) &&
          !usedSampleCoords.some((u) => Math.hypot(u[0] - cand[0], u[1] - cand[1]) < 0.0008)
        ) {
          usedSampleCoords.push(cand);
          return cand;
        }
      }
    }
  }
  return [Number(pof[0].toFixed(6)), Number(pof[1].toFixed(6))];
}

// Sample Data points for the 3 villages awaiting QGIS point digitization
const sampleSpecsOther3Villages = [
  // Desa Kediri (9 sample points)
  { nama: 'Poskesdes & Bidan Desa Kediri (Sampel)', category: 'Kesehatan', subcategory: 'Puskesmas', desa: 'Kediri', dLng: 0.0012, dLat: -0.0008, alamat: 'Komplek Jl. Raya Kediri No. 06, Kec. Karanglewas', deskripsi: 'Unit layanan kesehatan dasar warga Desa Kediri (titik sampel sebelum digitasi QGIS).' },
  { nama: 'Posyandu Dusun Karangblimbing (Sampel)', category: 'Kesehatan', subcategory: 'Klinik', desa: 'Kediri', dLng: -0.0018, dLat: 0.0011, alamat: 'Dusun Karangblimbing RT 2 RW 3, Desa Kediri', deskripsi: 'Pos pelayanan terpadu Dusun Karangblimbing (titik sampel).' },
  { nama: 'SD Negeri 1 Kediri (Sampel)', category: 'Pendidikan', subcategory: 'SD', desa: 'Kediri', dLng: 0.0004, dLat: 0.0015, alamat: 'Desa Kediri, Kec. Karanglewas', deskripsi: 'Sekolah dasar negeri terdaftar pada portal Desa Kediri (titik sampel).' },
  { nama: 'SD Negeri 2 Kediri (Sampel)', category: 'Pendidikan', subcategory: 'SD', desa: 'Kediri', dLng: -0.0014, dLat: -0.0006, alamat: 'Desa Kediri, Kec. Karanglewas', deskripsi: 'Sekolah dasar negeri Desa Kediri (titik sampel).' },
  { nama: 'SD Negeri Danasri & TK Pertiwi (Sampel)', category: 'Pendidikan', subcategory: 'SD', desa: 'Kediri', dLng: 0.0019, dLat: -0.0012, alamat: 'Dusun Danasri, Desa Kediri', deskripsi: 'Unit pendidikan Dusun Danasri (titik sampel).' },
  { nama: 'Balai Desa Kediri (Sampel)', category: 'Pemerintahan', subcategory: 'Kantor Desa/Kelurahan', desa: 'Kediri', dLng: -0.0005, dLat: -0.0004, alamat: 'Jl. Raya Kediri No. 06, Kec. Karanglewas', deskripsi: 'Kantor Pemerintah Desa Kediri (Kades: Kusto, Sekdes: Edi Hastomo, S.E.). Titik sampel.' },
  { nama: 'Halte Angkutan Desa Kediri (Sampel)', category: 'Transportasi', subcategory: 'Halte Bus', desa: 'Kediri', dLng: 0.0022, dLat: 0.0002, alamat: 'Jl. Raya Kediri, Kec. Karanglewas', deskripsi: 'Titik angkutan perdesaan Desa Kediri (titik sampel).' },
  { nama: 'Lapangan Desa Kediri (Sampel)', category: 'Ruang Publik', subcategory: 'Lapangan Olahraga', desa: 'Kediri', dLng: -0.0021, dLat: -0.0014, alamat: 'Desa Kediri, Kec. Karanglewas', deskripsi: 'Lapangan olahraga Desa Kediri (titik sampel).' },
  { nama: 'Posko Satlinmas Desa Kediri (Sampel)', category: 'Darurat', subcategory: 'Posko Bencana', desa: 'Kediri', dLng: 0.0008, dLat: 0.0009, alamat: 'Komplek Balai Desa Kediri', deskripsi: 'Posko kesiapsiagaan Satlinmas Desa Kediri (titik sampel).' },

  // Desa Tamansari (7 sample points)
  { nama: 'Posyandu & Layanan Kesehatan Tamansari (Sampel)', category: 'Kesehatan', subcategory: 'Puskesmas', desa: 'Tamansari', dLng: 0.0011, dLat: 0.0009, alamat: 'Desa Tamansari, Kec. Karanglewas', deskripsi: 'Pelayanan kesehatan dasar warga Dusun I–III Tamansari (titik sampel).' },
  { nama: 'Klinik Pratama Wilayah Tamansari (Sampel)', category: 'Kesehatan', subcategory: 'Klinik', desa: 'Tamansari', dLng: -0.0016, dLat: -0.0012, alamat: 'Desa Tamansari, Kec. Karanglewas', deskripsi: 'Fasilitas pemeriksaan kesehatan umum Tamansari (titik sampel).' },
  { nama: 'PAUD / TK & SD Tamansari (Sampel)', category: 'Pendidikan', subcategory: 'SD', desa: 'Tamansari', dLng: -0.0011, dLat: 0.0021, alamat: 'Desa Tamansari, Kec. Karanglewas', deskripsi: 'Fasilitas pendidikan dasar Tamansari (titik sampel).' },
  { nama: 'Balai Desa Tamansari (Sampel)', category: 'Pemerintahan', subcategory: 'Kantor Desa/Kelurahan', desa: 'Tamansari', dLng: 0.0003, dLat: 0.0002, alamat: 'Desa Tamansari, Kec. Karanglewas 53161', deskripsi: 'Kantor pelayanan administrasi warga Desa Tamansari (titik sampel).' },
  { nama: 'Simpul Transportasi Tamansari (Sampel)', category: 'Transportasi', subcategory: 'Terminal Bus', desa: 'Tamansari', dLng: 0.0024, dLat: 0.0014, alamat: 'Jalur Utama Desa Tamansari', deskripsi: 'Titik perlintasan angkutan umum Tamansari (titik sampel).' },
  { nama: 'Sentra UMKM Olahan Mocaf Tamansari (Sampel)', category: 'Ruang Publik', subcategory: 'Ruang Komunitas', desa: 'Tamansari', dLng: 0.0008, dLat: -0.0020, alamat: 'Desa Tamansari, Kec. Karanglewas', deskripsi: 'Sentra UMKM olahan mocaf STIBAW & KRIBAW (titik sampel).' },
  { nama: 'Posko Tanggap Darurat Suntela Tamansari (Sampel)', category: 'Darurat', subcategory: 'Pusat Tanggap Darurat', desa: 'Tamansari', dLng: -0.0022, dLat: 0.0007, alamat: 'Desa Tamansari, Kec. Karanglewas', deskripsi: 'Posko perlindungan sosial Suntela Protect (titik sampel).' },

  // Desa Karanglewas Kidul (6 sample points)
  { nama: 'Posyandu & Layanan Kesehatan Kidul (Sampel)', category: 'Kesehatan', subcategory: 'Puskesmas', desa: 'Karanglewas Kidul', dLng: 0.0010, dLat: -0.0006, alamat: 'Desa Karanglewas Kidul, Kec. Karanglewas', deskripsi: 'Layanan kesehatan primer warga Karanglewas Kidul (titik sampel).' },
  { nama: 'Sekolah Dasar Wilayah Karanglewas Kidul (Sampel)', category: 'Pendidikan', subcategory: 'SD', desa: 'Karanglewas Kidul', dLng: -0.0014, dLat: 0.0009, alamat: 'Desa Karanglewas Kidul, Kec. Karanglewas', deskripsi: 'Lembaga pendidikan dasar Karanglewas Kidul (titik sampel).' },
  { nama: 'Balai Desa Karanglewas Kidul (Sampel)', category: 'Pemerintahan', subcategory: 'Kantor Desa/Kelurahan', desa: 'Karanglewas Kidul', dLng: 0.0001, dLat: 0.0003, alamat: 'Desa Karanglewas Kidul, Kec. Karanglewas 53161', deskripsi: 'Kantor Pemerintah Desa Karanglewas Kidul (Sekdes: Slamet Mubarok). Titik sampel.' },
  { nama: 'Simpul Transportasi Karanglewas Kidul (Sampel)', category: 'Transportasi', subcategory: 'Simpul Transportasi', desa: 'Karanglewas Kidul', dLng: 0.0019, dLat: 0.0011, alamat: 'Koridor Timur Karanglewas Kidul', deskripsi: 'Titik mobilitas warga menuju Purwokerto Barat (titik sampel).' },
  { nama: 'Lapangan & Ruang Warga Karanglewas Kidul (Sampel)', category: 'Ruang Publik', subcategory: 'Lapangan Olahraga', desa: 'Karanglewas Kidul', dLng: -0.0011, dLat: -0.0011, alamat: 'Desa Karanglewas Kidul, Kec. Karanglewas', deskripsi: 'Ruang terbuka warga Karanglewas Kidul (titik sampel).' },
  { nama: 'Posko Keamanan & Tanggap Darurat Kidul (Sampel)', category: 'Darurat', subcategory: 'Posko Bencana', desa: 'Karanglewas Kidul', dLng: 0.0021, dLat: -0.0008, alamat: 'Desa Karanglewas Kidul, Kec. Karanglewas', deskripsi: 'Posko keamanan & tanggap darurat desa (titik sampel).' },
];

for (const spec of sampleSpecsOther3Villages) {
  const [lng, lat] = pointInsideVillage(spec.desa, spec.dLng, spec.dLat);
  const poly = villagePolygonsByName[spec.desa];
  const fid = `FAS-SMP-${String(facIdx).padStart(3, '0')}`;
  allFacilityFeatures.push({
    type: 'Feature',
    id: fid,
    properties: {
      feature_id: fid,
      layer_id: `fasilitas-${spec.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      nama: spec.nama,
      category: spec.category,
      subcategory: spec.subcategory,
      alamat: spec.alamat,
      provinsi: 'Jawa Tengah',
      kab_kota: 'Banyumas',
      kecamata: 'Karanglewas',
      kel_desa: spec.desa,
      kode_kd: poly?.properties?.kode_kd || '',
      kode_kec: poly?.properties?.kode_kec || '33.02.18',
      status: 'Aktif',
      data_source: 'Sample Data',
      deskripsi: spec.deskripsi,
      jam_operasional: spec.category === 'Darurat' ? '24 Jam' : '08.00 - 15.30 WIB',
      kapasitas: 'Titik Sampel',
      centroid_lat: lat,
      centroid_lng: lng,
      area_sqm: 0,
      area_ha: 0,
      perimeter_m: 0,
      label: `${spec.nama} (${spec.desa}, Kec. Karanglewas)`,
    },
    geometry: {
      type: 'Point',
      coordinates: [lng, lat],
    },
  });
  facIdx++;
}

fs.writeFileSync(
  path.join(OUT_DIR, 'fasilitas_publik_sample.geojson'),
  JSON.stringify({ type: 'FeatureCollection', name: 'fasilitas_publik_sample', features: allFacilityFeatures }, null, 2)
);

console.log(`Generated fasilitas_publik_sample.geojson: ${allFacilityFeatures.length} total points (134 QGIS Verified in Pangebatan + 22 Sample in other 3 villages).`);

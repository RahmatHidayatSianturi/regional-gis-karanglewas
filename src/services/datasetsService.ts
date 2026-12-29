import Papa from 'papaparse';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type {
  FacilityCategory,
  GisFeature,
  PublicFacility,
  RegionalUnitSummary,
} from '@/types/gis';
import { computeFeatureGeometryStats, formatNumber } from '@/utils/spatial';

const SUPPORTED_GEOMETRY_TYPES = new Set([
  'Point',
  'LineString',
  'Polygon',
  'MultiPoint',
  'MultiLineString',
  'MultiPolygon',
]);

export interface ParsedCsvPreview {
  headers: string[];
  rows: Record<string, string>[];
  detectedLatCol: string;
  detectedLngCol: string;
  detectedNameCol: string;
  detectedAddressCol: string;
}

export interface ValidatedGeoJsonResult {
  features: GisFeature[];
  geometryTypes: string[];
  warnings: string[];
}

export function validateAndNormalizeGeoJson(
  rawText: string,
  layerId: string,
  defaultCategory: string
): ValidatedGeoJsonResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Format JSON tidak valid. Pastikan file merupakan GeoJSON yang sah.');
  }

  const obj = parsed as {
    type?: string;
    features?: unknown[];
    geometry?: Geometry;
  };
  let rawFeatures: Feature<Geometry, Record<string, unknown>>[] = [];

  if (obj?.type === 'FeatureCollection' && Array.isArray(obj.features)) {
    rawFeatures = obj.features as Feature<Geometry, Record<string, unknown>>[];
  } else if (obj?.type === 'Feature' && obj.geometry) {
    rawFeatures = [obj as unknown as Feature<Geometry, Record<string, unknown>>];
  } else {
    throw new Error('Struktur GeoJSON harus berupa FeatureCollection atau Feature.');
  }

  const features: GisFeature[] = [];
  const geomSet = new Set<string>();
  const warnings: string[] = [];

  rawFeatures.forEach((f, idx) => {
    if (!f || !f.geometry || !SUPPORTED_GEOMETRY_TYPES.has(f.geometry.type)) {
      warnings.push(`Fitur #${idx + 1} dilewati karena geometri tidak didukung atau kosong.`);
      return;
    }

    geomSet.add(f.geometry.type);
    const props = (f.properties || {}) as Record<string, unknown>;
    const stats = computeFeatureGeometryStats(f);
    const fid = String(props.feature_id || props.id || props.fid || `${layerId}-${idx + 1}`);
    const nama = String(
      props.nama || props.name || props.Name || props.title || props.kel_desa || `Fitur #${idx + 1}`
    );

    features.push({
      type: 'Feature',
      id: fid,
      geometry: f.geometry,
      properties: {
        ...props,
        feature_id: fid,
        layer_id: layerId,
        nama,
        category: String(props.category || props.kategori || defaultCategory),
        kel_desa: String(props.kel_desa || props.desa || '-'),
        kecamata: String(props.kecamata || props.kecamatan || '-'),
        kab_kota: String(props.kab_kota || 'Banyumas'),
        provinsi: String(props.provinsi || 'Jawa Tengah'),
        data_source: 'Imported Data',
        ...stats,
      },
    });
  });

  if (features.length === 0) {
    throw new Error('Tidak ditemukan fitur geometri valid (Point/LineString/Polygon/Multi*) di file GeoJSON.');
  }

  return {
    features,
    geometryTypes: Array.from(geomSet),
    warnings,
  };
}

export function parseCsvForPreview(csvText: string): ParsedCsvPreview {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error(`Gagal membaca CSV: ${result.errors[0].message}`);
  }

  const headers = result.meta.fields || [];
  if (headers.length < 2) {
    throw new Error('CSV harus memiliki minimal 2 kolom termasuk Lintang (Latitude) dan Bujur (Longitude).');
  }

  const findCol = (patterns: string[]) =>
    headers.find((h) => patterns.some((p) => h.toLowerCase().includes(p))) || '';

  return {
    headers,
    rows: result.data,
    detectedLatCol: findCol(['latitude', 'lat', 'lintang', 'y']),
    detectedLngCol: findCol(['longitude', 'lon', 'lng', 'bujur', 'x']),
    detectedNameCol: findCol(['nama', 'name', 'title', 'fasilitas', 'label']) || headers[0],
    detectedAddressCol: findCol(['alamat', 'address', 'lokasi', 'desa', 'wilayah']) || '',
  };
}

export function convertCsvRowsToFeatures(
  rows: Record<string, string>[],
  mapping: {
    latCol: string;
    lngCol: string;
    nameCol: string;
    addressCol?: string;
    category: FacilityCategory | string;
    layerId: string;
  }
): { features: GisFeature[]; invalidRows: number } {
  const features: GisFeature[] = [];
  let invalidRows = 0;

  rows.forEach((row, idx) => {
    const lat = parseFloat(String(row[mapping.latCol] || '').replace(',', '.'));
    const lng = parseFloat(String(row[mapping.lngCol] || '').replace(',', '.'));

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      invalidRows++;
      return;
    }

    const nama = String(row[mapping.nameCol] || `Titik Impor #${idx + 1}`).trim();
    const alamat = mapping.addressCol ? String(row[mapping.addressCol] || '-').trim() : '-';
    const fid = `${mapping.layerId}-${idx + 1}`;

    features.push({
      type: 'Feature',
      id: fid,
      geometry: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      properties: {
        ...row,
        feature_id: fid,
        layer_id: mapping.layerId,
        nama,
        alamat,
        category: mapping.category,
        kel_desa: String(row.kel_desa || row.desa || '-'),
        kecamata: String(row.kecamata || row.kecamatan || '-'),
        kab_kota: String(row.kab_kota || 'Banyumas'),
        provinsi: String(row.provinsi || 'Jawa Tengah'),
        data_source: 'Imported Data',
        centroid_lat: Number(lat.toFixed(6)),
        centroid_lng: Number(lng.toFixed(6)),
        area_sqm: 0,
        area_ha: 0,
        perimeter_m: 0,
      },
    });
  });

  if (features.length === 0) {
    throw new Error('Tidak ada baris dengan koordinat Latitude/Longitude yang valid (-90..90, -180..180).');
  }

  return { features, invalidRows };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFacilitiesToCsv(facilities: PublicFacility[], filename = 'fasilitas_publik_regional_gis.csv') {
  const rows = facilities.map((f) => ({
    ID: f.id,
    Nama_Fasilitas: f.nama,
    Kategori: f.category,
    Subkategori: f.subcategory,
    Alamat: f.alamat,
    Desa_Kelurahan: f.kel_desa,
    Kecamatan: f.kecamata,
    Kabupaten_Kota: f.kab_kota,
    Provinsi: f.provinsi,
    Latitude: f.latitude,
    Longitude: f.longitude,
    Status: f.status,
    Sumber_Data: f.dataSource,
    Deskripsi: f.deskripsi,
  }));
  const csv = Papa.unparse(rows);
  triggerFileDownload(filename, csv, 'text/csv;charset=utf-8;');
}

export function exportRegionalSummaryCsv(
  villages: RegionalUnitSummary[],
  filename = 'ringkasan_wilayah_regional_gis.csv'
) {
  const rows = villages.map((v) => ({
    Kode_Wilayah: v.kode,
    Nama_Wilayah: v.nama,
    Kecamatan: v.kecamata,
    Kabupaten: v.kab_kota,
    Provinsi: v.provinsi,
    Luas_km2: v.area_sqkm,
    Luas_ha: v.area_ha,
    Keliling_km: v.perimeter_km,
    Jumlah_Penduduk: v.population_est,
    Jumlah_KK: v.kk_count || 0,
    Sumber_Demografi: v.population_source,
    Jumlah_Fasilitas: v.facility_count,
    Kepadatan_Fasilitas_per_km2: v.facility_density_per_sqkm,
    Jumlah_Bangunan_QGIS: v.building_count,
    Sumber_Data: v.dataSource,
  }));
  const csv = Papa.unparse(rows);
  triggerFileDownload(filename, csv, 'text/csv;charset=utf-8;');
}

export function exportRegionalPdfReport(
  villages: RegionalUnitSummary[],
  facilities: PublicFacility[],
  agencyName: string
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(49, 91, 114);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('REGIONAL GIS — LAPORAN STATISTIK FASILITAS PUBLIK & WILAYAH', 14, 11);
  doc.setFontSize(9);
  doc.text(
    `${agencyName} | Dicetak: ${new Date().toLocaleDateString('id-ID')} | Total Wilayah: ${villages.length} | Total Fasilitas: ${facilities.length}`,
    14,
    18
  );

  autoTable(doc, {
    startY: 30,
    head: [
      [
        'Desa/Kelurahan',
        'Kecamatan',
        'Kode BPS',
        'Penduduk (Jiwa)',
        'KK',
        'Luas (km²)',
        'Fasilitas Publik',
        'Kepadatan (/km²)',
        'Poligon Bangunan',
      ],
    ],
    body: villages.map((v) => [
      v.kel_desa,
      v.kecamata,
      v.kode,
      formatNumber(v.population_est),
      formatNumber(v.kk_count || 0),
      formatNumber(v.area_sqkm, 3),
      formatNumber(v.facility_count),
      formatNumber(v.facility_density_per_sqkm, 2),
      formatNumber(v.building_count),
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [49, 91, 114] },
  });

  doc.save(`Laporan_Regional_GIS_${new Date().toISOString().slice(0, 10)}.pdf`);
}

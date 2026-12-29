import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { VillageOfficialProfile } from '@/data/villageProfiles';

export type NavSection =
  | 'dashboard'
  | 'peta'
  | 'wilayah'
  | 'fasilitas'
  | 'analisis'
  | 'layer'
  | 'data'
  | 'laporan'
  | 'pengaturan';

export type BasemapId = 'osm' | 'satellite' | 'google';

export type FacilityCategory =
  | 'Kesehatan'
  | 'Pendidikan'
  | 'Pemerintahan'
  | 'Transportasi'
  | 'Ruang Publik'
  | 'Darurat'
  | 'Ibadah'
  | 'Pemakaman'
  | 'Kuliner'
  | 'Perdagangan & Niaga';

export const FACILITY_CATEGORIES: FacilityCategory[] = [
  'Kesehatan',
  'Pendidikan',
  'Pemerintahan',
  'Transportasi',
  'Ruang Publik',
  'Darurat',
  'Ibadah',
  'Pemakaman',
  'Kuliner',
  'Perdagangan & Niaga',
];

export const FACILITY_SUBCATEGORIES: Record<FacilityCategory, string[]> = {
  Kesehatan: ['Rumah Sakit', 'Puskesmas', 'Klinik', 'Apotek'],
  Pendidikan: ['SD', 'MI', 'SMP', 'SMA', 'SMK', 'PAUD / TK', 'LPQ / TPQ', 'Universitas', 'Perpustakaan'],
  Pemerintahan: [
    'Kantor Provinsi',
    'Kantor Kabupaten/Kota',
    'Kantor Kecamatan',
    'Kantor Desa/Kelurahan',
    'Kantor Pelayanan Publik',
  ],
  Transportasi: ['Terminal Bus', 'Halte Bus', 'Stasiun Kereta', 'Simpul Transportasi'],
  'Ruang Publik': [
    'Taman Publik',
    'Lapangan Olahraga',
    'Lapangan Sepak Bola',
    'Lapangan Bola Volly',
    'Bukit',
    'Alun-Alun',
    'Ruang Komunitas',
  ],
  Darurat: ['Pos Pemadam Kebakaran', 'Pusat Tanggap Darurat', 'Posko Bencana'],
  Ibadah: ['Masjid', 'Mushola', 'Tempat Ibadah'],
  Pemakaman: ['Pemakaman Umum'],
  Kuliner: ['Food', 'Drink', 'Kuliner'],
  'Perdagangan & Niaga': ['Belanja', 'Jasa', 'Jasa Percetakan', 'Toko Pakaian', 'Toko Ikan', 'Toko Pakan Hewan', 'Niaga'],
};

export const CATEGORY_META: Record<
  FacilityCategory,
  { color: string; bgLight: string; textClass: string; borderClass: string; label: string }
> = {
  Kesehatan: {
    color: '#6C9B87',
    bgLight: '#EFF6F2',
    textClass: 'text-[#4B7563]',
    borderClass: 'border-[#C9DED4]',
    label: 'Kesehatan',
  },
  Pendidikan: {
    color: '#7397C1',
    bgLight: '#EFF4FA',
    textClass: 'text-[#496D96]',
    borderClass: 'border-[#C8D8EC]',
    label: 'Pendidikan',
  },
  Pemerintahan: {
    color: '#8C86B8',
    bgLight: '#F3F2FA',
    textClass: 'text-[#5E588B]',
    borderClass: 'border-[#D5D1EB]',
    label: 'Pemerintahan',
  },
  Transportasi: {
    color: '#D6A66D',
    bgLight: '#FCF6EE',
    textClass: 'text-[#9B6D34]',
    borderClass: 'border-[#EED9BD]',
    label: 'Transportasi',
  },
  'Ruang Publik': {
    color: '#78AFA2',
    bgLight: '#EEF7F5',
    textClass: 'text-[#4A7E72]',
    borderClass: 'border-[#C8E3DC]',
    label: 'Ruang Publik',
  },
  Darurat: {
    color: '#D98282',
    bgLight: '#FDF1F1',
    textClass: 'text-[#A24E4E]',
    borderClass: 'border-[#F0CACA]',
    label: 'Darurat',
  },
  Ibadah: {
    color: '#5B928A',
    bgLight: '#EDF6F4',
    textClass: 'text-[#3F6E67]',
    borderClass: 'border-[#C5E0DC]',
    label: 'Ibadah',
  },
  Pemakaman: {
    color: '#7F8C99',
    bgLight: '#F2F4F7',
    textClass: 'text-[#54616E]',
    borderClass: 'border-[#D5DCE3]',
    label: 'Pemakaman',
  },
  Kuliner: {
    color: '#D18B68',
    bgLight: '#FDF3EE',
    textClass: 'text-[#9A593A]',
    borderClass: 'border-[#EED2C3]',
    label: 'Kuliner',
  },
  'Perdagangan & Niaga': {
    color: '#B58B52',
    bgLight: '#FBF5EC',
    textClass: 'text-[#84602E]',
    borderClass: 'border-[#EAD8BE]',
    label: 'Perdagangan & Niaga',
  },
};

export type DataSourceType =
  | 'Verified Data'
  | 'Sample Data'
  | 'Imported Data'
  | 'External Data';

export type AdminLevel = 'Provinsi' | 'Kabupaten/Kota' | 'Kecamatan' | 'Kelurahan/Desa';

export interface PublicFacility {
  id: string;
  nama: string;
  category: FacilityCategory;
  subcategory: string;
  alamat: string;
  provinsi: string;
  kab_kota: string;
  kecamata: string;
  kel_desa: string;
  kode_kd?: string;
  latitude: number;
  longitude: number;
  deskripsi: string;
  imageUrl?: string;
  jamOperasional?: string;
  kapasitas?: string;
  status: 'Aktif' | 'Dalam Perbaikan' | 'Terjadwal';
  dataSource: DataSourceType;
  createdAt: string;
  updatedAt: string;
}

export interface GeoFeatureProperties {
  feature_id: string;
  layer_id: string;
  nama: string;
  ori_name?: string;
  fid?: number;
  kode_kec?: string;
  kode_kd?: string;
  kode_kk?: string;
  kode_pro?: string;
  kecamata?: string;
  kel_desa?: string;
  kab_kota?: string;
  provinsi?: string;
  jenis_kd?: string;
  category?: string;
  subcategory?: string;
  size_class?: string;
  status?: string;
  label?: string;
  data_source: DataSourceType;
  area_sqm?: number;
  area_ha?: number;
  area_sqkm?: number;
  perimeter_m?: number;
  length_m?: number;
  centroid_lat?: number;
  centroid_lng?: number;
  alamat?: string;
  deskripsi?: string;
  [key: string]: unknown;
}

export type GisFeature = Feature<Geometry, GeoFeatureProperties>;

export type LayerGroup =
  | 'Batas Administrasi'
  | 'Fasilitas Publik'
  | 'Demografi & Infrastruktur'
  | 'Dataset Impor';

export interface GisLayer {
  id: string;
  name: string;
  description: string;
  group: LayerGroup;
  category?: FacilityCategory;
  geometryType: 'Polygon' | 'Point' | 'LineString' | 'Mixed';
  visible: boolean;
  opacity: number;
  color: string;
  strokeColor: string;
  strokeDasharray?: string;
  weight: number;
  order: number;
  dataSource: DataSourceType;
  crs: string;
  createdAt: string;
  features: GisFeature[];
}

export interface ImportedDataset {
  id: string;
  layerId: string;
  name: string;
  description: string;
  format: 'GeoJSON' | 'CSV';
  category: FacilityCategory | 'Batas Wilayah' | 'Infrastruktur' | 'Lainnya';
  featureCount: number;
  geometryTypes: string[];
  dataSource: DataSourceType;
  uploadedAt: string;
  crs: string;
  geojson: FeatureCollection;
}

export interface RegionalUnitSummary {
  id: string;
  nama: string;
  level: AdminLevel;
  kode: string;
  provinsi: string;
  kab_kota: string;
  kecamata: string;
  kel_desa: string;
  area_sqm: number;
  area_ha: number;
  area_sqkm: number;
  perimeter_km: number;
  centroid_lat: number;
  centroid_lng: number;
  bbox?: [number, number, number, number];
  population_est: number;
  population_source: string;
  kk_count?: number;
  facility_count: number;
  building_count: number;
  building_area_sqm: number;
  facility_density_per_sqkm: number;
  subregion_count: number;
  deskripsi: string;
  dataSource: DataSourceType;
  feature?: GisFeature;
  officialProfile?: VillageOfficialProfile;
}

export type DrawToolMode = 'none' | 'measure-distance' | 'measure-area' | 'pick-coord' | 'analysis-click';

export interface SpatialAnalysisOverlay {
  id: string;
  title: string;
  type: 'buffer' | 'distance' | 'area' | 'pip' | 'proximity' | 'distribution';
  geojson?: FeatureCollection;
  heatPoints?: Array<[number, number, number]>;
  summary?: Record<string, string | number>;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
}

export interface WorkspaceSettings {
  coordFormat: 'DD' | 'DMS';
  defaultBasemap: BasemapId;
  areaUnit: 'sqkm' | 'ha';
  distanceUnit: 'km' | 'm';
  enableClustering: boolean;
  showRegionLabels: boolean;
  defaultBufferMeters: number;
  analystName: string;
  analystRole: string;
  agencyName: string;
}

export interface MapFocusRequest {
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
  nonce: number;
  highlightFeatureId?: string;
}

import {
  FACILITY_CATEGORIES,
  FACILITY_SUBCATEGORIES,
  type FacilityCategory,
  type GisFeature,
  type PublicFacility,
} from '@/types/gis';

export function facilityToFeature(fac: PublicFacility): GisFeature {
  const layerId = `fasilitas-${fac.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return {
    type: 'Feature',
    id: fac.id,
    properties: {
      feature_id: fac.id,
      layer_id: layerId,
      nama: fac.nama,
      category: fac.category,
      subcategory: fac.subcategory,
      alamat: fac.alamat,
      provinsi: fac.provinsi,
      kab_kota: fac.kab_kota,
      kecamata: fac.kecamata,
      kel_desa: fac.kel_desa,
      kode_kd: fac.kode_kd || '',
      status: fac.status,
      data_source: fac.dataSource,
      deskripsi: fac.deskripsi,
      jam_operasional: fac.jamOperasional || '',
      kapasitas: fac.kapasitas || '',
      image_url: fac.imageUrl || '',
      centroid_lat: fac.latitude,
      centroid_lng: fac.longitude,
      area_sqm: 0,
      area_ha: 0,
      perimeter_m: 0,
      label: `${fac.nama} (${fac.kel_desa}, Kec. ${fac.kecamata})`,
    },
    geometry: {
      type: 'Point',
      coordinates: [fac.longitude, fac.latitude],
    },
  };
}

export function featureToFacility(ft: GisFeature): PublicFacility {
  const p = ft.properties;
  const coords =
    ft.geometry.type === 'Point'
      ? ft.geometry.coordinates
      : [Number(p.centroid_lng || 0), Number(p.centroid_lat || 0)];

  const rawCat = String(p.category || 'Pemerintahan') as FacilityCategory;
  const category: FacilityCategory = FACILITY_CATEGORIES.includes(rawCat)
    ? rawCat
    : 'Pemerintahan';

  const defaultSub = FACILITY_SUBCATEGORIES[category][0];

  return {
    id: String(p.feature_id || ft.id || `FAS-${Date.now()}`),
    nama: String(p.nama || 'Fasilitas Publik'),
    category,
    subcategory: String(p.subcategory || defaultSub),
    alamat: String(p.alamat || '-'),
    provinsi: String(p.provinsi || 'Jawa Tengah'),
    kab_kota: String(p.kab_kota || 'Banyumas'),
    kecamata: String(p.kecamata || 'Karanglewas'),
    kel_desa: String(p.kel_desa || '-'),
    kode_kd: p.kode_kd ? String(p.kode_kd) : '',
    latitude: Number(coords[1] ?? p.centroid_lat ?? 0),
    longitude: Number(coords[0] ?? p.centroid_lng ?? 0),
    deskripsi: String(p.deskripsi || ''),
    imageUrl: p.image_url ? String(p.image_url) : undefined,
    jamOperasional: p.jam_operasional ? String(p.jam_operasional) : '08.00 - 16.00 WIB',
    kapasitas: p.kapasitas ? String(p.kapasitas) : 'Pelayanan Publik',
    status: (p.status as PublicFacility['status']) || 'Aktif',
    dataSource: p.data_source || 'Sample Data',
    createdAt: String(p.createdAt || new Date().toISOString()),
    updatedAt: String(p.updatedAt || new Date().toISOString()),
  };
}

export function validateFacilityInput(input: {
  nama: string;
  alamat: string;
  latitude: number | string;
  longitude: number | string;
  kecamata: string;
  kel_desa: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.nama.trim()) errors.nama = 'Nama fasilitas wajib diisi.';
  if (!input.alamat.trim()) errors.alamat = 'Alamat fasilitas wajib diisi.';
  if (!input.kecamata.trim()) errors.kecamata = 'Kecamatan wajib dipilih.';
  if (!input.kel_desa.trim()) errors.kel_desa = 'Kelurahan/Desa wajib dipilih.';

  const lat = Number(input.latitude);
  const lng = Number(input.longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.latitude = 'Lintang (Latitude) harus berada di antara -90 dan 90.';
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    errors.longitude = 'Bujur (Longitude) harus berada di antara -180 dan 180.';
  }
  return errors;
}

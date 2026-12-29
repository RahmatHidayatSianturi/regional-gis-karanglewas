import * as turf from '@turf/turf';
import type {
  GisFeature,
  GisLayer,
  PublicFacility,
  RegionalUnitSummary,
} from '@/types/gis';
import { VILLAGE_OFFICIAL_PROFILES } from '@/data/villageProfiles';

export function buildRegionalSummaries(
  boundaryFeatures: GisFeature[],
  layers: GisLayer[],
  facilities: PublicFacility[]
): {
  provinces: RegionalUnitSummary[];
  regencies: RegionalUnitSummary[];
  districts: RegionalUnitSummary[];
  villages: RegionalUnitSummary[];
} {
  const buildingLayers = layers.filter(
    (l) => l.id.startsWith('infrastruktur-') || l.group === 'Demografi & Infrastruktur'
  );

  const buildingsByVillage = new Map<string, { count: number; areaSqm: number }>();
  for (const bl of buildingLayers) {
    for (const ft of bl.features) {
      const desa = String(ft.properties.kel_desa || '');
      if (!desa) continue;
      const prev = buildingsByVillage.get(desa) || { count: 0, areaSqm: 0 };
      prev.count += 1;
      prev.areaSqm += Number(ft.properties.area_sqm || 0);
      buildingsByVillage.set(desa, prev);
    }
  }

  const facilitiesByVillage = new Map<string, number>();
  for (const fac of facilities) {
    facilitiesByVillage.set(fac.kel_desa, (facilitiesByVillage.get(fac.kel_desa) || 0) + 1);
  }

  // 1. Kelurahan / Desa level (menggunakan data resmi SID desa.id)
  const villages: RegionalUnitSummary[] = boundaryFeatures.map((bf) => {
    const p = bf.properties;
    const kel_desa = String(p.kel_desa || p.ori_name || p.nama);
    const kecamata = String(p.kecamata || 'Karanglewas');
    const kab_kota = String(p.kab_kota || 'Banyumas');
    const provinsi = String(p.provinsi || 'Jawa Tengah');
    const area_sqm = Number(p.area_sqm || turf.area(bf));
    const area_ha = Number((area_sqm / 10_000).toFixed(2));
    const area_sqkm = Number((area_sqm / 1_000_000).toFixed(3));
    const perimeter_km = Number(((Number(p.perimeter_m || 0)) / 1000).toFixed(2));
    const bStats = buildingsByVillage.get(kel_desa) || { count: 0, areaSqm: 0 };
    const facCount = facilitiesByVillage.get(kel_desa) || 0;
    const bbox = turf.bbox(bf) as [number, number, number, number];
    const officialProfile = VILLAGE_OFFICIAL_PROFILES[kel_desa];
    const pop = officialProfile?.demografi.totalPenduduk ?? 0;
    const kk = officialProfile?.demografi.kepalaKeluarga ?? 0;

    return {
      id: String(p.kode_kd || p.feature_id || kel_desa),
      nama: String(p.nama || `Desa ${kel_desa}`),
      level: 'Kelurahan/Desa',
      kode: String(p.kode_kd || '-'),
      provinsi,
      kab_kota,
      kecamata,
      kel_desa,
      area_sqm: Number(area_sqm.toFixed(1)),
      area_ha,
      area_sqkm,
      perimeter_km,
      centroid_lat: Number(p.centroid_lat || 0),
      centroid_lng: Number(p.centroid_lng || 0),
      bbox,
      population_est: pop,
      kk_count: kk,
      population_source: officialProfile
        ? officialProfile.demografi.periode
        : 'Data Portal Desa',
      facility_count: facCount,
      building_count: bStats.count,
      building_area_sqm: Number(bStats.areaSqm.toFixed(1)),
      facility_density_per_sqkm: area_sqkm > 0 ? Number((facCount / area_sqkm).toFixed(2)) : 0,
      subregion_count: 0,
      deskripsi:
        officialProfile?.ringkasan ||
        `Wilayah administrasi Desa ${kel_desa}, Kecamatan ${kecamata}, Kabupaten ${kab_kota}.`,
      dataSource: 'Verified Data',
      feature: bf,
      officialProfile,
    };
  });

  // 2. Kecamatan level
  const districtMap = new Map<string, RegionalUnitSummary[]>();
  for (const v of villages) {
    const arr = districtMap.get(v.kecamata) || [];
    arr.push(v);
    districtMap.set(v.kecamata, arr);
  }

  const districts: RegionalUnitSummary[] = Array.from(districtMap.entries()).map(
    ([kecName, list]) => {
      const area_sqm = list.reduce((s, v) => s + v.area_sqm, 0);
      const area_sqkm = Number((area_sqm / 1_000_000).toFixed(3));
      const facCount = list.reduce((s, v) => s + v.facility_count, 0);
      const bCount = list.reduce((s, v) => s + v.building_count, 0);
      const bArea = list.reduce((s, v) => s + v.building_area_sqm, 0);
      const pop = list.reduce((s, v) => s + v.population_est, 0);
      const kk = list.reduce((s, v) => s + (v.kk_count || 0), 0);
      const avgLat = list.reduce((s, v) => s + v.centroid_lat, 0) / Math.max(1, list.length);
      const avgLng = list.reduce((s, v) => s + v.centroid_lng, 0) / Math.max(1, list.length);
      const kodeKec = String(list[0]?.feature?.properties?.kode_kec || '33.02.18');

      return {
        id: `KEC-${kodeKec}`,
        nama: `Kecamatan ${kecName}`,
        level: 'Kecamatan',
        kode: kodeKec,
        provinsi: 'Jawa Tengah',
        kab_kota: 'Banyumas',
        kecamata: kecName,
        kel_desa: 'Semua',
        area_sqm,
        area_ha: Number((area_sqm / 10_000).toFixed(2)),
        area_sqkm,
        perimeter_km: Number(list.reduce((s, v) => s + v.perimeter_km, 0).toFixed(2)),
        centroid_lat: Number(avgLat.toFixed(6)),
        centroid_lng: Number(avgLng.toFixed(6)),
        population_est: pop,
        kk_count: kk,
        population_source: 'Agregasi Resmi 4 Portal SID Desa (Jan 2026)',
        facility_count: facCount,
        building_count: bCount,
        building_area_sqm: bArea,
        facility_density_per_sqkm: area_sqkm > 0 ? Number((facCount / area_sqkm).toFixed(2)) : 0,
        subregion_count: list.length,
        deskripsi: `Kecamatan ${kecName} mencakup ${list.length} desa fokus (Kediri, Pangebatan, Tamansari, Karanglewas Kidul) dengan total ${pop.toLocaleString('id-ID')} jiwa (${kk.toLocaleString('id-ID')} KK) dan ${bCount.toLocaleString('id-ID')} poligon bangunan terpetakan.`,
        dataSource: 'Verified Data',
      };
    }
  );

  // 3. Kabupaten level
  const totalAreaSqm = districts.reduce((s, d) => s + d.area_sqm, 0);
  const totalAreaSqkm = Number((totalAreaSqm / 1_000_000).toFixed(3));
  const totalFac = facilities.length;
  const totalBld = districts.reduce((s, d) => s + d.building_count, 0);
  const totalPop = districts.reduce((s, d) => s + d.population_est, 0);
  const totalKk = districts.reduce((s, d) => s + (d.kk_count || 0), 0);

  const regencies: RegionalUnitSummary[] = [
    {
      id: 'KAB-33.02',
      nama: 'Kabupaten Banyumas',
      level: 'Kabupaten/Kota',
      kode: '33.02',
      provinsi: 'Jawa Tengah',
      kab_kota: 'Banyumas',
      kecamata: 'Semua',
      kel_desa: 'Semua',
      area_sqm: totalAreaSqm,
      area_ha: Number((totalAreaSqm / 10_000).toFixed(2)),
      area_sqkm: totalAreaSqkm,
      perimeter_km: Number(districts.reduce((s, d) => s + d.perimeter_km, 0).toFixed(2)),
      centroid_lat: -7.435,
      centroid_lng: 109.198,
      population_est: totalPop,
      kk_count: totalKk,
      population_source: 'Agregasi Resmi 4 Desa Kecamatan Karanglewas',
      facility_count: totalFac,
      building_count: totalBld,
      building_area_sqm: districts.reduce((s, d) => s + d.building_area_sqm, 0),
      facility_density_per_sqkm: totalAreaSqkm > 0 ? Number((totalFac / totalAreaSqkm).toFixed(2)) : 0,
      subregion_count: districts.length,
      deskripsi:
        'Cakupan aktif Kabupaten Banyumas menampilkan dataset terverifikasi QGIS Kecamatan Karanglewas (Desa Kediri, Pangebatan, Tamansari, dan Karanglewas Kidul) beserta profil resmi portal desa.id.',
      dataSource: 'Verified Data',
    },
  ];

  // 4. Provinsi level
  const provinces: RegionalUnitSummary[] = [
    {
      id: 'PROV-33',
      nama: 'Provinsi Jawa Tengah',
      level: 'Provinsi',
      kode: '33',
      provinsi: 'Jawa Tengah',
      kab_kota: 'Banyumas',
      kecamata: 'Semua',
      kel_desa: 'Semua',
      area_sqm: totalAreaSqm,
      area_ha: Number((totalAreaSqm / 10_000).toFixed(2)),
      area_sqkm: totalAreaSqkm,
      perimeter_km: regencies[0]?.perimeter_km || 0,
      centroid_lat: -7.435,
      centroid_lng: 109.198,
      population_est: totalPop,
      kk_count: totalKk,
      population_source: 'Agregasi Cakupan Aktif Kecamatan Karanglewas',
      facility_count: totalFac,
      building_count: totalBld,
      building_area_sqm: regencies[0]?.building_area_sqm || 0,
      facility_density_per_sqkm: regencies[0]?.facility_density_per_sqkm || 0,
      subregion_count: regencies.length,
      deskripsi:
        'Provinsi Jawa Tengah — wilayah cakupan aktif berfokus pada 4 desa di Kecamatan Karanglewas, Kabupaten Banyumas.',
      dataSource: 'Verified Data',
    },
  ];

  return { provinces, regencies, districts, villages };
}

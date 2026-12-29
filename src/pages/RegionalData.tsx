import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Globe2,
  Layers,
  Mail,
  MapPin,
  Phone,
  Users,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { InteractiveLeafletMap } from '@/components/map/InteractiveLeafletMap';
import {
  Badge,
  Button,
  Card,
  DataSourceBadge,
  Select,
} from '@/components/ui/Primitives';
import {
  CATEGORY_META,
  FACILITY_CATEGORIES,
  type AdminLevel,
  type RegionalUnitSummary,
} from '@/types/gis';
import { formatArea, formatCoords, formatNumber } from '@/utils/spatial';

export function RegionalData() {
  const {
    regionalHierarchy,
    facilities,
    focusOnRegion,
    settings,
    setActiveSection,
  } = useGis();

  const [selectedLevel, setSelectedLevel] = useState<AdminLevel>('Kecamatan');
  const [selectedProvinsi] = useState('Jawa Tengah');
  const [selectedKabupaten] = useState('Banyumas');
  const [chosenKecamatan, setChosenKecamatan] = useState('Karanglewas');
  const [chosenDesa, setChosenDesa] = useState('Semua');

  const villagesInKec = useMemo(
    () =>
      regionalHierarchy.villages.filter(
        (v) => v.kecamata.toLowerCase() === chosenKecamatan.toLowerCase()
      ),
    [regionalHierarchy.villages, chosenKecamatan]
  );

  const activeRegion: RegionalUnitSummary | undefined = useMemo(() => {
    if (selectedLevel === 'Provinsi') return regionalHierarchy.provinces[0];
    if (selectedLevel === 'Kabupaten/Kota') return regionalHierarchy.regencies[0];
    if (selectedLevel === 'Kecamatan') {
      return (
        regionalHierarchy.districts.find((d) => d.kecamata === chosenKecamatan) ||
        regionalHierarchy.districts[0]
      );
    }
    return (
      villagesInKec.find((v) => v.kel_desa === chosenDesa) ||
      villagesInKec[0] ||
      regionalHierarchy.villages[0]
    );
  }, [selectedLevel, regionalHierarchy, chosenKecamatan, chosenDesa, villagesInKec]);

  const scopedFacilities = useMemo(() => {
    if (!activeRegion) return facilities;
    if (activeRegion.level === 'Provinsi' || activeRegion.level === 'Kabupaten/Kota') {
      return facilities;
    }
    if (activeRegion.level === 'Kecamatan') {
      return facilities.filter((f) => f.kecamata === activeRegion.kecamata);
    }
    return facilities.filter((f) => f.kel_desa === activeRegion.kel_desa);
  }, [activeRegion, facilities]);

  const categoryBreakdown = useMemo(() => {
    return FACILITY_CATEGORIES.map((cat) => ({
      name: cat,
      jumlah: scopedFacilities.filter((f) => f.category === cat).length,
      color: CATEGORY_META[cat].color,
    }));
  }, [scopedFacilities]);

  const subregionsList: RegionalUnitSummary[] = useMemo(() => {
    if (selectedLevel === 'Provinsi') return regionalHierarchy.regencies;
    if (selectedLevel === 'Kabupaten/Kota') return regionalHierarchy.districts;
    if (selectedLevel === 'Kecamatan') return villagesInKec;
    return [];
  }, [selectedLevel, regionalHierarchy, villagesInKec]);

  const handleSelectRegion = (reg: RegionalUnitSummary) => {
    setSelectedLevel(reg.level);
    if (reg.level === 'Kecamatan') {
      setChosenKecamatan(reg.kecamata);
      setChosenDesa('Semua');
    } else if (reg.level === 'Kelurahan/Desa') {
      setChosenKecamatan(reg.kecamata);
      setChosenDesa(reg.kel_desa);
    }
    focusOnRegion(reg, false);
  };

  return (
    <div className="space-y-5">
      {/* Header + Hierarchical Selector */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#263445]">Data Wilayah Administrasi</h1>
            <p className="text-xs text-[#718096] mt-0.5">
              Eksplorasi hierarki wilayah Indonesia (Provinsi &rarr; Kabupaten/Kota &rarr; Kecamatan &rarr; Kelurahan/Desa)
              berdasarkan poligon batas QGIS terverifikasi.
            </p>
          </div>
          {activeRegion && (
            <div className="flex items-center gap-2">
              <DataSourceBadge source={activeRegion.dataSource} />
              <Button
                variant="primary"
                size="sm"
                onClick={() => activeRegion && focusOnRegion(activeRegion, true)}
              >
                <Compass className="w-3.5 h-3.5" />
                Tampilkan di Peta Utama
              </Button>
            </div>
          )}
        </div>

        {/* 4-Level Hierarchical Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#E5EAF0]">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#718096] uppercase tracking-wider">
              1. Provinsi
            </label>
            <Select
              value={selectedProvinsi}
              onChange={() => {
                setSelectedLevel('Provinsi');
                if (regionalHierarchy.provinces[0]) {
                  focusOnRegion(regionalHierarchy.provinces[0], false);
                }
              }}
              className="w-full"
            >
              <option value="Jawa Tengah">Jawa Tengah (33)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#718096] uppercase tracking-wider">
              2. Kabupaten/Kota
            </label>
            <Select
              value={selectedKabupaten}
              onChange={() => {
                setSelectedLevel('Kabupaten/Kota');
                if (regionalHierarchy.regencies[0]) {
                  focusOnRegion(regionalHierarchy.regencies[0], false);
                }
              }}
              className="w-full"
            >
              <option value="Banyumas">Kabupaten Banyumas (33.02)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#718096] uppercase tracking-wider">
              3. Kecamatan
            </label>
            <Select
              value={chosenKecamatan}
              onChange={(e) => {
                const kec = e.target.value;
                setChosenKecamatan(kec);
                setChosenDesa('Semua');
                setSelectedLevel('Kecamatan');
                const found = regionalHierarchy.districts.find((d) => d.kecamata === kec);
                if (found) focusOnRegion(found, false);
              }}
              className="w-full"
            >
              {regionalHierarchy.districts.map((d) => (
                <option key={d.id} value={d.kecamata}>
                  Kec. {d.kecamata} ({d.subregion_count} Desa)
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#718096] uppercase tracking-wider">
              4. Kelurahan / Desa
            </label>
            <Select
              value={selectedLevel === 'Kelurahan/Desa' ? chosenDesa : 'Semua'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'Semua') {
                  setChosenDesa('Semua');
                  setSelectedLevel('Kecamatan');
                  const d = regionalHierarchy.districts.find((x) => x.kecamata === chosenKecamatan);
                  if (d) focusOnRegion(d, false);
                } else {
                  setChosenDesa(val);
                  setSelectedLevel('Kelurahan/Desa');
                  const v = villagesInKec.find((x) => x.kel_desa === val);
                  if (v) focusOnRegion(v, false);
                }
              }}
              className="w-full"
            >
              <option value="Semua">— Lihat Tingkat Kecamatan —</option>
              {villagesInKec.map((v) => (
                <option key={v.id} value={v.kel_desa}>
                  {v.nama} ({v.kode})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Level Quick Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#718096] mr-1">Tingkat Aktif:</span>
          {(['Provinsi', 'Kabupaten/Kota', 'Kecamatan', 'Kelurahan/Desa'] as AdminLevel[]).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedLevel(lvl);
                  if (lvl === 'Kelurahan/Desa' && chosenDesa === 'Semua' && villagesInKec[0]) {
                    setChosenDesa(villagesInKec[0].kel_desa);
                    focusOnRegion(villagesInKec[0], false);
                  }
                }}
                className={`px-3 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                  selectedLevel === lvl
                    ? 'bg-[#315B72] text-white border-[#315B72]'
                    : 'bg-[#F5F7FA] text-[#263445] border-[#E5EAF0] hover:bg-[#EAF1F5]'
                }`}
              >
                {lvl}
              </button>
            )
          )}
        </div>
      </Card>

      {/* Regional Information & Boundary Map */}
      {activeRegion && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <Card className="xl:col-span-5 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant="primary">{activeRegion.level}</Badge>
                <h2 className="text-lg font-bold text-[#263445] mt-1.5">
                  {activeRegion.nama}
                </h2>
                <p className="text-xs text-[#718096]">
                  Kode Administrasi: <span className="font-mono">{activeRegion.kode}</span>
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#718096]">Kepadatan Fasilitas</div>
                <div className="text-lg font-bold text-[#315B72]">
                  {formatNumber(activeRegion.facility_density_per_sqkm, 2)} / km²
                </div>
              </div>
            </div>

            <p className="text-xs text-[#718096] leading-relaxed">{activeRegion.deskripsi}</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                <div className="text-[11px] text-[#718096]">Luas Wilayah</div>
                <div className="text-base font-bold text-[#263445]">
                  {formatArea(activeRegion.area_sqm, settings.areaUnit)}
                </div>
                <div className="text-[10px] text-[#718096]">
                  {formatNumber(activeRegion.area_sqkm, 3)} km² ({formatNumber(activeRegion.area_ha, 1)} ha)
                </div>
              </div>

              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                <div className="text-[11px] text-[#718096] flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  Penduduk Resmi
                </div>
                <div className="text-base font-bold text-[#263445]">
                  {formatNumber(activeRegion.population_est)} jiwa
                </div>
                <div className="text-[10px] text-[#718096]">
                  {activeRegion.kk_count ? `${formatNumber(activeRegion.kk_count)} KK • ` : ''}
                  {activeRegion.population_source}
                </div>
              </div>

              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                <div className="text-[11px] text-[#718096] flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  Fasilitas Publik
                </div>
                <div className="text-base font-bold text-[#263445]">
                  {formatNumber(activeRegion.facility_count)} lokasi
                </div>
                <div className="text-[10px] text-[#718096]">
                  {formatNumber(activeRegion.building_count)} poligon bangunan QGIS
                </div>
              </div>

              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                <div className="text-[11px] text-[#718096] flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  Subwilayah / Sentroid
                </div>
                <div className="text-base font-bold text-[#263445]">
                  {activeRegion.subregion_count > 0
                    ? `${activeRegion.subregion_count} subwilayah`
                    : 'Tingkat Desa'}
                </div>
                <div className="text-[10px] font-mono text-[#718096] truncate">
                  {formatCoords(activeRegion.centroid_lat, activeRegion.centroid_lng, settings.coordFormat)}
                </div>
              </div>
            </div>

            {activeRegion.bbox && (
              <div className="p-3 rounded-[10px] bg-[#EAF1F5]/60 border border-[#D4E2EA] text-[11px] text-[#315B72]">
                <span className="font-semibold">Batas Geografis (BBox): </span>
                <span className="font-mono">
                  [{activeRegion.bbox.map((n) => n.toFixed(4)).join(', ')}]
                </span>
              </div>
            )}

            <div className="pt-1 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setActiveSection('fasilitas')}
              >
                <MapPin className="w-3.5 h-3.5" />
                Daftar Fasilitas ({scopedFacilities.length})
              </Button>
            </div>
          </Card>

          <Card className="xl:col-span-7 p-3.5">
            <div className="mb-2 px-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#263445]">
                Peta Batas Administrasi: {activeRegion.nama}
              </span>
              <span className="text-[11px] text-[#718096]">
                Sumber: Poligon Batas QGIS Terverifikasi
              </span>
            </div>
            <InteractiveLeafletMap heightClass="h-[380px]" compact showCategoryChips={false} />
          </Card>
        </div>
      )}

      {/* Official Village Profile Panel (when Kelurahan/Desa is selected) OR 4-Village Portal Directory */}
      {activeRegion?.officialProfile ? (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E5EAF0] pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="green">Portal Resmi SID Desa</Badge>
                <span className="text-[11px] text-[#718096]">
                  {activeRegion.officialProfile.demografi.periode}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#263445] mt-1">
                Profil Pemerintahan, Demografi &amp; Potensi Desa {activeRegion.officialProfile.kel_desa}
              </h3>
            </div>
            <a
              href={activeRegion.officialProfile.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#EAF1F5] text-[#315B72] hover:bg-[#DCE8EF] text-xs font-semibold border border-[#D4E2EA] w-fit"
            >
              <Globe2 className="w-3.5 h-3.5" />
              Kunjungi {activeRegion.officialProfile.websiteUrl.replace('https://', '').replace('/', '')}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            {/* Kontak, Pemerintahan & Batas */}
            <div className="lg:col-span-5 space-y-3">
              <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-2">
                <div className="font-semibold text-[#263445]">Kantor Pemerintahan &amp; Kontak</div>
                <div className="flex items-start gap-2 text-[#718096]">
                  <MapPin className="w-3.5 h-3.5 text-[#315B72] mt-0.5 shrink-0" />
                  <span>{activeRegion.officialProfile.alamatKantor}</span>
                </div>
                <div className="flex items-center gap-2 text-[#718096]">
                  <Clock className="w-3.5 h-3.5 text-[#315B72] shrink-0" />
                  <span>{activeRegion.officialProfile.jamPelayanan}</span>
                </div>
                {activeRegion.officialProfile.email && (
                  <div className="flex items-center gap-2 text-[#718096]">
                    <Mail className="w-3.5 h-3.5 text-[#315B72] shrink-0" />
                    <span>{activeRegion.officialProfile.email}</span>
                  </div>
                )}
                {activeRegion.officialProfile.telepon && (
                  <div className="flex items-center gap-2 text-[#718096]">
                    <Phone className="w-3.5 h-3.5 text-[#315B72] shrink-0" />
                    <span>{activeRegion.officialProfile.telepon}</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-2">
                <div className="font-semibold text-[#263445]">Struktur Pemerintahan Desa</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {activeRegion.officialProfile.perangkatUtama.map((st, idx) => (
                    <div
                      key={idx}
                      className="px-2.5 py-1.5 rounded-[8px] bg-white border border-[#E5EAF0]"
                    >
                      <div className="font-semibold text-[#263445] truncate">{st.nama}</div>
                      <div className="text-[10px] text-[#718096]">{st.jabatan}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-1.5">
                <div className="font-semibold text-[#263445]">Pembagian &amp; Batas Wilayah</div>
                <p className="text-[11px] text-[#718096] leading-relaxed">
                  {activeRegion.officialProfile.pembagianWilayah}
                </p>
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                  <div><span className="text-[#718096]">Utara:</span> {activeRegion.officialProfile.batasWilayah.utara}</div>
                  <div><span className="text-[#718096]">Timur:</span> {activeRegion.officialProfile.batasWilayah.timur}</div>
                  <div><span className="text-[#718096]">Selatan:</span> {activeRegion.officialProfile.batasWilayah.selatan}</div>
                  <div><span className="text-[#718096]">Barat:</span> {activeRegion.officialProfile.batasWilayah.barat}</div>
                </div>
              </div>
            </div>

            {/* Demografi & Sarana */}
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-[10px] bg-[#EAF1F5]/70 border border-[#D4E2EA]">
                  <div className="text-[10px] text-[#315B72] font-semibold">Laki-laki</div>
                  <div className="text-base font-bold text-[#263445]">
                    {formatNumber(activeRegion.officialProfile.demografi.lakiLaki)}
                  </div>
                </div>
                <div className="p-3 rounded-[10px] bg-[#EAF1F5]/70 border border-[#D4E2EA]">
                  <div className="text-[10px] text-[#315B72] font-semibold">Perempuan</div>
                  <div className="text-base font-bold text-[#263445]">
                    {formatNumber(activeRegion.officialProfile.demografi.perempuan)}
                  </div>
                </div>
                <div className="p-3 rounded-[10px] bg-[#EFF6F2] border border-[#C9DED4]">
                  <div className="text-[10px] text-[#4B7563] font-semibold">Kepala Keluarga</div>
                  <div className="text-base font-bold text-[#263445]">
                    {formatNumber(activeRegion.officialProfile.demografi.kepalaKeluarga)} KK
                  </div>
                  <div className="text-[10px] text-[#718096]">
                    Rata-rata {activeRegion.officialProfile.demografi.rataJiwaPerKk} jiwa/KK
                  </div>
                </div>
                <div className="p-3 rounded-[10px] bg-[#EFF4FA] border border-[#C8D8EC]">
                  <div className="text-[10px] text-[#496D96] font-semibold">Lama Sekolah</div>
                  <div className="text-base font-bold text-[#263445]">
                    {activeRegion.officialProfile.demografi.lamaSekolahTahun} th
                  </div>
                  <div className="text-[10px] text-[#718096]">
                    KTP-el {activeRegion.officialProfile.demografi.rekamKtpElPct}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                  <div className="text-[10px] text-[#718096]">Usia Muda (0–14 th)</div>
                  <div className="text-sm font-bold text-[#263445]">
                    {formatNumber(activeRegion.officialProfile.demografi.usiaMuda)} jiwa
                  </div>
                </div>
                <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                  <div className="text-[10px] text-[#718096]">Usia Produktif (15–64 th)</div>
                  <div className="text-sm font-bold text-[#315B72]">
                    {formatNumber(activeRegion.officialProfile.demografi.usiaProduktif)} jiwa
                  </div>
                </div>
                <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
                  <div className="text-[10px] text-[#718096]">Usia Tua (&ge;65 th)</div>
                  <div className="text-sm font-bold text-[#263445]">
                    {formatNumber(activeRegion.officialProfile.demografi.usiaTua)} jiwa
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-1.5">
                  <div className="font-semibold text-[#263445]">Sarana Pendidikan &amp; Kesehatan</div>
                  <ul className="list-disc list-inside text-[11px] text-[#718096] space-y-0.5">
                    {activeRegion.officialProfile.saranaPendidikan.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                    {activeRegion.officialProfile.layananKesehatan.map((s, i) => (
                      <li key={`k-${i}`}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-1.5">
                  <div className="font-semibold text-[#263445]">Potensi &amp; Program Unggulan</div>
                  <ul className="list-disc list-inside text-[11px] text-[#718096] space-y-0.5">
                    {activeRegion.officialProfile.potensiUnggulan.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#263445]">
                Ringkasan Portal Resmi 4 Desa Kecamatan Karanglewas
              </h3>
              <p className="text-[11px] text-[#718096]">
                Data kependudukan resmi Kabupaten Banyumas (Jan 2026) &amp; tautan portal SID masing-masing desa
              </p>
            </div>
            <Badge variant="green">Total 24.463 Jiwa • 8.261 KK</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
            {regionalHierarchy.villages.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-[11px] border border-[#E5EAF0] bg-[#F5F7FA]/70 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectRegion(v)}
                      className="font-bold text-[#263445] hover:text-[#315B72] text-left"
                    >
                      {v.nama}
                    </button>
                    <Badge variant="slate">{v.kode}</Badge>
                  </div>
                  <div className="text-[11px] text-[#718096]">
                    Penduduk: <strong className="text-[#263445]">{formatNumber(v.population_est)} jiwa</strong> ({formatNumber(v.kk_count || 0)} KK)
                  </div>
                  {v.officialProfile && (
                    <div className="text-[11px] text-[#718096] line-clamp-2">
                      {v.officialProfile.alamatKantor}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5EAF0]">
                  <button
                    type="button"
                    onClick={() => handleSelectRegion(v)}
                    className="text-[11px] font-semibold text-[#315B72] hover:underline"
                  >
                    Lihat Profil Lengkap
                  </button>
                  {v.officialProfile && (
                    <a
                      href={v.officialProfile.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#6B91A5] hover:text-[#315B72]"
                    >
                      Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Charts + Subregions Drill-down */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[#263445]">
              Sebaran Kategori Fasilitas di Wilayah Ini
            </h3>
            <p className="text-[11px] text-[#718096]">
              Jumlah titik fasilitas berdasarkan 6 kategori layanan publik
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#718096' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={95}
                  tick={{ fontSize: 11, fill: '#263445' }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E5EAF0', fontSize: '12px' }}
                />
                <Bar dataKey="jumlah" name="Jumlah" radius={[0, 6, 6, 0]} barSize={18}>
                  {categoryBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#263445]">
                {subregionsList.length > 0
                  ? `Subwilayah di dalam ${activeRegion?.nama}`
                  : `Perbandingan Desa di Kecamatan ${chosenKecamatan}`}
              </h3>
              <p className="text-[11px] text-[#718096]">
                Klik kartu subwilayah untuk menelusuri detail hierarki lebih lanjut
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {(subregionsList.length > 0 ? subregionsList : villagesInKec).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleSelectRegion(sub)}
                className="p-3 rounded-[10px] border border-[#E5EAF0] bg-[#F5F7FA]/60 hover:bg-[#EAF1F5]/70 hover:border-[#315B72]/40 text-left transition-all flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#263445] truncate">{sub.nama}</div>
                  <div className="text-[11px] text-[#718096]">
                    {formatArea(sub.area_sqm, settings.areaUnit)} • {sub.facility_count} fasilitas •{' '}
                    {formatNumber(sub.building_count)} bangunan
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#718096] shrink-0" />
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

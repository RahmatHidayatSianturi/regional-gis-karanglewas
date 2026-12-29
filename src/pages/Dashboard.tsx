import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Building2,
  Clock,
  Database,
  GraduationCap,
  HeartPulse,
  Landmark,
  Map as MapIcon,
  MapPin,
  Radar,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { InteractiveLeafletMap } from '@/components/map/InteractiveLeafletMap';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { CATEGORY_META, FACILITY_CATEGORIES } from '@/types/gis';
import { formatArea, formatNumber } from '@/utils/spatial';

export function Dashboard() {
  const {
    facilities,
    filteredFacilities,
    regionalHierarchy,
    selectedKecamatan,
    selectedDesa,
    lastUpdated,
    layers,
    importedDatasets,
    setActiveSection,
    focusOnRegion,
    notifications,
    settings,
  } = useGis();

  const scopedVillages = useMemo(() => {
    return regionalHierarchy.villages.filter((v) => {
      if (selectedKecamatan !== 'Semua' && v.kecamata !== selectedKecamatan) return false;
      if (selectedDesa !== 'Semua' && v.kel_desa !== selectedDesa) return false;
      return true;
    });
  }, [regionalHierarchy.villages, selectedKecamatan, selectedDesa]);

  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    FACILITY_CATEGORIES.forEach((c) => map.set(c, 0));
    for (const f of filteredFacilities) {
      map.set(f.category, (map.get(f.category) || 0) + 1);
    }
    return FACILITY_CATEGORIES.map((cat) => ({
      name: cat,
      jumlah: map.get(cat) || 0,
      color: CATEGORY_META[cat].color,
      pct:
        filteredFacilities.length > 0
          ? Number((((map.get(cat) || 0) / filteredFacilities.length) * 100).toFixed(1))
          : 0,
    }));
  }, [filteredFacilities]);

  const topRegions = useMemo(() => {
    return [...scopedVillages]
      .sort((a, b) => b.facility_count - a.facility_count)
      .slice(0, 6);
  }, [scopedVillages]);

  const regionalComparisonData = useMemo(() => {
    return [...scopedVillages]
      .sort((a, b) => b.facility_count - a.facility_count)
      .slice(0, 8)
      .map((v) => ({
        nama: v.kel_desa,
        fasilitas: v.facility_count,
        kepadatan: v.facility_density_per_sqkm,
      }));
  }, [scopedVillages]);

  const totalAreaSqm = useMemo(
    () => scopedVillages.reduce((s, v) => s + v.area_sqm, 0),
    [scopedVillages]
  );

  const avgDensity = useMemo(() => {
    const sqkm = totalAreaSqm / 1_000_000;
    return sqkm > 0 ? filteredFacilities.length / sqkm : 0;
  }, [totalAreaSqm, filteredFacilities.length]);

  const healthCount = facilities.filter((f) => f.category === 'Kesehatan').length;
  const eduCount = facilities.filter((f) => f.category === 'Pendidikan').length;
  const govCount = facilities.filter((f) => f.category === 'Pemerintahan').length;
  const totalDatasets = layers.length + importedDatasets.length;

  const activeRegionLabel =
    selectedDesa !== 'Semua'
      ? `Desa ${selectedDesa}, Kec. ${selectedKecamatan}`
      : selectedKecamatan !== 'Semua'
      ? `Kecamatan ${selectedKecamatan}, Kab. Banyumas`
      : 'Kecamatan Karanglewas, Kab. Banyumas (4 Desa)';

  const totalPopulation = useMemo(
    () => scopedVillages.reduce((s, v) => s + v.population_est, 0),
    [scopedVillages]
  );

  const statCards = [
    {
      label: 'Total Wilayah',
      value: formatNumber(scopedVillages.length),
      sub: `${formatNumber(totalPopulation)} jiwa • ${formatArea(totalAreaSqm, settings.areaUnit)}`,
      icon: MapPin,
      accentBg: 'bg-[#EAF1F5]',
      accentText: 'text-[#315B72]',
    },
    {
      label: 'Total Fasilitas Publik',
      value: formatNumber(filteredFacilities.length),
      sub: `Kepadatan ${formatNumber(avgDensity, 2)} / km²`,
      icon: Building2,
      accentBg: 'bg-[#EAF1F5]',
      accentText: 'text-[#315B72]',
    },
    {
      label: 'Fasilitas Kesehatan',
      value: formatNumber(healthCount),
      sub: 'RS, Puskesmas, Klinik & Apotek',
      icon: HeartPulse,
      accentBg: 'bg-[#EFF6F2]',
      accentText: 'text-[#6C9B87]',
    },
    {
      label: 'Fasilitas Pendidikan',
      value: formatNumber(eduCount),
      sub: 'SD, SMP, SMA/SMK & Kampus',
      icon: GraduationCap,
      accentBg: 'bg-[#EFF4FA]',
      accentText: 'text-[#7397C1]',
    },
    {
      label: 'Fasilitas Pemerintahan',
      value: formatNumber(govCount),
      sub: 'Kantor Kecamatan & Balai Desa',
      icon: Landmark,
      accentBg: 'bg-[#F3F2FA]',
      accentText: 'text-[#8C86B8]',
    },
    {
      label: 'Total Dataset & Layer',
      value: formatNumber(totalDatasets),
      sub: `${importedDatasets.length} dataset impor pengguna`,
      icon: Database,
      accentBg: 'bg-[#EEF7F5]',
      accentText: 'text-[#78AFA2]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* A. Welcome Header */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#263445] tracking-tight">
              Dashboard Regional GIS
            </h1>
            <Badge variant="primary">Aktif: {activeRegionLabel}</Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#718096] max-w-2xl">
            Platform Sistem Informasi Geografis terpadu untuk memantau sebaran fasilitas publik,
            batas administrasi desa, dan karakteristik wilayah Kabupaten Banyumas.
          </p>
          <div className="flex items-center gap-2 text-[11px] text-[#718096] pt-0.5">
            <Clock className="w-3.5 h-3.5 text-[#6B91A5]" />
            <span>Pembaruan data terakhir: {lastUpdated}</span>
            <span className="text-[#CBD5E1]">•</span>
            <span>Batas Wilayah: Data Terverifikasi QGIS</span>
            <span className="text-[#CBD5E1]">•</span>
            <span>Titik Fasilitas: Data Sampel &amp; Pengguna</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="primary" size="sm" onClick={() => setActiveSection('peta')}>
            <MapIcon className="w-3.5 h-3.5" />
            Buka Peta Interaktif
          </Button>
          <Button variant="soft" size="sm" onClick={() => setActiveSection('fasilitas')}>
            <Building2 className="w-3.5 h-3.5" />
            Kelola Fasilitas
          </Button>
          <Button variant="outline" size="sm" onClick={() => setActiveSection('analisis')}>
            <Radar className="w-3.5 h-3.5" />
            Analisis Spasial
          </Button>
        </div>
      </Card>

      {/* B. Six Compact Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="p-4 flex flex-col justify-between gap-3 hover:border-[#C9DBE5] transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#718096]">{card.label}</span>
                <div className={`h-8 w-8 rounded-[10px] flex items-center justify-center shrink-0 ${card.accentBg} ${card.accentText}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-[#263445] tracking-tight">
                  {card.value}
                </div>
                <div className="text-[11px] text-[#718096] mt-0.5 truncate">{card.sub}</div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* C. Geographic Overview + Right Analytical Panel (inspired by Wisetown / CARTO) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-3">
          <Card className="p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <div>
                <h2 className="text-sm font-semibold text-[#263445]">
                  Ikhtisar Geografis &amp; Sebaran Fasilitas Publik
                </h2>
                <p className="text-[11px] text-[#718096]">
                  Klik penanda fasilitas atau poligon batas desa untuk inspeksi atribut spasial.
                </p>
              </div>
              <Button variant="ghost" size="xs" onClick={() => setActiveSection('peta')}>
                Layar Penuh Peta
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <InteractiveLeafletMap heightClass="h-[460px]" compact={false} />
          </Card>
        </div>

        <div className="xl:col-span-4 space-y-4">
          {/* Distribution by Category */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#263445]">
                  Distribusi per Kategori
                </h3>
                <p className="text-[11px] text-[#718096]">Proporsi fasilitas publik aktif</p>
              </div>
              <Badge variant="slate">{filteredFacilities.length} Titik</Badge>
            </div>

            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={countsByCategory.filter((d) => d.jumlah > 0)}
                    dataKey="jumlah"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {countsByCategory
                      .filter((d) => d.jumlah > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [`${val} fasilitas`, 'Jumlah']}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E5EAF0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {countsByCategory.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#263445] font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="text-[#718096] font-mono text-[11px]">
                      {item.jumlah} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F5F7FA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Top Regions */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#263445]">
                Wilayah Teratas
              </h3>
              <button
                type="button"
                onClick={() => setActiveSection('wilayah')}
                className="text-[11px] font-medium text-[#315B72] hover:underline"
              >
                Semua Wilayah
              </button>
            </div>
            <div className="divide-y divide-[#E5EAF0]">
              {topRegions.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => focusOnRegion(reg, false)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F5F7FA] px-1.5 rounded-[8px] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#263445] truncate">
                      {reg.nama}
                    </div>
                    <div className="text-[11px] text-[#718096]">
                      {formatNumber(reg.population_est)} jiwa • {formatArea(reg.area_sqm, settings.areaUnit)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-[#315B72]">
                      {reg.facility_count} titik
                    </div>
                    <div className="text-[10px] text-[#718096]">
                      {formatNumber(reg.facility_density_per_sqkm, 1)} / km²
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* D. Regional Comparison + Recent Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#263445]">
                Perbandingan Jumlah &amp; Kepadatan Fasilitas per Desa
              </h3>
              <p className="text-[11px] text-[#718096]">
                Perbandingan jumlah dan kepadatan fasilitas pada 4 desa Kecamatan Karanglewas
              </p>
            </div>
            <Button variant="outline" size="xs" onClick={() => setActiveSection('laporan')}>
              Lihat Laporan
            </Button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionalComparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" vertical={false} />
                <XAxis dataKey="nama" tick={{ fontSize: 11, fill: '#718096' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718096' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E5EAF0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="fasilitas"
                  name="Jumlah Fasilitas"
                  fill="#315B72"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="kepadatan"
                  name="Kepadatan (/km²)"
                  fill="#A9C5B5"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#263445]">
              Pembaruan Data Terkini
            </h3>
            <Badge variant="primary">Log Aktivitas</Badge>
          </div>
          <div className="space-y-2.5">
            {notifications.slice(0, 5).map((n) => (
              <div
                key={n.id}
                className="p-2.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#263445] truncate">
                    {n.title}
                  </span>
                  <span className="text-[10px] text-[#718096] shrink-0">{n.timestamp}</span>
                </div>
                <p className="text-[11px] text-[#718096] leading-snug">{n.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

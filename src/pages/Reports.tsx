import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileText, Printer } from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { Badge, Button, Card, DataSourceBadge } from '@/components/ui/Primitives';
import { CATEGORY_META, FACILITY_CATEGORIES } from '@/types/gis';
import {
  exportFacilitiesToCsv,
  exportRegionalPdfReport,
  exportRegionalSummaryCsv,
} from '@/services/datasetsService';
import { formatArea, formatNumber } from '@/utils/spatial';

export function Reports() {
  const {
    facilities,
    regionalHierarchy,
    layers,
    importedDatasets,
    settings,
  } = useGis();

  const categorySummary = useMemo(() => {
    return FACILITY_CATEGORIES.map((cat) => {
      const count = facilities.filter((f) => f.category === cat).length;
      const pct = facilities.length > 0 ? Number(((count / facilities.length) * 100).toFixed(1)) : 0;
      return {
        kategori: cat,
        jumlah: count,
        persentase: pct,
        color: CATEGORY_META[cat].color,
      };
    });
  }, [facilities]);

  const districtComparison = useMemo(() => {
    return regionalHierarchy.districts.map((d) => ({
      nama: `Kec. ${d.kecamata}`,
      desa: d.subregion_count,
      fasilitas: d.facility_count,
      kepadatan: d.facility_density_per_sqkm,
      luasKm2: d.area_sqkm,
      populasi: d.population_est,
    }));
  }, [regionalHierarchy.districts]);

  const villageChartData = useMemo(() => {
    return [...regionalHierarchy.villages]
      .sort((a, b) => b.facility_count - a.facility_count)
      .map((v) => ({
        nama: v.kel_desa,
        fasilitas: v.facility_count,
        kepadatan: v.facility_density_per_sqkm,
        bangunan: v.building_count,
      }));
  }, [regionalHierarchy.villages]);

  return (
    <div className="space-y-5">
      {/* Header + Export Actions */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Laporan &amp; Statistik Geografis</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Ringkasan analitik otomatis berdasarkan data aktual fasilitas publik, wilayah administrasi,
            dan dataset di dalam sistem Regional GIS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportFacilitiesToCsv(facilities)}
          >
            <Download className="w-3.5 h-3.5" />
            CSV Fasilitas
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportRegionalSummaryCsv(regionalHierarchy.villages)}
          >
            <Download className="w-3.5 h-3.5" />
            CSV Wilayah
          </Button>
          <Button
            variant="soft"
            size="sm"
            onClick={() =>
              exportRegionalPdfReport(
                regionalHierarchy.villages,
                facilities,
                settings.agencyName
              )
            }
          >
            <FileText className="w-3.5 h-3.5" />
            Unduh PDF
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            Cetak Laporan
          </Button>
        </div>
      </Card>

      {/* Top Level Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <div className="text-xs text-[#718096]">Total Desa/Kelurahan</div>
          <div className="text-2xl font-bold text-[#263445] mt-1">
            {formatNumber(regionalHierarchy.villages.length)}
          </div>
          <div className="text-[11px] text-[#718096]">
            Dalam {regionalHierarchy.districts.length} Kecamatan
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#718096]">Total Fasilitas Publik</div>
          <div className="text-2xl font-bold text-[#315B72] mt-1">
            {formatNumber(facilities.length)}
          </div>
          <div className="text-[11px] text-[#718096]">6 Kategori Layanan Publik</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#718096]">Total Luas Cakupan</div>
          <div className="text-2xl font-bold text-[#263445] mt-1">
            {formatArea(regionalHierarchy.regencies[0]?.area_sqm || 0, settings.areaUnit)}
          </div>
          <div className="text-[11px] text-[#718096]">Poligon batas terverifikasi</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#718096]">Total Layer &amp; Dataset</div>
          <div className="text-2xl font-bold text-[#263445] mt-1">
            {formatNumber(layers.length)}
          </div>
          <div className="text-[11px] text-[#718096]">
            {importedDatasets.length} dataset impor pengguna
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#263445]">
              Distribusi Fasilitas per Kategori
            </h2>
            <p className="text-[11px] text-[#718096]">Komposisi layanan publik aktif</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categorySummary.filter((c) => c.jumlah > 0)}
                  dataKey="jumlah"
                  nameKey="kategori"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {categorySummary
                    .filter((c) => c.jumlah > 0)
                    .map((entry) => (
                      <Cell key={entry.kategori} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#263445]">
              Jumlah &amp; Kepadatan Fasilitas per Wilayah Desa
            </h2>
            <p className="text-[11px] text-[#718096]">
              Perbandingan jumlah titik fasilitas dan kepadatan per km²
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={villageChartData.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" vertical={false} />
                <XAxis dataKey="nama" tick={{ fontSize: 10, fill: '#718096' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718096' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="fasilitas" name="Jumlah Fasilitas" fill="#315B72" radius={[5, 5, 0, 0]} />
                <Bar dataKey="kepadatan" name="Kepadatan (/km²)" fill="#78AFA2" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Line Chart: District / Village Trend */}
      <Card className="p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#263445]">
            Profil Perbandingan Tingkat Kecamatan &amp; Sebaran Bangunan Terpetakan
          </h2>
          <p className="text-[11px] text-[#718096]">
            Korelasi jumlah fasilitas publik terhadap kepadatan fasilitas antar-desa
          </p>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={villageChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" />
              <XAxis dataKey="nama" tick={{ fontSize: 10, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 11, fill: '#718096' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="fasilitas"
                name="Fasilitas Publik"
                stroke="#315B72"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="kepadatan"
                name="Kepadatan (/km²)"
                stroke="#D6A66D"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Tables: Category Summary & District Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5EAF0] bg-[#F5F7FA]">
            <h3 className="text-xs font-bold text-[#263445] uppercase tracking-wider">
              Ringkasan per Kategori
            </h3>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="border-b border-[#E5EAF0] text-[#718096]">
              <tr>
                <th className="py-2.5 px-4">Kategori</th>
                <th className="py-2.5 px-3 text-right">Jumlah</th>
                <th className="py-2.5 px-4 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {categorySummary.map((row) => (
                <tr key={row.kategori}>
                  <td className="py-2.5 px-4 font-medium flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    {row.kategori}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold">{row.jumlah}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#718096]">
                    {row.persentase}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="lg:col-span-7 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5EAF0] bg-[#F5F7FA]">
            <h3 className="text-xs font-bold text-[#263445] uppercase tracking-wider">
              Ringkasan Tingkat Kecamatan
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[#E5EAF0] text-[#718096]">
                <tr>
                  <th className="py-2.5 px-4">Kecamatan</th>
                  <th className="py-2.5 px-3 text-right">Desa</th>
                  <th className="py-2.5 px-3 text-right">Luas (km²)</th>
                  <th className="py-2.5 px-3 text-right">Fasilitas</th>
                  <th className="py-2.5 px-4 text-right">Kepadatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {districtComparison.map((d) => (
                  <tr key={d.nama}>
                    <td className="py-2.5 px-4 font-semibold text-[#263445]">{d.nama}</td>
                    <td className="py-2.5 px-3 text-right">{d.desa}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatNumber(d.luasKm2, 2)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{d.fasilitas}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-[#315B72]">
                      {formatNumber(d.kepadatan, 2)} / km²
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Full Regional Summary Table */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5EAF0] bg-[#F5F7FA] flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#263445] uppercase tracking-wider">
            Tabel Ringkasan Wilayah (Desa/Kelurahan)
          </h3>
          <Badge variant="slate">{regionalHierarchy.villages.length} Wilayah</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-[#E5EAF0] text-[#718096]">
              <tr>
                <th className="py-2.5 px-4">Desa/Kelurahan</th>
                <th className="py-2.5 px-3">Kecamatan</th>
                <th className="py-2.5 px-3">Kode BPS</th>
                <th className="py-2.5 px-3 text-right">Penduduk</th>
                <th className="py-2.5 px-3 text-right">KK</th>
                <th className="py-2.5 px-3 text-right">Luas</th>
                <th className="py-2.5 px-3 text-right">Fasilitas</th>
                <th className="py-2.5 px-3 text-right">Kepadatan</th>
                <th className="py-2.5 px-3 text-right">Bangunan QGIS</th>
                <th className="py-2.5 px-4">Sumber Batas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {regionalHierarchy.villages.map((v) => (
                <tr key={v.id} className="hover:bg-[#F5F7FA]/60">
                  <td className="py-2.5 px-4 font-semibold text-[#263445]">{v.nama}</td>
                  <td className="py-2.5 px-3">{v.kecamata}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#718096]">{v.kode}</td>
                  <td className="py-2.5 px-3 text-right font-semibold">
                    {formatNumber(v.population_est)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#718096]">
                    {formatNumber(v.kk_count || 0)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {formatArea(v.area_sqm, settings.areaUnit)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#315B72]">
                    {v.facility_count}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatNumber(v.facility_density_per_sqkm, 2)} / km²
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatNumber(v.building_count)}
                  </td>
                  <td className="py-2.5 px-4">
                    <DataSourceBadge source={v.dataSource} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit3,
  Eye,
  MapPin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { CoordinatePickerMap } from '@/components/map/CoordinatePickerMap';
import {
  Badge,
  Button,
  Card,
  CategoryBadge,
  ConfirmDialog,
  DataSourceBadge,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui/Primitives';
import {
  FACILITY_CATEGORIES,
  FACILITY_SUBCATEGORIES,
  type DataSourceType,
  type FacilityCategory,
  type PublicFacility,
} from '@/types/gis';
import { exportFacilitiesToCsv } from '@/services/datasetsService';
import { validateFacilityInput } from '@/services/facilitiesService';
import { formatCoords, formatNumber } from '@/utils/spatial';

type SortKey = 'nama' | 'category' | 'kecamata' | 'kel_desa';

interface FacilityFormState {
  nama: string;
  category: FacilityCategory;
  subcategory: string;
  alamat: string;
  provinsi: string;
  kab_kota: string;
  kecamata: string;
  kel_desa: string;
  latitude: string;
  longitude: string;
  deskripsi: string;
  imageUrl: string;
  jamOperasional: string;
  kapasitas: string;
  status: PublicFacility['status'];
  dataSource: DataSourceType;
}

export function PublicFacilities() {
  const {
    facilities,
    regionalHierarchy,
    addFacility,
    updateFacility,
    deleteFacility,
    focusOnFacility,
    settings,
  } = useGis();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('Semua');
  const [kecFilter, setKecFilter] = useState<string>('Semua');
  const [sortKey, setSortKey] = useState<SortKey>('nama');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [detailModalFac, setDetailModalFac] = useState<PublicFacility | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicFacility | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const defaultDesa = regionalHierarchy.villages[0]?.kel_desa || 'Tamansari';
  const defaultKec = regionalHierarchy.villages[0]?.kecamata || 'Karanglewas';

  const [form, setForm] = useState<FacilityFormState>({
    nama: '',
    category: 'Kesehatan',
    subcategory: FACILITY_SUBCATEGORIES.Kesehatan[0],
    alamat: '',
    provinsi: 'Jawa Tengah',
    kab_kota: 'Banyumas',
    kecamata: defaultKec,
    kel_desa: defaultDesa,
    latitude: '-7.435370',
    longitude: '109.189510',
    deskripsi: '',
    imageUrl: '',
    jamOperasional: '08.00 - 16.00 WIB',
    kapasitas: 'Pelayanan Publik',
    status: 'Aktif',
    dataSource: 'Sample Data',
  });

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = facilities.filter((f) => {
      if (catFilter !== 'Semua' && f.category !== catFilter) return false;
      if (kecFilter !== 'Semua' && f.kecamata !== kecFilter) return false;
      if (q) {
        return (
          f.nama.toLowerCase().includes(q) ||
          f.alamat.toLowerCase().includes(q) ||
          f.kel_desa.toLowerCase().includes(q) ||
          f.subcategory.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const va = String(a[sortKey] || '').toLowerCase();
      const vb = String(b[sortKey] || '').toLowerCase();
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
  }, [facilities, search, catFilter, kecFilter, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedList = filteredList.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const villagesForSelectedKec = useMemo(
    () => regionalHierarchy.villages.filter((v) => v.kecamata === form.kecamata),
    [regionalHierarchy.villages, form.kecamata]
  );

  const openAddModal = () => {
    const firstVill = regionalHierarchy.villages[0];
    setEditingId(null);
    setFormErrors({});
    setForm({
      nama: '',
      category: 'Kesehatan',
      subcategory: FACILITY_SUBCATEGORIES.Kesehatan[0],
      alamat: '',
      provinsi: 'Jawa Tengah',
      kab_kota: 'Banyumas',
      kecamata: firstVill?.kecamata || 'Karanglewas',
      kel_desa: firstVill?.kel_desa || 'Tamansari',
      latitude: String(firstVill?.centroid_lat || -7.43537),
      longitude: String(firstVill?.centroid_lng || 109.18951),
      deskripsi: '',
      imageUrl: '',
      jamOperasional: '08.00 - 16.00 WIB',
      kapasitas: 'Pelayanan Publik',
      status: 'Aktif',
      dataSource: 'Sample Data',
    });
    setFormModalOpen(true);
  };

  const openEditModal = (fac: PublicFacility) => {
    setEditingId(fac.id);
    setFormErrors({});
    setForm({
      nama: fac.nama,
      category: fac.category,
      subcategory: fac.subcategory,
      alamat: fac.alamat,
      provinsi: fac.provinsi,
      kab_kota: fac.kab_kota,
      kecamata: fac.kecamata,
      kel_desa: fac.kel_desa,
      latitude: String(fac.latitude),
      longitude: String(fac.longitude),
      deskripsi: fac.deskripsi,
      imageUrl: fac.imageUrl || '',
      jamOperasional: fac.jamOperasional || '',
      kapasitas: fac.kapasitas || '',
      status: fac.status,
      dataSource: fac.dataSource,
    });
    setFormModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateFacilityInput({
      nama: form.nama,
      alamat: form.alamat,
      latitude: form.latitude,
      longitude: form.longitude,
      kecamata: form.kecamata,
      kel_desa: form.kel_desa,
    });
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const lat = Number(Number(form.latitude).toFixed(6));
    const lng = Number(Number(form.longitude).toFixed(6));
    const matchedVillage = regionalHierarchy.villages.find(
      (v) => v.kel_desa === form.kel_desa
    );

    if (editingId) {
      const existing = facilities.find((f) => f.id === editingId);
      if (existing) {
        updateFacility({
          ...existing,
          nama: form.nama.trim(),
          category: form.category,
          subcategory: form.subcategory,
          alamat: form.alamat.trim(),
          provinsi: form.provinsi.trim(),
          kab_kota: form.kab_kota.trim(),
          kecamata: form.kecamata,
          kel_desa: form.kel_desa,
          kode_kd: matchedVillage?.kode || existing.kode_kd,
          latitude: lat,
          longitude: lng,
          deskripsi: form.deskripsi.trim(),
          imageUrl: form.imageUrl.trim() || undefined,
          jamOperasional: form.jamOperasional.trim() || undefined,
          kapasitas: form.kapasitas.trim() || undefined,
          status: form.status,
          dataSource: form.dataSource,
        });
      }
    } else {
      addFacility({
        nama: form.nama.trim(),
        category: form.category,
        subcategory: form.subcategory,
        alamat: form.alamat.trim(),
        provinsi: form.provinsi.trim(),
        kab_kota: form.kab_kota.trim(),
        kecamata: form.kecamata,
        kel_desa: form.kel_desa,
        kode_kd: matchedVillage?.kode || '',
        latitude: lat,
        longitude: lng,
        deskripsi: form.deskripsi.trim(),
        imageUrl: form.imageUrl.trim() || undefined,
        jamOperasional: form.jamOperasional.trim() || undefined,
        kapasitas: form.kapasitas.trim() || undefined,
        status: form.status,
        dataSource: form.dataSource,
      });
    }

    setFormModalOpen(false);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Manajemen Fasilitas Publik</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Kelola direktori fasilitas publik lintas 6 kategori (Kesehatan, Pendidikan, Pemerintahan,
            Transportasi, Ruang Publik, dan Darurat). Perubahan langsung tersinkron ke peta.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportFacilitiesToCsv(filteredList)}
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV ({filteredList.length})
          </Button>
          <Button variant="primary" size="sm" onClick={openAddModal}>
            <Plus className="w-3.5 h-3.5" />
            Tambah Fasilitas Baru
          </Button>
        </div>
      </Card>

      {/* Filters Bar */}
      <Card className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#718096] absolute left-3 top-2.5 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama fasilitas, subkategori, alamat, atau desa..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs"
          >
            <option value="Semua">Semua Kategori ({facilities.length})</option>
            {FACILITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c} ({facilities.filter((f) => f.category === c).length})
              </option>
            ))}
          </Select>

          <Select
            value={kecFilter}
            onChange={(e) => {
              setKecFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs"
          >
            <option value="Semua">Semua Kecamatan</option>
            {regionalHierarchy.districts.map((d) => (
              <option key={d.id} value={d.kecamata}>
                Kec. {d.kecamata}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Facilities Data Table */}
      <Card className="overflow-hidden">
        {pagedList.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Tidak Ada Fasilitas yang Cocok"
            description="Ubah kata kunci pencarian atau filter kategori/kecamatan, atau tambahkan fasilitas baru."
            action={
              <Button variant="primary" size="sm" onClick={openAddModal}>
                <Plus className="w-3.5 h-3.5" />
                Tambah Fasilitas
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F7FA] border-b border-[#E5EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('nama')}
                      className="inline-flex items-center gap-1 hover:text-[#263445]"
                    >
                      Nama Fasilitas <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('category')}
                      className="inline-flex items-center gap-1 hover:text-[#263445]"
                    >
                      Kategori <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Alamat</th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('kecamata')}
                      className="inline-flex items-center gap-1 hover:text-[#263445]"
                    >
                      Wilayah (Kec / Desa) <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Koordinat</th>
                  <th className="py-3 px-3">Status Data</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0] text-xs">
                {pagedList.map((fac) => (
                  <tr key={fac.id} className="hover:bg-[#F5F7FA]/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#263445]">{fac.nama}</div>
                      <div className="text-[11px] text-[#718096]">{fac.subcategory}</div>
                    </td>
                    <td className="py-3 px-3">
                      <CategoryBadge category={fac.category} />
                    </td>
                    <td className="py-3 px-3 max-w-[220px]">
                      <div className="text-[#263445] truncate">{fac.alamat}</div>
                      <div className="text-[10px] text-[#718096]">
                        Kab. {fac.kab_kota}, {fac.provinsi}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#263445]">Desa {fac.kel_desa}</div>
                      <div className="text-[11px] text-[#718096]">Kec. {fac.kecamata}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#263445] whitespace-nowrap">
                      <div>{fac.latitude.toFixed(5)}</div>
                      <div className="text-[#718096]">{fac.longitude.toFixed(5)}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-col items-start gap-1">
                        <DataSourceBadge source={fac.dataSource} />
                        <Badge variant={fac.status === 'Aktif' ? 'green' : 'amber'}>
                          {fac.status}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => focusOnFacility(fac, true)}
                          className="p-1.5 rounded-[8px] text-[#315B72] hover:bg-[#EAF1F5]"
                          title="Lihat di Peta"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailModalFac(fac)}
                          className="p-1.5 rounded-[8px] text-[#263445] hover:bg-[#F5F7FA]"
                          title="Detail Fasilitas"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(fac)}
                          className="p-1.5 rounded-[8px] text-[#6B91A5] hover:bg-[#EAF1F5]"
                          title="Edit Fasilitas"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(fac)}
                          className="p-1.5 rounded-[8px] text-[#D98282] hover:bg-[#FDF1F1]"
                          title="Hapus Fasilitas"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredList.length > 0 && (
          <div className="px-4 py-3 border-t border-[#E5EAF0] bg-[#F5F7FA]/60 flex flex-wrap items-center justify-between gap-2 text-xs text-[#718096]">
            <div>
              Menampilkan {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filteredList.length)} dari{' '}
              {formatNumber(filteredList.length)} fasilitas
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="xs"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </Button>
              <span className="px-2 font-medium text-[#263445]">
                Hal {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="xs"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* View Detail Modal */}
      <Modal
        open={Boolean(detailModalFac)}
        onClose={() => setDetailModalFac(null)}
        title={detailModalFac?.nama || 'Detail Fasilitas'}
        subtitle={
          detailModalFac
            ? `${detailModalFac.category} • ${detailModalFac.subcategory}`
            : undefined
        }
        maxWidth="max-w-lg"
      >
        {detailModalFac && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <CategoryBadge category={detailModalFac.category} />
              <DataSourceBadge source={detailModalFac.dataSource} />
              <Badge variant={detailModalFac.status === 'Aktif' ? 'green' : 'amber'}>
                {detailModalFac.status}
              </Badge>
            </div>

            {detailModalFac.imageUrl && (
              <img
                src={detailModalFac.imageUrl}
                alt={detailModalFac.nama}
                className="w-full h-44 object-cover rounded-[10px] border border-[#E5EAF0]"
              />
            )}

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0]">
              <div>
                <div className="text-[#718096]">Provinsi / Kab</div>
                <div className="font-semibold text-[#263445]">
                  {detailModalFac.provinsi} / {detailModalFac.kab_kota}
                </div>
              </div>
              <div>
                <div className="text-[#718096]">Kecamatan / Desa</div>
                <div className="font-semibold text-[#263445]">
                  Kec. {detailModalFac.kecamata} / {detailModalFac.kel_desa}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#718096]">Alamat Lengkap</div>
                <div className="font-semibold text-[#263445]">{detailModalFac.alamat}</div>
              </div>
              <div>
                <div className="text-[#718096]">Koordinat</div>
                <div className="font-mono font-semibold text-[#263445]">
                  {formatCoords(detailModalFac.latitude, detailModalFac.longitude, settings.coordFormat)}
                </div>
              </div>
              <div>
                <div className="text-[#718096]">Jam Layanan</div>
                <div className="font-semibold text-[#263445]">
                  {detailModalFac.jamOperasional || '-'}
                </div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#263445] mb-1">Deskripsi</div>
              <p className="text-[#718096] leading-relaxed">
                {detailModalFac.deskripsi || 'Tidak ada deskripsi tambahan.'}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E5EAF0]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = detailModalFac;
                  setDetailModalFac(null);
                  openEditModal(target);
                }}
              >
                Edit Data
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const target = detailModalFac;
                  setDetailModalFac(null);
                  focusOnFacility(target, true);
                }}
              >
                Tampilkan di Peta
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Facility Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingId ? 'Edit Data Fasilitas Publik' : 'Tambah Fasilitas Publik Baru'}
        subtitle="Lengkapi atribut lokasi dan klik peta untuk memilih koordinat geografis secara presisi."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-[#263445]">Nama Fasilitas *</label>
              <Input
                value={form.nama}
                onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
                placeholder="Contoh: Puskesmas Karanglewas"
              />
              {formErrors.nama && <p className="text-[11px] text-[#A24E4E]">{formErrors.nama}</p>}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Kategori *</label>
              <Select
                value={form.category}
                onChange={(e) => {
                  const cat = e.target.value as FacilityCategory;
                  setForm((f) => ({
                    ...f,
                    category: cat,
                    subcategory: FACILITY_SUBCATEGORIES[cat][0],
                  }));
                }}
                className="w-full"
              >
                {FACILITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Subkategori *</label>
              <Select
                value={form.subcategory}
                onChange={(e) => setForm((f) => ({ ...f, subcategory: e.target.value }))}
                className="w-full"
              >
                {FACILITY_SUBCATEGORIES[form.category].map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-[#263445]">Alamat Lengkap *</label>
              <Input
                value={form.alamat}
                onChange={(e) => setForm((f) => ({ ...f, alamat: e.target.value }))}
                placeholder="Jl. Raya Tamansari No. 10..."
              />
              {formErrors.alamat && (
                <p className="text-[11px] text-[#A24E4E]">{formErrors.alamat}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Provinsi</label>
              <Input
                value={form.provinsi}
                onChange={(e) => setForm((f) => ({ ...f, provinsi: e.target.value }))}
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Kabupaten/Kota</label>
              <Input
                value={form.kab_kota}
                onChange={(e) => setForm((f) => ({ ...f, kab_kota: e.target.value }))}
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Kecamatan *</label>
              <Select
                value={form.kecamata}
                onChange={(e) => {
                  const kec = e.target.value;
                  const firstVill = regionalHierarchy.villages.find((v) => v.kecamata === kec);
                  setForm((f) => ({
                    ...f,
                    kecamata: kec,
                    kel_desa: firstVill?.kel_desa || '',
                    latitude: firstVill ? String(firstVill.centroid_lat) : f.latitude,
                    longitude: firstVill ? String(firstVill.centroid_lng) : f.longitude,
                  }));
                }}
                className="w-full"
              >
                {regionalHierarchy.districts.map((d) => (
                  <option key={d.id} value={d.kecamata}>
                    Kec. {d.kecamata}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Kelurahan / Desa *</label>
              <Select
                value={form.kel_desa}
                onChange={(e) => {
                  const desa = e.target.value;
                  const vill = villagesForSelectedKec.find((v) => v.kel_desa === desa);
                  setForm((f) => ({
                    ...f,
                    kel_desa: desa,
                    latitude: vill ? String(vill.centroid_lat) : f.latitude,
                    longitude: vill ? String(vill.centroid_lng) : f.longitude,
                  }));
                }}
                className="w-full"
              >
                {villagesForSelectedKec.map((v) => (
                  <option key={v.id} value={v.kel_desa}>
                    {v.kel_desa}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Lintang (Latitude) *</label>
              <Input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
              />
              {formErrors.latitude && (
                <p className="text-[11px] text-[#A24E4E]">{formErrors.latitude}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Bujur (Longitude) *</label>
              <Input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
              />
              {formErrors.longitude && (
                <p className="text-[11px] text-[#A24E4E]">{formErrors.longitude}</p>
              )}
            </div>

            {/* Interactive Coordinate Picker */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="font-semibold text-[#263445]">
                Pilih Koordinat Langsung di Peta
              </label>
              <CoordinatePickerMap
                latitude={Number(form.latitude)}
                longitude={Number(form.longitude)}
                onChange={(lat, lng) =>
                  setForm((f) => ({
                    ...f,
                    latitude: String(lat),
                    longitude: String(lng),
                  }))
                }
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Sumber Data</label>
              <Select
                value={form.dataSource}
                onChange={(e) =>
                  setForm((f) => ({ ...f, dataSource: e.target.value as DataSourceType }))
                }
                className="w-full"
              >
                <option value="Sample Data">Data Sampel (Sample Data)</option>
                <option value="Verified Data">Data Terverifikasi (Verified Data)</option>
                <option value="Imported Data">Data Impor (Imported Data)</option>
                <option value="External Data">Data Eksternal (External Data)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Status Operasional</label>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as PublicFacility['status'],
                  }))
                }
                className="w-full"
              >
                <option value="Aktif">Aktif</option>
                <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                <option value="Terjadwal">Terjadwal</option>
              </Select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-[#263445]">URL Gambar (Opsional)</label>
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-[#263445]">Deskripsi Fasilitas</label>
              <Textarea
                rows={3}
                value={form.deskripsi}
                onChange={(e) => setForm((f) => ({ ...f, deskripsi: e.target.value }))}
                placeholder="Uraian layanan, kapasitas, atau catatan penting..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5EAF0]">
            <Button type="button" variant="outline" size="sm" onClick={() => setFormModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingId ? 'Simpan Perubahan' : 'Simpan & Tampilkan di Peta'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Fasilitas Publik?"
        message={`Apakah Anda yakin ingin menghapus "${deleteTarget?.nama}"? Penanda fasilitas ini juga akan dihapus dari peta interaktif.`}
        confirmLabel="Ya, Hapus"
        onConfirm={() => {
          if (deleteTarget) deleteFacility(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

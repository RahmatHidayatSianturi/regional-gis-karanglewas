import React, { useState } from 'react';
import { RotateCcw, ShieldCheck, Sliders } from 'lucide-react';
import { useGis } from '@/context/GisContext';
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
  ToggleSwitch,
} from '@/components/ui/Primitives';
import type { BasemapId } from '@/types/gis';

export function Settings() {
  const { settings, updateSettings, resetAllDemoData } = useGis();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="space-y-5 max-w-4xl">
      <Card className="p-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Pengaturan Sistem</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Konfigurasi preferensi tampilan peta, satuan geospasial, profil analis, dan pengelolaan
            data lokal.
          </p>
        </div>
        <div className="h-10 w-10 rounded-[12px] bg-[#EAF1F5] text-[#315B72] flex items-center justify-center">
          <Sliders className="w-5 h-5" />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Map & Spatial Display */}
        <Card className="p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-[#263445]">Preferensi Peta &amp; Satuan</h2>

          <div className="space-y-1">
            <label className="font-semibold text-[#263445]">Peta Dasar Bawaan</label>
            <Select
              value={settings.defaultBasemap}
              onChange={(e) =>
                updateSettings({ defaultBasemap: e.target.value as BasemapId })
              }
              className="w-full"
            >
              <option value="osm">OpenStreetMap</option>
              <option value="satellite">Satelit</option>
              <option value="google">Google Maps</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-[#263445]">Format Koordinat</label>
            <Select
              value={settings.coordFormat}
              onChange={(e) =>
                updateSettings({ coordFormat: e.target.value as 'DD' | 'DMS' })
              }
              className="w-full"
            >
              <option value="DD">Desimal Derajat (DD: -7.435370, 109.189510)</option>
              <option value="DMS">Derajat Menit Detik (DMS: 7°26&apos;07&quot; LS)</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Satuan Luas</label>
              <Select
                value={settings.areaUnit}
                onChange={(e) =>
                  updateSettings({ areaUnit: e.target.value as 'sqkm' | 'ha' })
                }
                className="w-full"
              >
                <option value="sqkm">Kilometer Persegi (km²)</option>
                <option value="ha">Hektare (ha)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Satuan Jarak</label>
              <Select
                value={settings.distanceUnit}
                onChange={(e) =>
                  updateSettings({ distanceUnit: e.target.value as 'km' | 'm' })
                }
                className="w-full"
              >
                <option value="km">Kilometer (km)</option>
                <option value="m">Meter (m)</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-[#263445]">Radius Buffer Bawaan (meter)</label>
            <Input
              type="number"
              min={50}
              max={10000}
              step={50}
              value={settings.defaultBufferMeters}
              onChange={(e) =>
                updateSettings({ defaultBufferMeters: Number(e.target.value) || 500 })
              }
            />
          </div>

          <div className="pt-2 border-t border-[#E5EAF0] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-[#263445]">Klastering Penanda Peta</div>
                <div className="text-[11px] text-[#718096]">
                  Gabungkan penanda berdekatan saat zoom jauh
                </div>
              </div>
              <ToggleSwitch
                checked={settings.enableClustering}
                onChange={(val) => updateSettings({ enableClustering: val })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-[#263445]">Label Wilayah di Peta</div>
                <div className="text-[11px] text-[#718096]">
                  Tampilkan tooltip nama desa saat kursor melintasi batas
                </div>
              </div>
              <ToggleSwitch
                checked={settings.showRegionLabels}
                onChange={(val) => updateSettings({ showRegionLabels: val })}
              />
            </div>
          </div>
        </Card>

        {/* Analyst Profile & Data Integrity */}
        <div className="space-y-4">
          <Card className="p-5 space-y-3.5 text-xs">
            <h2 className="text-sm font-bold text-[#263445]">Profil Analis &amp; Instansi</h2>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Nama Pengguna</label>
              <Input
                value={settings.analystName}
                onChange={(e) => updateSettings({ analystName: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Jabatan / Peran</label>
              <Input
                value={settings.analystRole}
                onChange={(e) => updateSettings({ analystRole: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Instansi / Organisasi</label>
              <Input
                value={settings.agencyName}
                onChange={(e) => updateSettings({ agencyName: e.target.value })}
              />
            </div>
          </Card>

          <Card className="p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-[#315B72] font-bold text-sm">
              <ShieldCheck className="w-4 h-4" />
              Integritas &amp; Sumber Data Geografis
            </div>
            <p className="text-[#718096] leading-relaxed">
              Batas wilayah administrasi desa dan tapak bangunan pada aplikasi ini bersumber dari
              ekspor QGIS lokal terverifikasi Kecamatan Karanglewas (Desa Kediri, Desa Pangebatan,
              Desa Tamansari, dan Desa Karanglewas Kidul), Kabupaten Banyumas. Titik fasilitas publik
              awal ditandai sebagai <strong>Data Sampel</strong> untuk keperluan demonstrasi, sementara
              peta dasar disediakan oleh <strong>OpenStreetMap contributors</strong>, CARTO, dan Esri.
            </p>
            <div className="pt-2 border-t border-[#E5EAF0] flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#263445]">Reset Penyimpanan Lokal</div>
                <div className="text-[11px] text-[#718096]">
                  Kembalikan seluruh fasilitas, impor dataset, dan pengaturan ke kondisi awal
                </div>
              </div>
              <Button
                variant="danger"
                size="xs"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Seluruh Data Demo?"
        message="Semua fasilitas yang ditambahkan/diedit, dataset yang diimpor, dan preferensi layer lokal akan dikembalikan ke data awal."
        confirmLabel="Ya, Reset Sekarang"
        onConfirm={() => {
          resetAllDemoData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}

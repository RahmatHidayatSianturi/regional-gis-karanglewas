import React, { useState } from 'react';
import {
  Clock,
  ExternalLink,
  MapPin,
  Radar,
  X,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { InteractiveLeafletMap } from '@/components/map/InteractiveLeafletMap';
import {
  Badge,
  Button,
  Card,
  CategoryBadge,
  DataSourceBadge,
} from '@/components/ui/Primitives';
import { formatArea, formatCoords } from '@/utils/spatial';

export function InteractiveMap() {
  const {
    selectedFacility,
    setSelectedFacility,
    selectedRegion,
    setActiveSection,
    settings,
    filteredFacilities,
  } = useGis();
  const [showSidePanel, setShowSidePanel] = useState(true);

  return (
    <div className="space-y-3 h-full flex flex-col">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-[#263445]">Peta Interaktif Regional</h1>
          <p className="text-xs text-[#718096]">
            Menampilkan {filteredFacilities.length} fasilitas publik &amp; batas administrasi wilayah terverifikasi
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedRegion && (
            <Badge variant="primary">
              Wilayah Dipilih: {selectedRegion.nama} ({formatArea(selectedRegion.area_sqm, settings.areaUnit)})
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSidePanel((v) => !v)}
          >
            {showSidePanel ? 'Sembunyikan Panel Info' : 'Tampilkan Panel Info'}
          </Button>
        </div>
      </div>

      {/* Main Map + Optional Side Detail Panel */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[560px]">
        <div className={showSidePanel && selectedFacility ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'}>
          <InteractiveLeafletMap
            heightClass="h-[calc(100vh-11.5rem)] min-h-[540px]"
            onInspectFacility={() => setShowSidePanel(true)}
          />
        </div>

        {showSidePanel && selectedFacility && (
          <Card className="lg:col-span-4 xl:col-span-3 p-4 flex flex-col justify-between gap-4 overflow-y-auto max-h-[calc(100vh-11.5rem)]">
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <CategoryBadge category={selectedFacility.category} />
                  <h2 className="text-base font-bold text-[#263445] leading-snug">
                    {selectedFacility.nama}
                  </h2>
                  <p className="text-xs text-[#718096]">{selectedFacility.subcategory}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFacility(null)}
                  className="p-1.5 rounded-[9px] text-[#718096] hover:bg-[#F5F7FA] hover:text-[#263445]"
                  aria-label="Tutup panel fasilitas"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedFacility.imageUrl && (
                <img
                  src={selectedFacility.imageUrl}
                  alt={selectedFacility.nama}
                  className="w-full h-36 object-cover rounded-[10px] border border-[#E5EAF0]"
                />
              )}

              <div className="flex flex-wrap gap-1.5">
                <DataSourceBadge source={selectedFacility.dataSource} />
                <Badge variant={selectedFacility.status === 'Aktif' ? 'green' : 'amber'}>
                  {selectedFacility.status}
                </Badge>
              </div>

              <div className="rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] p-3 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#315B72] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#263445]">Alamat &amp; Wilayah</div>
                    <div className="text-[#718096]">{selectedFacility.alamat}</div>
                    <div className="text-[#718096] mt-0.5">
                      Desa {selectedFacility.kel_desa}, Kec. {selectedFacility.kecamata}, Kab.{' '}
                      {selectedFacility.kab_kota}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#315B72] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#263445]">Jam Operasional &amp; Kapasitas</div>
                    <div className="text-[#718096]">
                      {selectedFacility.jamOperasional || '-'} • {selectedFacility.kapasitas || '-'}
                    </div>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-[#E5EAF0] font-mono text-[11px] text-[#263445]">
                  {formatCoords(
                    selectedFacility.latitude,
                    selectedFacility.longitude,
                    settings.coordFormat
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#263445]">Deskripsi Fasilitas</div>
                <p className="text-xs text-[#718096] leading-relaxed">
                  {selectedFacility.deskripsi || 'Tidak ada catatan tambahan.'}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#E5EAF0]">
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => setActiveSection('analisis')}
              >
                <Radar className="w-3.5 h-3.5" />
                Analisis Buffer &amp; Kedekatan
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setActiveSection('fasilitas')}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Kelola di Modul Fasilitas
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

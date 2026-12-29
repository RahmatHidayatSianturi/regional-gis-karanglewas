import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers as LayersIcon,
  LocateFixed,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { InteractiveLeafletMap } from '@/components/map/InteractiveLeafletMap';
import {
  Badge,
  Button,
  Card,
  DataSourceBadge,
  ToggleSwitch,
} from '@/components/ui/Primitives';
import { formatNumber } from '@/utils/spatial';

export function LayerManagement() {
  const {
    layers,
    toggleLayerVisibility,
    setLayerOpacity,
    updateLayerMetadata,
    moveLayerOrder,
    focusOnLayer,
  } = useGis();

  const [groupFilter, setGroupFilter] = useState<string>('Semua');

  const visibleCount = layers.filter((l) => l.visible).length;
  const groups = ['Semua', 'Batas Administrasi', 'Fasilitas Publik', 'Demografi & Infrastruktur', 'Dataset Impor'];

  const displayedLayers = layers.filter(
    (l) => groupFilter === 'Semua' || l.group === groupFilter
  );

  return (
    <div className="space-y-4">
      <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Manajemen Layer GIS</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Atur visibilitas, warna simbol, opasitas, dan urutan layer geospasial. Setiap perubahan
            langsung memperbarui tampilan peta secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary">
            <LayersIcon className="w-3 h-3" />
            {visibleCount} / {layers.length} Layer Aktif
          </Badge>
        </div>
      </Card>

      {/* Group Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {groups.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroupFilter(g)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              groupFilter === g
                ? 'bg-[#315B72] text-white border-[#315B72]'
                : 'bg-white text-[#263445] border-[#E5EAF0] hover:bg-[#EAF1F5]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Layer Cards List */}
        <div className="xl:col-span-6 space-y-3 max-h-[650px] overflow-y-auto pr-1">
          {displayedLayers.map((layer, index) => (
            <Card key={layer.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex flex-col items-center gap-1 shrink-0">
                    <input
                      type="color"
                      aria-label={`Warna layer ${layer.name}`}
                      value={layer.color}
                      onChange={(e) =>
                        updateLayerMetadata(layer.id, { color: e.target.value })
                      }
                      className="w-7 h-7 rounded-[8px] border border-[#E5EAF0] cursor-pointer bg-white p-0.5"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-[#263445] truncate">
                        {layer.name}
                      </h3>
                      <DataSourceBadge source={layer.dataSource} />
                    </div>
                    <p className="text-[11px] text-[#718096] mt-0.5 leading-relaxed">
                      {layer.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] text-[#718096]">
                      <Badge variant="slate">{layer.group}</Badge>
                      <span>Tipe: {layer.geometryType}</span>
                      <span>•</span>
                      <span>{formatNumber(layer.features.length)} fitur</span>
                      <span>•</span>
                      <span>CRS: {layer.crs}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ToggleSwitch
                    checked={layer.visible}
                    onChange={() => toggleLayerVisibility(layer.id)}
                    label={`Tampilkan layer ${layer.name}`}
                  />
                </div>
              </div>

              {/* Opacity + Ordering + Zoom Controls */}
              <div className="pt-2.5 border-t border-[#E5EAF0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
                  <span className="text-[11px] font-medium text-[#718096] w-14">
                    Opasitas
                  </span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={layer.opacity}
                    onChange={(e) => setLayerOpacity(layer.id, Number(e.target.value))}
                    className="flex-1 accent-[#315B72] cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-[#263445] w-9 text-right">
                    {Math.round(layer.opacity * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={index === 0}
                    onClick={() => moveLayerOrder(layer.id, 'up')}
                    title="Naikkan urutan layer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={index === displayedLayers.length - 1}
                    onClick={() => moveLayerOrder(layer.id, 'down')}
                    title="Turunkan urutan layer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={layer.features.length === 0}
                    onClick={() => focusOnLayer(layer.id)}
                    title="Fokus peta ke layer ini"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    Fokus
                  </Button>
                  <Button
                    variant="soft"
                    size="xs"
                    onClick={() => toggleLayerVisibility(layer.id)}
                  >
                    {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {layer.visible ? 'Aktif' : 'Nonaktif'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Live Map Preview */}
        <div className="xl:col-span-6">
          <Card className="p-3.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-[#263445]">
                Pratinjau Peta Layer Langsung
              </span>
              <span className="text-[11px] text-[#718096]">
                Menampilkan poligon tapak bangunan 4 desa Kecamatan Karanglewas
              </span>
            </div>
            <InteractiveLeafletMap heightClass="h-[590px]" compact />
          </Card>
        </div>
      </div>
    </div>
  );
}

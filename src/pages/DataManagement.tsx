import React, { useMemo, useState } from 'react';
import type { FeatureCollection } from 'geojson';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileUp,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import {
  Badge,
  Button,
  Card,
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
  type FacilityCategory,
  type ImportedDataset,
} from '@/types/gis';
import {
  convertCsvRowsToFeatures,
  parseCsvForPreview,
  triggerFileDownload,
  validateAndNormalizeGeoJson,
  type ParsedCsvPreview,
} from '@/services/datasetsService';
import { formatNumber } from '@/utils/spatial';

export function DataManagement() {
  const {
    importedDatasets,
    addImportedDataset,
    deleteImportedDataset,
    focusOnLayer,
    layers,
  } = useGis();

  const [uploadTab, setUploadTab] = useState<'geojson' | 'csv'>('geojson');
  const [datasetName, setDatasetName] = useState('');
  const [datasetDesc, setDatasetDesc] = useState('');
  const [datasetCategory, setDatasetCategory] = useState<string>('Kesehatan');

  // GeoJSON Staging
  const [geoJsonPreview, setGeoJsonPreview] = useState<{
    features: ReturnType<typeof validateAndNormalizeGeoJson>['features'];
    geometryTypes: string[];
    warnings: string[];
  } | null>(null);

  // CSV Staging
  const [csvPreview, setCsvPreview] = useState<ParsedCsvPreview | null>(null);
  const [latCol, setLatCol] = useState('');
  const [lngCol, setLngCol] = useState('');
  const [nameCol, setNameCol] = useState('');
  const [addressCol, setAddressCol] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Dataset Table Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('Semua');
  const [previewDataset, setPreviewDataset] = useState<ImportedDataset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ImportedDataset | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const baseName = file.name.replace(/\.(geojson|json|csv)$/i, '');
    if (!datasetName) setDatasetName(baseName);

    try {
      if (uploadTab === 'geojson') {
        const layerId = `impor-${Date.now()}`;
        const validated = validateAndNormalizeGeoJson(text, layerId, datasetCategory);
        setGeoJsonPreview(validated);
        setCsvPreview(null);
      } else {
        const parsed = parseCsvForPreview(text);
        setCsvPreview(parsed);
        setLatCol(parsed.detectedLatCol);
        setLngCol(parsed.detectedLngCol);
        setNameCol(parsed.detectedNameCol);
        setAddressCol(parsed.detectedAddressCol);
        setGeoJsonPreview(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memvalidasi berkas.');
      setGeoJsonPreview(null);
      setCsvPreview(null);
    }
    e.target.value = '';
  };

  const handleCommitImport = () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const finalName = datasetName.trim() || `Dataset Impor ${importedDatasets.length + 1}`;
    const layerId = `impor-${Date.now()}`;

    try {
      if (uploadTab === 'geojson' && geoJsonPreview) {
        const fc: FeatureCollection = {
          type: 'FeatureCollection',
          features: geoJsonPreview.features,
        };
        const ds: ImportedDataset = {
          id: `ds-${Date.now()}`,
          layerId,
          name: finalName,
          description: datasetDesc.trim() || 'Dataset GeoJSON impor pengguna.',
          format: 'GeoJSON',
          category: datasetCategory as ImportedDataset['category'],
          featureCount: geoJsonPreview.features.length,
          geometryTypes: geoJsonPreview.geometryTypes,
          dataSource: 'Imported Data',
          uploadedAt: new Date().toLocaleDateString('id-ID'),
          crs: 'EPSG:4326',
          geojson: fc,
        };
        addImportedDataset(ds);
        setGeoJsonPreview(null);
        setDatasetName('');
        setDatasetDesc('');
        setSuccessMsg(
          `Berhasil mengimpor "${ds.name}" (${ds.featureCount} fitur). Layer kini tampil di Peta Interaktif & Manajemen Layer.`
        );
      } else if (uploadTab === 'csv' && csvPreview) {
        if (!latCol || !lngCol) {
          setErrorMsg('Pilih kolom Latitude dan Longitude terlebih dahulu.');
          return;
        }
        const converted = convertCsvRowsToFeatures(csvPreview.rows, {
          latCol,
          lngCol,
          nameCol: nameCol || csvPreview.headers[0],
          addressCol,
          category: datasetCategory as FacilityCategory,
          layerId,
        });
        const fc: FeatureCollection = {
          type: 'FeatureCollection',
          features: converted.features,
        };
        const ds: ImportedDataset = {
          id: `ds-${Date.now()}`,
          layerId,
          name: finalName,
          description:
            datasetDesc.trim() ||
            `Dataset CSV impor (${converted.features.length} titik valid${
              converted.invalidRows ? `, ${converted.invalidRows} baris dilewati` : ''
            }).`,
          format: 'CSV',
          category: datasetCategory as ImportedDataset['category'],
          featureCount: converted.features.length,
          geometryTypes: ['Point'],
          dataSource: 'Imported Data',
          uploadedAt: new Date().toLocaleDateString('id-ID'),
          crs: 'EPSG:4326',
          geojson: fc,
        };
        addImportedDataset(ds);
        setCsvPreview(null);
        setDatasetName('');
        setDatasetDesc('');
        setSuccessMsg(
          `Berhasil mengimpor "${ds.name}" (${ds.featureCount} titik valid). Layer telah ditambahkan ke peta.`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengimpor dataset.');
    }
  };

  const downloadSampleCsv = () => {
    const sample = [
      'nama,kategori,alamat,latitude,longitude',
      'Posyandu Melati Tamansari,Kesehatan,Jl. Tamansari Karanglewas,-7.4342,109.1889',
      'Taman Baca Kediri,Pendidikan,Desa Kediri Karanglewas,-7.4465,109.1995',
      'Pos Ronda Pangebatan,Darurat,Desa Pangebatan Karanglewas,-7.4375,109.2055',
    ].join('\n');
    triggerFileDownload('contoh_dataset_fasilitas.csv', sample, 'text/csv;charset=utf-8;');
  };

  const downloadSampleGeoJson = () => {
    const sample = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            nama: 'Zona Layanan Prioritas Karanglewas',
            category: 'Infrastruktur',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [109.19, -7.438],
                [109.202, -7.438],
                [109.202, -7.43],
                [109.19, -7.43],
                [109.19, -7.438],
              ],
            ],
          },
        },
      ],
    };
    triggerFileDownload(
      'contoh_zona_karanglewas.geojson',
      JSON.stringify(sample, null, 2),
      'application/geo+json'
    );
  };

  const filteredDatasets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return importedDatasets.filter((d) => {
      if (catFilter !== 'Semua' && d.category !== catFilter) return false;
      if (q) {
        return (
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.format.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [importedDatasets, searchQuery, catFilter]);

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Manajemen Dataset Geografis</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Unggah dataset GeoJSON (Point, LineString, Polygon, Multi*) atau CSV berkoordinat,
            validasi geometri, pratinjau atribut, dan tampilkan langsung ke peta.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="xs" onClick={downloadSampleCsv}>
            Unduh Contoh CSV
          </Button>
          <Button variant="outline" size="xs" onClick={downloadSampleGeoJson}>
            Unduh Contoh GeoJSON
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Upload & Validation Panel */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] pb-3">
            <button
              type="button"
              onClick={() => {
                setUploadTab('geojson');
                setErrorMsg(null);
              }}
              className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                uploadTab === 'geojson'
                  ? 'bg-[#315B72] text-white'
                  : 'bg-[#F5F7FA] text-[#263445] hover:bg-[#EAF1F5]'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              Unggah GeoJSON
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadTab('csv');
                setErrorMsg(null);
              }}
              className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                uploadTab === 'csv'
                  ? 'bg-[#315B72] text-white'
                  : 'bg-[#F5F7FA] text-[#263445] hover:bg-[#EAF1F5]'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Unggah CSV (Lat/Lng)
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-[10px] bg-[#FDF1F1] border border-[#F0CACA] text-xs text-[#A24E4E] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-[10px] bg-[#EFF6F2] border border-[#C9DED4] text-xs text-[#4B7563] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Nama Dataset</label>
              <Input
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                placeholder="Contoh: Posyandu Desa Tamansari 2026"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Kategori Dataset</label>
              <Select
                value={datasetCategory}
                onChange={(e) => setDatasetCategory(e.target.value)}
                className="w-full"
              >
                {FACILITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Batas Wilayah">Batas Wilayah</option>
                <option value="Infrastruktur">Infrastruktur</option>
                <option value="Lainnya">Lainnya</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-[#263445]">Deskripsi Metadata</label>
              <Textarea
                rows={2}
                value={datasetDesc}
                onChange={(e) => setDatasetDesc(e.target.value)}
                placeholder="Sumber data, tahun survei, atau catatan atribut..."
              />
            </div>

            <label className="block border-2 border-dashed border-[#C9DBE5] hover:border-[#315B72] bg-[#F5F7FA] rounded-[12px] p-5 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept={uploadTab === 'geojson' ? '.geojson,.json' : '.csv'}
                onChange={handleFileSelect}
                className="hidden"
              />
              <FileUp className="w-6 h-6 text-[#315B72] mx-auto mb-1.5" />
              <div className="text-xs font-semibold text-[#263445]">
                Pilih Berkas {uploadTab === 'geojson' ? '.geojson / .json' : '.csv'}
              </div>
              <div className="text-[11px] text-[#718096] mt-0.5">
                {uploadTab === 'geojson'
                  ? 'Mendukung Point, LineString, Polygon, MultiPoint, MultiLineString, MultiPolygon'
                  : 'CSV dengan kolom Latitude & Longitude (WGS84)'}
              </div>
            </label>

            {/* GeoJSON Validation Preview */}
            {geoJsonPreview && (
              <div className="p-3.5 rounded-[10px] bg-[#EAF1F5]/70 border border-[#C9DBE5] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#315B72]">Validasi GeoJSON Sukses</span>
                  <Badge variant="green">{geoJsonPreview.features.length} fitur</Badge>
                </div>
                <div className="text-[11px] text-[#263445]">
                  Tipe Geometri: {geoJsonPreview.geometryTypes.join(', ')}
                </div>
                {geoJsonPreview.warnings.length > 0 && (
                  <div className="text-[10px] text-[#9B6D34]">
                    {geoJsonPreview.warnings.length} fitur dilewati karena geometri kosong.
                  </div>
                )}
                <Button variant="primary" size="sm" className="w-full" onClick={handleCommitImport}>
                  Impor &amp; Tampilkan di Peta
                </Button>
              </div>
            )}

            {/* CSV Column Mapping & Preview */}
            {csvPreview && (
              <div className="p-3.5 rounded-[10px] bg-[#EAF1F5]/70 border border-[#C9DBE5] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#315B72]">Pemetaan Kolom CSV</span>
                  <Badge variant="primary">{csvPreview.rows.length} baris</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#263445]">Kolom Latitude *</label>
                    <Select value={latCol} onChange={(e) => setLatCol(e.target.value)} className="w-full text-xs">
                      <option value="">-- Pilih --</option>
                      {csvPreview.headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#263445]">Kolom Longitude *</label>
                    <Select value={lngCol} onChange={(e) => setLngCol(e.target.value)} className="w-full text-xs">
                      <option value="">-- Pilih --</option>
                      {csvPreview.headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#263445]">Kolom Nama</label>
                    <Select value={nameCol} onChange={(e) => setNameCol(e.target.value)} className="w-full text-xs">
                      {csvPreview.headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#263445]">Kolom Alamat</label>
                    <Select value={addressCol} onChange={(e) => setAddressCol(e.target.value)} className="w-full text-xs">
                      <option value="">(Opsional)</option>
                      {csvPreview.headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="max-h-32 overflow-auto rounded-[8px] border border-[#E5EAF0] bg-white">
                  <table className="w-full text-[10px]">
                    <thead className="bg-[#F5F7FA] text-[#718096]">
                      <tr>
                        {csvPreview.headers.slice(0, 4).map((h) => (
                          <th key={h} className="px-2 py-1 text-left font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAF0]">
                      {csvPreview.rows.slice(0, 4).map((row, idx) => (
                        <tr key={idx}>
                          {csvPreview.headers.slice(0, 4).map((h) => (
                            <td key={h} className="px-2 py-1 truncate max-w-[100px]">{row[h]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Button variant="primary" size="sm" className="w-full" onClick={handleCommitImport}>
                  Validasi &amp; Impor ke Peta
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* Dataset Directory Panel */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#263445]">
                Katalog Dataset Terpasang &amp; Impor
              </h2>
              <p className="text-[11px] text-[#718096]">
                {layers.length} layer aktif di sistem ({importedDatasets.length} dataset impor pengguna)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-44">
                <Search className="w-3.5 h-3.5 text-[#718096] absolute left-2.5 top-2.5" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari dataset..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <Select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="Semua">Semua Kategori</option>
                {FACILITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="Batas Wilayah">Batas Wilayah</option>
                <option value="Infrastruktur">Infrastruktur</option>
              </Select>
            </div>
          </div>

          {filteredDatasets.length === 0 ? (
            <EmptyState
              icon={Database}
              title="Belum Ada Dataset Impor Pengguna"
              description="Unggah berkas GeoJSON atau CSV di panel sebelah kiri untuk memvisualisasikan dataset baru di peta."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredDatasets.map((ds) => (
                <div
                  key={ds.id}
                  className="p-3.5 rounded-[11px] border border-[#E5EAF0] bg-[#F5F7FA]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#263445]">{ds.name}</span>
                      <Badge variant="slate">{ds.format}</Badge>
                      <DataSourceBadge source={ds.dataSource} />
                    </div>
                    <p className="text-xs text-[#718096] truncate">{ds.description}</p>
                    <div className="text-[11px] text-[#718096] flex flex-wrap gap-2">
                      <span>Kategori: {ds.category}</span>
                      <span>•</span>
                      <span>{formatNumber(ds.featureCount)} fitur ({ds.geometryTypes.join(', ')})</span>
                      <span>•</span>
                      <span>Diunggah: {ds.uploadedAt}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setPreviewDataset(ds)}
                    >
                      Pratinjau
                    </Button>
                    <Button
                      variant="soft"
                      size="xs"
                      onClick={() => focusOnLayer(ds.layerId)}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Peta
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => setDeleteTarget(ds)}
                      className="text-[#A24E4E] hover:bg-[#FDF1F1]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Built-in Verified & Sample Datasets Overview */}
          <div className="pt-3 border-t border-[#E5EAF0] space-y-2">
            <div className="text-xs font-semibold text-[#263445]">
              Dataset Dasar Terintegrasi (QGIS &amp; Sampel)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {layers
                .filter((l) => l.group !== 'Dataset Impor')
                .slice(0, 4)
                .map((l) => (
                  <div
                    key={l.id}
                    className="p-2.5 rounded-[10px] border border-[#E5EAF0] bg-white flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#263445] truncate">{l.name}</div>
                      <div className="text-[10px] text-[#718096]">
                        {formatNumber(l.features.length)} fitur • {l.crs}
                      </div>
                    </div>
                    <DataSourceBadge source={l.dataSource} />
                  </div>
                ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewDataset)}
        onClose={() => setPreviewDataset(null)}
        title={`Pratinjau Dataset: ${previewDataset?.name}`}
        subtitle={previewDataset ? `${previewDataset.format} • ${previewDataset.featureCount} fitur` : undefined}
        maxWidth="max-w-3xl"
      >
        {previewDataset && (
          <div className="overflow-x-auto max-h-96 border border-[#E5EAF0] rounded-[10px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F7FA] border-b border-[#E5EAF0] text-[#718096]">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2">Geometri</th>
                  <th className="px-3 py-2">Koordinat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {previewDataset.geojson.features.slice(0, 25).map((ft, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-mono text-[11px]">{String(ft.properties?.feature_id || idx + 1)}</td>
                    <td className="px-3 py-2 font-medium">{String(ft.properties?.nama || '-')}</td>
                    <td className="px-3 py-2">{String(ft.properties?.category || '-')}</td>
                    <td className="px-3 py-2">{ft.geometry?.type}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      {ft.properties?.centroid_lat}, {ft.properties?.centroid_lng}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Dataset Impor?"
        message={`Dataset "${deleteTarget?.name}" akan dihapus dari peta, katalog dataset, dan manajemen layer.`}
        onConfirm={() => {
          if (deleteTarget) deleteImportedDataset(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

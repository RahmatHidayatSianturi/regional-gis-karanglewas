import React, { useMemo, useState } from 'react';
import * as turf from '@turf/turf';
import {
  CircleDot,
  Flame,
  LocateFixed,
  MapPin,
  Radar,
  Ruler,
  Square,
  Trash2,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import { InteractiveLeafletMap } from '@/components/map/InteractiveLeafletMap';
import {
  Badge,
  Button,
  Card,
  CategoryBadge,
  Input,
  Select,
} from '@/components/ui/Primitives';
import { FACILITY_CATEGORIES, type PublicFacility } from '@/types/gis';
import {
  createGeodesicBuffer,
  findContainingRegion,
  findFacilitiesWithinBuffer,
  findProximityFacilities,
  formatArea,
  formatCoords,
  formatDistance,
  formatNumber,
  measureDistanceAndBearing,
  measurePolygonGeodesic,
} from '@/utils/spatial';
import { cn } from '@/utils/cn';

type AnalysisMode = 'buffer' | 'distance' | 'area' | 'pip' | 'distribution' | 'proximity';

export function SpatialAnalysis() {
  const {
    facilities,
    boundaryFeatures,
    selectedFacility,
    setAnalysisOverlay,
    settings,
    focusOnFacility,
  } = useGis();

  const [mode, setMode] = useState<AnalysisMode>('buffer');

  // A. Buffer state
  const [bufferOriginType, setBufferOriginType] = useState<'facility' | 'map'>('facility');
  const [bufferFacilityId, setBufferFacilityId] = useState<string>(
    selectedFacility?.id || facilities[0]?.id || ''
  );
  const [bufferRadius, setBufferRadius] = useState<number>(settings.defaultBufferMeters || 500);
  const [bufferCoord, setBufferCoord] = useState<[number, number]>([-7.435, 109.19]);
  const [bufferResults, setBufferResults] = useState<
    Array<PublicFacility & { distanceMeters: number }>
  >([]);
  const [bufferExecuted, setBufferExecuted] = useState(false);

  // B. Distance state
  const [distPoints, setDistPoints] = useState<Array<[number, number]>>([]);
  const [distResult, setDistResult] = useState<{
    meters: number;
    kilometers: number;
    bearingDeg: number;
  } | null>(null);

  // C. Area state
  const [areaPoints, setAreaPoints] = useState<Array<[number, number]>>([]);
  const [areaResult, setAreaResult] = useState<{
    areaSqm: number;
    areaSqkm: number;
    areaHa: number;
    perimeterMeters: number;
  } | null>(null);

  // D. Point-in-Polygon state
  const [pipLat, setPipLat] = useState<string>('-7.43537');
  const [pipLng, setPipLng] = useState<string>('109.18951');
  const [pipResult, setPipResult] = useState<{
    inside: boolean;
    desa?: string;
    kecamatan?: string;
    kabupaten?: string;
    provinsi?: string;
    kode?: string;
  } | null>(null);

  // F. Proximity state
  const [proxOriginId, setProxOriginId] = useState<string>(facilities[0]?.id || '');
  const [proxCategory, setProxCategory] = useState<string>('Semua');
  const [proxMaxMeters, setProxMaxMeters] = useState<number>(1500);
  const [proxResults, setProxResults] = useState<
    Array<PublicFacility & { distanceMeters: number }>
  >([]);
  const [proxExecuted, setProxExecuted] = useState(false);

  const [validationError, setValidationError] = useState<string | null>(null);

  const runBufferAnalysis = (customCoord?: [number, number]) => {
    setValidationError(null);
    if (!Number.isFinite(bufferRadius) || bufferRadius <= 0 || bufferRadius > 20000) {
      setValidationError('Radius buffer harus berada di antara 10 m dan 20.000 m.');
      return;
    }

    let lat = bufferCoord[0];
    let lng = bufferCoord[1];

    if (customCoord) {
      lat = customCoord[0];
      lng = customCoord[1];
    } else if (bufferOriginType === 'facility') {
      const fac = facilities.find((f) => f.id === bufferFacilityId);
      if (!fac) {
        setValidationError('Pilih fasilitas sumber terlebih dahulu.');
        return;
      }
      lat = fac.latitude;
      lng = fac.longitude;
    }

    const bufPoly = createGeodesicBuffer([lat, lng], bufferRadius);
    if (!bufPoly) {
      setValidationError('Gagal menghitung geometri buffer.');
      return;
    }

    const inside = findFacilitiesWithinBuffer(bufPoly, facilities);
    setBufferResults(inside);
    setBufferExecuted(true);

    setAnalysisOverlay({
      id: 'buffer-overlay',
      title: `Buffer ${bufferRadius} m`,
      type: 'buffer',
      geojson: turf.featureCollection<GeoJSON.Geometry>([
        { ...bufPoly, properties: { role: 'buffer' } },
        { ...turf.point([lng, lat]), properties: { role: 'origin' } },
      ]),
    });
  };

  const runPipCheck = (latVal?: number, lngVal?: number) => {
    setValidationError(null);
    const lat = latVal ?? Number(pipLat);
    const lng = lngVal ?? Number(pipLng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setValidationError('Koordinat tidak valid. Pastikan Lintang (-90..90) dan Bujur (-180..180).');
      return;
    }

    const found = findContainingRegion(lat, lng, boundaryFeatures);
    if (found) {
      setPipResult({
        inside: true,
        desa: String(found.properties.kel_desa || found.properties.nama),
        kecamatan: String(found.properties.kecamata || '-'),
        kabupaten: String(found.properties.kab_kota || 'Banyumas'),
        provinsi: String(found.properties.provinsi || 'Jawa Tengah'),
        kode: String(found.properties.kode_kd || '-'),
      });
    } else {
      setPipResult({ inside: false });
    }

    setAnalysisOverlay({
      id: 'pip-overlay',
      title: 'Point-in-Polygon',
      type: 'pip',
      geojson: turf.featureCollection([
        { ...turf.point([lng, lat]), properties: { role: 'origin' } },
      ]),
    });
  };

  const runDistributionAnalysis = () => {
    setValidationError(null);
    const heatPoints: Array<[number, number, number]> = facilities.map((f) => [
      f.latitude,
      f.longitude,
      0.85,
    ]);
    setAnalysisOverlay({
      id: 'dist-heatmap',
      title: 'Konsentrasi Fasilitas Publik',
      type: 'distribution',
      heatPoints,
    });
  };

  const runProximityAnalysis = () => {
    setValidationError(null);
    const origin = facilities.find((f) => f.id === proxOriginId);
    if (!origin) {
      setValidationError('Pilih fasilitas titik asal terlebih dahulu.');
      return;
    }
    if (!Number.isFinite(proxMaxMeters) || proxMaxMeters <= 0) {
      setValidationError('Batas jarak harus lebih besar dari 0 meter.');
      return;
    }

    const nearby = findProximityFacilities(
      origin.latitude,
      origin.longitude,
      facilities.filter((f) => f.id !== origin.id),
      proxMaxMeters,
      proxCategory
    );
    setProxResults(nearby);
    setProxExecuted(true);

    const lines = nearby.map((target) =>
      turf.lineString(
        [
          [origin.longitude, origin.latitude],
          [target.longitude, target.latitude],
        ],
        { role: 'proximity-line' }
      )
    );

    const circle = createGeodesicBuffer([origin.latitude, origin.longitude], proxMaxMeters);
    const features: GeoJSON.Feature[] = [
      { ...turf.point([origin.longitude, origin.latitude]), properties: { role: 'origin' } },
      ...lines,
    ];
    if (circle) features.unshift({ ...circle, properties: { role: 'buffer' } });

    setAnalysisOverlay({
      id: 'proximity-overlay',
      title: 'Analisis Kedekatan',
      type: 'proximity',
      geojson: turf.featureCollection(features),
    });
  };

  const handleMapClick = (lat: number, lng: number) => {
    setValidationError(null);
    if (mode === 'buffer') {
      setBufferOriginType('map');
      setBufferCoord([Number(lat.toFixed(6)), Number(lng.toFixed(6))]);
      runBufferAnalysis([lat, lng]);
    } else if (mode === 'distance') {
      const next = distPoints.length >= 2 ? [[lat, lng] as [number, number]] : [...distPoints, [lat, lng] as [number, number]];
      setDistPoints(next);
      if (next.length === 2) {
        const res = measureDistanceAndBearing(next[0][0], next[0][1], next[1][0], next[1][1]);
        setDistResult(res);
        setAnalysisOverlay({
          id: 'dist-overlay',
          title: 'Pengukuran Jarak',
          type: 'distance',
          geojson: turf.featureCollection<GeoJSON.Geometry>([
            { ...turf.point([next[0][1], next[0][0]]), properties: { role: 'origin' } },
            { ...turf.point([next[1][1], next[1][0]]), properties: { role: 'target' } },
            {
              ...turf.lineString([
                [next[0][1], next[0][0]],
                [next[1][1], next[1][0]],
              ]),
              properties: { role: 'line' },
            },
          ]),
        });
      } else {
        setDistResult(null);
        setAnalysisOverlay({
          id: 'dist-overlay',
          title: 'Titik Pertama',
          type: 'distance',
          geojson: turf.featureCollection([
            { ...turf.point([lng, lat]), properties: { role: 'origin' } },
          ]),
        });
      }
    } else if (mode === 'area') {
      const next = [...areaPoints, [lat, lng] as [number, number]];
      setAreaPoints(next);
      if (next.length >= 3) {
        const res = measurePolygonGeodesic(next);
        setAreaResult(res);
        if (res.polygon) {
          setAnalysisOverlay({
            id: 'area-overlay',
            title: 'Pengukuran Luas',
            type: 'area',
            geojson: turf.featureCollection([
              { ...res.polygon, properties: { role: 'area-poly' } },
            ]),
          });
        }
      } else {
        setAnalysisOverlay({
          id: 'area-overlay',
          title: 'Titik Poligon',
          type: 'area',
          geojson: turf.featureCollection(
            next.map((p) => ({ ...turf.point([p[1], p[0]]), properties: { role: 'origin' } }))
          ),
        });
      }
    } else if (mode === 'pip') {
      const fixedLat = Number(lat.toFixed(6));
      const fixedLng = Number(lng.toFixed(6));
      setPipLat(String(fixedLat));
      setPipLng(String(fixedLng));
      runPipCheck(fixedLat, fixedLng);
    }
  };

  const distributionByKecamatan = useMemo(() => {
    const map = new Map<string, number>();
    facilities.forEach((f) => map.set(f.kecamata, (map.get(f.kecamata) || 0) + 1));
    return Array.from(map.entries()).map(([kec, count]) => ({ kec, count }));
  }, [facilities]);

  const tools: Array<{
    id: AnalysisMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'buffer', label: 'Analisis Buffer', icon: CircleDot },
    { id: 'distance', label: 'Ukur Jarak', icon: Ruler },
    { id: 'area', label: 'Ukur Luas', icon: Square },
    { id: 'pip', label: 'Point-in-Polygon', icon: LocateFixed },
    { id: 'distribution', label: 'Distribusi & Heatmap', icon: Flame },
    { id: 'proximity', label: 'Analisis Kedekatan', icon: Radar },
  ];

  const clearOverlay = () => {
    setAnalysisOverlay(null);
    setBufferExecuted(false);
    setBufferResults([]);
    setDistPoints([]);
    setDistResult(null);
    setAreaPoints([]);
    setAreaResult(null);
    setPipResult(null);
    setProxExecuted(false);
    setProxResults([]);
    setValidationError(null);
  };

  const clickHint =
    mode === 'buffer' && bufferOriginType === 'map'
      ? 'Klik lokasi pusat buffer di peta'
      : mode === 'distance'
      ? `Klik 2 titik di peta untuk mengukur jarak (${distPoints.length}/2)`
      : mode === 'area'
      ? `Klik titik poligon di peta untuk menghitung luas (${areaPoints.length} titik)`
      : mode === 'pip'
      ? 'Klik titik di peta untuk memeriksa wilayah administrasinya'
      : undefined;

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#263445]">Modul Analisis Spasial (Turf.js)</h1>
          <p className="text-xs text-[#718096] mt-0.5">
            Perhitungan geospasial sisi-klien secara nyata untuk buffer, jarak geodesik, luas poligon,
            point-in-polygon, distribusi, dan kedekatan fasilitas.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearOverlay}>
          <Trash2 className="w-3.5 h-3.5" />
          Bersihkan Hasil Peta
        </Button>
      </Card>

      {/* Tool Tabs */}
      <div className="flex flex-wrap gap-2">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setValidationError(null);
              }}
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-[11px] text-xs font-semibold border transition-all',
                active
                  ? 'bg-[#315B72] text-white border-[#315B72] shadow-sm'
                  : 'bg-white text-[#263445] border-[#E5EAF0] hover:bg-[#EAF1F5]'
              )}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left Control & Results Panel */}
        <Card className="xl:col-span-4 p-4 space-y-4 max-h-[620px] overflow-y-auto">
          {validationError && (
            <div className="p-3 rounded-[10px] bg-[#FDF1F1] border border-[#F0CACA] text-xs text-[#A24E4E]">
              {validationError}
            </div>
          )}

          {/* A. BUFFER */}
          {mode === 'buffer' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">A. Analisis Buffer Zona Layanan</div>
              <p className="text-[#718096]">
                Hitung cakupan radius geografis di sekitar fasilitas atau titik peta terpilih.
              </p>

              <div className="space-y-1">
                <label className="font-semibold text-[#263445]">Sumber Titik Pusat</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBufferOriginType('facility')}
                    className={cn(
                      'py-2 px-3 rounded-[9px] border font-medium',
                      bufferOriginType === 'facility'
                        ? 'bg-[#EAF1F5] border-[#315B72] text-[#315B72]'
                        : 'border-[#E5EAF0] text-[#718096]'
                    )}
                  >
                    Pilih Fasilitas
                  </button>
                  <button
                    type="button"
                    onClick={() => setBufferOriginType('map')}
                    className={cn(
                      'py-2 px-3 rounded-[9px] border font-medium',
                      bufferOriginType === 'map'
                        ? 'bg-[#EAF1F5] border-[#315B72] text-[#315B72]'
                        : 'border-[#E5EAF0] text-[#718096]'
                    )}
                  >
                    Klik di Peta
                  </button>
                </div>
              </div>

              {bufferOriginType === 'facility' ? (
                <div className="space-y-1">
                  <label className="font-semibold text-[#263445]">Fasilitas Pusat</label>
                  <Select
                    value={bufferFacilityId}
                    onChange={(e) => setBufferFacilityId(e.target.value)}
                    className="w-full"
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nama} ({f.kel_desa})
                      </option>
                    ))}
                  </Select>
                </div>
              ) : (
                <div className="p-2.5 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] font-mono text-[11px]">
                  Titik Peta: {bufferCoord[0]}, {bufferCoord[1]}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-[#263445]">Radius Buffer (meter)</label>
                <Input
                  type="number"
                  min={50}
                  max={20000}
                  step={50}
                  value={bufferRadius}
                  onChange={(e) => setBufferRadius(Number(e.target.value))}
                />
              </div>

              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => runBufferAnalysis()}
              >
                Jalankan Analisis Buffer
              </Button>

              {bufferExecuted && (
                <div className="pt-3 border-t border-[#E5EAF0] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#263445]">
                      Fasilitas di Dalam Buffer
                    </span>
                    <Badge variant="primary">{bufferResults.length} lokasi</Badge>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {bufferResults.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => focusOnFacility(f, false)}
                        className="w-full p-2 rounded-[9px] border border-[#E5EAF0] hover:bg-[#EAF1F5]/50 flex items-center justify-between text-left"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-semibold text-[#263445] truncate">{f.nama}</div>
                          <div className="text-[10px] text-[#718096]">{f.category}</div>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#315B72] shrink-0">
                          {formatDistance(f.distanceMeters, settings.distanceUnit)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* B. DISTANCE */}
          {mode === 'distance' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">B. Pengukuran Jarak Geodesik</div>
              <p className="text-[#718096]">
                Klik 2 titik langsung pada peta untuk menghitung jarak permukaan bumi (meter &amp; km)
                dan arah azimut menggunakan Turf.js.
              </p>

              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] space-y-1.5">
                <div className="text-[11px] font-semibold text-[#263445]">
                  Titik Terpilih ({distPoints.length} / 2)
                </div>
                {distPoints.map((p, idx) => (
                  <div key={idx} className="font-mono text-[11px] text-[#718096]">
                    Titik {idx + 1}: {formatCoords(p[0], p[1], settings.coordFormat)}
                  </div>
                ))}
              </div>

              {distResult && (
                <div className="p-3.5 rounded-[10px] bg-[#EAF1F5] border border-[#C9DBE5] space-y-1">
                  <div className="text-[11px] text-[#315B72] font-semibold">Hasil Pengukuran</div>
                  <div className="text-lg font-bold text-[#263445]">
                    {formatNumber(distResult.kilometers, 3)} km ({formatNumber(distResult.meters, 1)} m)
                  </div>
                  <div className="text-[11px] text-[#718096]">
                    Arah Bearing: {distResult.bearingDeg}°
                  </div>
                </div>
              )}
            </div>
          )}

          {/* C. AREA */}
          {mode === 'area' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">C. Pengukuran Luas Poligon</div>
              <p className="text-[#718096]">
                Klik minimal 3 titik sudut di peta untuk membentuk poligon dan menghitung luas geodesik.
              </p>

              <div className="p-3 rounded-[10px] bg-[#F5F7FA] border border-[#E5EAF0] flex items-center justify-between">
                <span>Jumlah Titik Sudut: <strong>{areaPoints.length}</strong></span>
                {areaPoints.length > 0 && (
                  <button
                    type="button"
                    onClick={clearOverlay}
                    className="text-[#A24E4E] font-semibold hover:underline"
                  >
                    Reset Poligon
                  </button>
                )}
              </div>

              {areaResult && areaResult.areaSqm > 0 && (
                <div className="p-3.5 rounded-[10px] bg-[#EFF6F2] border border-[#C9DED4] space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#4B7563]">Luas Area Poligon</div>
                  <div className="text-lg font-bold text-[#263445]">
                    {formatNumber(areaResult.areaSqkm, 4)} km²
                  </div>
                  <div className="text-[11px] text-[#263445]">
                    {formatNumber(areaResult.areaSqm, 1)} m² • {formatNumber(areaResult.areaHa, 2)} ha
                  </div>
                  <div className="text-[11px] text-[#718096]">
                    Keliling: {formatDistance(areaResult.perimeterMeters, settings.distanceUnit)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* D. POINT-IN-POLYGON */}
          {mode === 'pip' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">D. Point-in-Polygon Wilayah</div>
              <p className="text-[#718096]">
                Periksa apakah suatu koordinat atau lokasi berada di dalam batas wilayah administrasi
                desa/kecamatan terverifikasi.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-semibold text-[#263445]">Latitude</label>
                  <Input value={pipLat} onChange={(e) => setPipLat(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[#263445]">Longitude</label>
                  <Input value={pipLng} onChange={(e) => setPipLng(e.target.value)} />
                </div>
              </div>

              <Button variant="primary" size="sm" className="w-full" onClick={() => runPipCheck()}>
                Periksa Wilayah Administrasi
              </Button>

              {pipResult && (
                <div
                  className={cn(
                    'p-3.5 rounded-[10px] border space-y-1',
                    pipResult.inside
                      ? 'bg-[#EFF6F2] border-[#C9DED4] text-[#263445]'
                      : 'bg-[#FCF6EE] border-[#EED9BD] text-[#9B6D34]'
                  )}
                >
                  {pipResult.inside ? (
                    <>
                      <div className="font-bold text-[#4B7563]">Titik Berada di Dalam Wilayah</div>
                      <div>Desa/Kelurahan: <strong>{pipResult.desa}</strong></div>
                      <div>Kecamatan: <strong>{pipResult.kecamatan}</strong></div>
                      <div>Kabupaten: {pipResult.kabupaten}, {pipResult.provinsi}</div>
                      <div className="font-mono text-[11px] text-[#718096]">Kode BPS: {pipResult.kode}</div>
                    </>
                  ) : (
                    <div className="font-semibold">
                      Titik berada di luar poligon batas wilayah aktif Kecamatan Karanglewas (4 desa).
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* E. DISTRIBUTION */}
          {mode === 'distribution' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">E. Analisis Distribusi Fasilitas</div>
              <p className="text-[#718096]">
                Visualisasikan konsentrasi dan kepadatan distribusi fasilitas publik sebagai peta panas
                (heatmap) langsung di atas peta wilayah.
              </p>

              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={runDistributionAnalysis}
              >
                <Flame className="w-3.5 h-3.5" />
                Tampilkan Peta Panas Konsentrasi
              </Button>

              <div className="space-y-2 pt-2 border-t border-[#E5EAF0]">
                <div className="font-semibold text-[#263445]">Sebaran per Kecamatan</div>
                {distributionByKecamatan.map((d) => (
                  <div
                    key={d.kec}
                    className="p-2.5 rounded-[9px] bg-[#F5F7FA] border border-[#E5EAF0] flex items-center justify-between"
                  >
                    <span className="font-medium text-[#263445]">Kec. {d.kec}</span>
                    <Badge variant="primary">{d.count} fasilitas</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* F. PROXIMITY */}
          {mode === 'proximity' && (
            <div className="space-y-3 text-xs">
              <div className="font-bold text-sm text-[#263445]">F. Analisis Kedekatan (Proximity)</div>
              <p className="text-[#718096]">
                Temukan fasilitas terdekat dari suatu lokasi berdasarkan kategori dan ambang jarak tertentu.
              </p>

              <div className="space-y-1">
                <label className="font-semibold text-[#263445]">Lokasi Asal</label>
                <Select
                  value={proxOriginId}
                  onChange={(e) => setProxOriginId(e.target.value)}
                  className="w-full"
                >
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nama} ({f.kel_desa})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#263445]">Target Kategori</label>
                <Select
                  value={proxCategory}
                  onChange={(e) => setProxCategory(e.target.value)}
                  className="w-full"
                >
                  <option value="Semua">Semua Kategori</option>
                  {FACILITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#263445]">Batas Jarak Maksimum (m)</label>
                <Input
                  type="number"
                  min={100}
                  max={25000}
                  step={100}
                  value={proxMaxMeters}
                  onChange={(e) => setProxMaxMeters(Number(e.target.value))}
                />
              </div>

              <Button variant="primary" size="sm" className="w-full" onClick={runProximityAnalysis}>
                Hitung Fasilitas Terdekat
              </Button>

              {proxExecuted && (
                <div className="pt-2 border-t border-[#E5EAF0] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#263445]">Hasil Kedekatan</span>
                    <Badge variant="primary">{proxResults.length} ditemukan</Badge>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {proxResults.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => focusOnFacility(f, false)}
                        className="w-full p-2 rounded-[9px] border border-[#E5EAF0] hover:bg-[#EAF1F5]/50 flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#263445] truncate">{f.nama}</div>
                          <CategoryBadge category={f.category} />
                        </div>
                        <span className="font-mono font-semibold text-[#315B72] shrink-0">
                          {formatDistance(f.distanceMeters, settings.distanceUnit)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Right Interactive Analysis Map */}
        <div className="xl:col-span-8">
          <InteractiveLeafletMap
            heightClass="h-[620px]"
            showCategoryChips={false}
            clickCaptureMode={
              (mode === 'buffer' && bufferOriginType === 'map') ||
              mode === 'distance' ||
              mode === 'area' ||
              mode === 'pip'
            }
            clickCaptureHint={clickHint}
            onMapPointClick={handleMapClick}
          />
        </div>
      </div>
    </div>
  );
}

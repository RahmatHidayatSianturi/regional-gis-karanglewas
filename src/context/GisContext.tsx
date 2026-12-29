import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  FACILITY_CATEGORIES,
  CATEGORY_META,
  type AppNotification,
  type BasemapId,
  type FacilityCategory,
  type GisFeature,
  type GisLayer,
  type ImportedDataset,
  type MapFocusRequest,
  type NavSection,
  type PublicFacility,
  type RegionalUnitSummary,
  type SpatialAnalysisOverlay,
  type WorkspaceSettings,
} from '@/types/gis';
import { facilityToFeature, featureToFacility } from '@/services/facilitiesService';
import { buildRegionalSummaries } from '@/services/regionsService';
import { getCollectionBounds, getFeatureBounds } from '@/utils/spatial';

const STORAGE_KEYS = {
  settings: 'regional_gis_settings_v1',
  facilitiesAdded: 'regional_gis_facilities_added_v1',
  facilitiesPatched: 'regional_gis_facilities_patched_v1',
  facilitiesDeleted: 'regional_gis_facilities_deleted_v1',
  importedDatasets: 'regional_gis_imported_datasets_v1',
  layerPrefs: 'regional_gis_layer_prefs_v1',
};

const DEFAULT_SETTINGS: WorkspaceSettings = {
  coordFormat: 'DD',
  defaultBasemap: 'osm',
  areaUnit: 'sqkm',
  distanceUnit: 'km',
  enableClustering: true,
  showRegionLabels: true,
  defaultBufferMeters: 500,
  analystName: 'Rahmat Hidayat Sianturi',
  analystRole: 'NIM 24SA21A101',
  agencyName: 'Dinas Tata Ruang & Informasi Geospasial Banyumas',
};

interface LayerPref {
  visible?: boolean;
  opacity?: number;
  color?: string;
  order?: number;
  name?: string;
  description?: string;
}

interface GisContextValue {
  loading: boolean;
  loadError: string | null;
  lastUpdated: string;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;

  // Regions & Hierarchy
  boundaryFeatures: GisFeature[];
  buildingFeatures: GisFeature[];
  regionalHierarchy: ReturnType<typeof buildRegionalSummaries>;
  selectedKecamatan: string;
  setSelectedKecamatan: (kec: string) => void;
  selectedDesa: string;
  setSelectedDesa: (desa: string) => void;
  selectedRegion: RegionalUnitSummary | null;
  setSelectedRegion: (r: RegionalUnitSummary | null) => void;
  focusOnRegion: (region: RegionalUnitSummary, switchToMap?: boolean) => void;
  focusOnAllRegions: () => void;

  // Facilities
  facilities: PublicFacility[];
  filteredFacilities: PublicFacility[];
  activeCategories: FacilityCategory[];
  toggleCategoryFilter: (cat: FacilityCategory) => void;
  setAllCategoriesActive: () => void;
  selectedFacility: PublicFacility | null;
  setSelectedFacility: (f: PublicFacility | null) => void;
  addFacility: (fac: Omit<PublicFacility, 'id' | 'createdAt' | 'updatedAt'>) => PublicFacility;
  updateFacility: (fac: PublicFacility) => void;
  deleteFacility: (id: string) => void;
  focusOnFacility: (fac: PublicFacility, switchToMap?: boolean) => void;

  // Layers & Imported Datasets
  layers: GisLayer[];
  toggleLayerVisibility: (layerId: string) => void;
  setLayerOpacity: (layerId: string, opacity: number) => void;
  updateLayerMetadata: (
    layerId: string,
    patch: Partial<Pick<GisLayer, 'name' | 'description' | 'color' | 'visible' | 'opacity'>>
  ) => void;
  moveLayerOrder: (layerId: string, direction: 'up' | 'down') => void;
  focusOnLayer: (layerId: string) => void;

  importedDatasets: ImportedDataset[];
  addImportedDataset: (dataset: ImportedDataset) => void;
  deleteImportedDataset: (datasetId: string) => void;

  // Map & Analysis
  basemap: BasemapId;
  setBasemap: (bm: BasemapId) => void;
  mapFocusRequest: MapFocusRequest | null;
  analysisOverlay: SpatialAnalysisOverlay | null;
  setAnalysisOverlay: (overlay: SpatialAnalysisOverlay | null) => void;

  // Search, Notifications, Settings
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  addNotification: (title: string, message: string, type?: AppNotification['type']) => void;
  settings: WorkspaceSettings;
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  resetAllDemoData: () => void;
}

const GisContext = createContext<GisContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function GisProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('15 Des 2026, 15.02 WIB');

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [settings, setSettings] = useState<WorkspaceSettings>(() => {
    const saved = loadJson<Partial<WorkspaceSettings>>(STORAGE_KEYS.settings, {});
    const merged = { ...DEFAULT_SETTINGS, ...saved };
    if (merged.analystName === 'Bintang Pratama') {
      merged.analystName = DEFAULT_SETTINGS.analystName;
      merged.analystRole = DEFAULT_SETTINGS.analystRole;
    }
    if (
      merged.defaultBasemap !== 'osm' &&
      merged.defaultBasemap !== 'satellite' &&
      merged.defaultBasemap !== 'google'
    ) {
      merged.defaultBasemap = 'osm';
    }
    return merged;
  });
  const [basemap, setBasemap] = useState<BasemapId>(settings.defaultBasemap || 'osm');

  // Raw loaded geojson collections
  const [outerBoundaryFeatures, setOuterBoundaryFeatures] = useState<GisFeature[]>([]);
  const [boundaryFeatures, setBoundaryFeatures] = useState<GisFeature[]>([]);
  const [roadFeatures, setRoadFeatures] = useState<GisFeature[]>([]);
  const [riverFeatures, setRiverFeatures] = useState<GisFeature[]>([]);
  const [buildingFeatures, setBuildingFeatures] = useState<GisFeature[]>([]);
  const [baseFacilities, setBaseFacilities] = useState<PublicFacility[]>([]);

  // Persisted mutations
  const [addedFacilities, setAddedFacilities] = useState<PublicFacility[]>(() =>
    loadJson<PublicFacility[]>(STORAGE_KEYS.facilitiesAdded, [])
  );
  const [patchedFacilities, setPatchedFacilities] = useState<Record<string, PublicFacility>>(() =>
    loadJson<Record<string, PublicFacility>>(STORAGE_KEYS.facilitiesPatched, {})
  );
  const [deletedFacilityIds, setDeletedFacilityIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.facilitiesDeleted, [])
  );
  const [importedDatasets, setImportedDatasets] = useState<ImportedDataset[]>(() =>
    loadJson<ImportedDataset[]>(STORAGE_KEYS.importedDatasets, [])
  );
  const [layerPrefs, setLayerPrefs] = useState<Record<string, LayerPref>>(() =>
    loadJson<Record<string, LayerPref>>(STORAGE_KEYS.layerPrefs, {})
  );

  // Active UI Filters & Selection
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('Semua');
  const [selectedDesa, setSelectedDesa] = useState<string>('Semua');
  const [selectedRegion, setSelectedRegion] = useState<RegionalUnitSummary | null>(null);
  const [activeCategories, setActiveCategories] = useState<FacilityCategory[]>([...FACILITY_CATEGORIES]);
  const [selectedFacility, setSelectedFacility] = useState<PublicFacility | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [analysisOverlay, setAnalysisOverlay] = useState<SpatialAnalysisOverlay | null>(null);
  const [mapFocusRequest, setMapFocusRequest] = useState<MapFocusRequest | null>(null);

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'n-1',
      title: 'Project QGIS Karanglewas Termuat',
      message: '4 batas desa, batas kecamatan, 177 ruas jalan, 3 sungai, 6.291 bangunan, dan 134 titik lokasi asli Pangebatan siap dianalisis.',
      timestamp: 'Baru saja',
      type: 'success',
      read: false,
    },
    {
      id: 'n-2',
      title: 'Sinkronisasi Data Desa & Sampel',
      message: 'Profil resmi 4 desa (24.463 jiwa / 8.261 KK) serta 22 titik sampel sementara untuk Kediri, Tamansari, dan Karanglewas Kidul aktif.',
      timestamp: 'Baru saja',
      type: 'info',
      read: false,
    },
  ]);

  const addNotification = useCallback(
    (title: string, message: string, type: AppNotification['type'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title,
          message,
          timestamp: 'Baru saja',
          type,
          read: false,
        },
        ...prev.slice(0, 19),
      ]);
      setLastUpdated(
        new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB'
      );
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // Persist local changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore quota error
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.facilitiesAdded, JSON.stringify(addedFacilities));
    } catch {
      // ignore
    }
  }, [addedFacilities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.facilitiesPatched, JSON.stringify(patchedFacilities));
    } catch {
      // ignore
    }
  }, [patchedFacilities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.facilitiesDeleted, JSON.stringify(deletedFacilityIds));
    } catch {
      // ignore
    }
  }, [deletedFacilityIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.importedDatasets, JSON.stringify(importedDatasets));
    } catch {
      // ignore
    }
  }, [importedDatasets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.layerPrefs, JSON.stringify(layerPrefs));
    } catch {
      // ignore
    }
  }, [layerPrefs]);

  // Load initial GeoJSON files
  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        setLoading(true);
        const [karanglewasRes, outerRes, roadsRes, riversRes, facilitiesRes] = await Promise.all([
          fetch('/data/kecamatan_karanglewas.geojson'),
          fetch('/data/kecamatan_karanglewas_outer.geojson'),
          fetch('/data/jaringan_jalan_karanglewas.geojson'),
          fetch('/data/sungai_karanglewas.geojson'),
          fetch('/data/fasilitas_publik_sample.geojson'),
        ]);

        if (!karanglewasRes.ok || !facilitiesRes.ok) {
          throw new Error('Gagal memuat berkas GeoJSON lokal dari direktori /data.');
        }

        const [karanglewasJson, outerJson, roadsJson, riversJson, facilitiesJson] =
          await Promise.all([
            karanglewasRes.json(),
            outerRes.ok ? outerRes.json() : { features: [] },
            roadsRes.ok ? roadsRes.json() : { features: [] },
            riversRes.ok ? riversRes.json() : { features: [] },
            facilitiesRes.json(),
          ]);

        const combinedBoundaries: GisFeature[] = (karanglewasJson.features || []).map(
          (f: GisFeature) => ({
            ...f,
            properties: {
              ...f.properties,
              layer_id: 'batas-administrasi',
              data_source: 'Verified Data',
            },
          })
        );

        const loadedFacilities: PublicFacility[] = (facilitiesJson.features || []).map(
          (ft: GisFeature) => featureToFacility(ft)
        );

        if (cancelled) return;
        setOuterBoundaryFeatures(outerJson.features || []);
        setBoundaryFeatures(combinedBoundaries);
        setRoadFeatures(roadsJson.features || []);
        setRiverFeatures(riversJson.features || []);
        setBaseFacilities(loadedFacilities);
        setLoading(false);

        // Load Karanglewas building footprints lazily in background so initial UI is instant
        const buildingFiles = [
          '/data/buildings_karanglewas_kediri.geojson',
          '/data/buildings_karanglewas_pangebatan.geojson',
          '/data/buildings_karanglewas_tamansari.geojson',
          '/data/buildings_karanglewas_kidul.geojson',
        ];

        const bResults = await Promise.all(
          buildingFiles.map((url) =>
            fetch(url)
              .then((r) => (r.ok ? r.json() : { features: [] }))
              .catch(() => ({ features: [] }))
          )
        );

        if (cancelled) return;
        const allBuildings: GisFeature[] = [];
        for (const fc of bResults) {
          for (const ft of fc.features || []) {
            allBuildings.push({
              ...ft,
              properties: {
                ...ft.properties,
                layer_id: 'infrastruktur-wilayah',
                data_source: 'Verified Data',
              },
            });
          }
        }
        setBuildingFeatures(allBuildings);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data GIS.');
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Combined active facilities
  const facilities = useMemo(() => {
    const deletedSet = new Set(deletedFacilityIds);
    const mergedBase = baseFacilities
      .filter((f) => !deletedSet.has(f.id))
      .map((f) => patchedFacilities[f.id] || f);
    const mergedAdded = addedFacilities
      .filter((f) => !deletedSet.has(f.id))
      .map((f) => patchedFacilities[f.id] || f);
    return [...mergedAdded, ...mergedBase];
  }, [baseFacilities, addedFacilities, patchedFacilities, deletedFacilityIds]);

  const filteredFacilities = useMemo(() => {
    const catSet = new Set(activeCategories);
    return facilities.filter((f) => {
      if (!catSet.has(f.category)) return false;
      if (selectedKecamatan !== 'Semua' && f.kecamata.toLowerCase() !== selectedKecamatan.toLowerCase()) {
        return false;
      }
      if (selectedDesa !== 'Semua' && f.kel_desa.toLowerCase() !== selectedDesa.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [facilities, activeCategories, selectedKecamatan, selectedDesa]);

  // Regional Hierarchy Summaries
  const regionalHierarchy = useMemo(
    () =>
      buildRegionalSummaries(
        boundaryFeatures,
        buildingFeatures.length
          ? [
              {
                id: 'infrastruktur-wilayah',
                name: 'Infrastruktur Wilayah',
                description: '',
                group: 'Demografi & Infrastruktur',
                geometryType: 'Polygon',
                visible: false,
                opacity: 0.65,
                color: '#6B91A5',
                strokeColor: '#315B72',
                weight: 0.8,
                order: 9,
                dataSource: 'Verified Data',
                crs: 'EPSG:4326',
                createdAt: '',
                features: buildingFeatures,
              },
            ]
          : [],
        facilities
      ),
    [boundaryFeatures, buildingFeatures, facilities]
  );

  // Build the 9 sample layers + imported dataset layers
  const layers = useMemo<GisLayer[]>(() => {
    const applyPrefs = (base: GisLayer): GisLayer => {
      const p = layerPrefs[base.id];
      if (!p) return base;
      return {
        ...base,
        visible: p.visible ?? base.visible,
        opacity: p.opacity ?? base.opacity,
        color: p.color ?? base.color,
        order: p.order ?? base.order,
        name: p.name ?? base.name,
        description: p.description ?? base.description,
      };
    };

    const facilityLayers: GisLayer[] = FACILITY_CATEGORIES.map((cat, idx) => {
      const catFeatures = facilities
        .filter((f) => f.category === cat)
        .map((f) => facilityToFeature(f));
      const meta = CATEGORY_META[cat];
      const hasVerified = facilities.some(
        (f) => f.category === cat && f.dataSource === 'Verified Data'
      );
      return applyPrefs({
        id: `fasilitas-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: `Titik ${cat}`,
        description: `Titik lokasi kategori ${cat} di Kecamatan Karanglewas.`,
        group: 'Fasilitas Publik',
        category: cat,
        geometryType: 'Point',
        visible: true,
        opacity: 0.95,
        color: meta.color,
        strokeColor: '#FFFFFF',
        weight: 2,
        order: idx + 5,
        dataSource: hasVerified ? 'Verified Data' : 'Sample Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: catFeatures,
      });
    });

    const popFeatures: GisFeature[] = regionalHierarchy.villages
      .filter((v) => v.feature)
      .map((v) => ({
        ...v.feature!,
        properties: {
          ...v.feature!.properties,
          layer_id: 'distribusi-populasi',
          population_est: v.population_est,
          facility_count: v.facility_count,
          facility_density_per_sqkm: v.facility_density_per_sqkm,
        },
      }));

    const baseLayers: GisLayer[] = [
      applyPrefs({
        id: 'batas-kecamatan-outer',
        name: 'Batas Kecamatan Karanglewas',
        description:
          'Batas terluar Kecamatan Karanglewas (KecamatanKaranglewasKECAMATAN_PL) dari proyek QGIS.',
        group: 'Batas Administrasi',
        geometryType: 'Polygon',
        visible: true,
        opacity: 0.85,
        color: '#C95B5B',
        strokeColor: '#C95B5B',
        weight: 2.2,
        order: 1,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: outerBoundaryFeatures,
      }),
      applyPrefs({
        id: 'batas-administrasi',
        name: 'Batas Wilayah 4 Desa',
        description:
          'Batas poligon 4 desa terverifikasi QGIS Kecamatan Karanglewas (Kediri, Pangebatan, Tamansari, Karanglewas Kidul).',
        group: 'Batas Administrasi',
        geometryType: 'Polygon',
        visible: true,
        opacity: 0.22,
        color: '#6B91A5',
        strokeColor: '#315B72',
        strokeDasharray: '5 4',
        weight: 2,
        order: 2,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: boundaryFeatures,
      }),
      applyPrefs({
        id: 'sungai-wilayah',
        name: 'Jaringan Sungai',
        description:
          'Aliran Sungai Logawa, Sungai Banjaran, dan Sungai Desa Pangebatan dari proyek QGIS.',
        group: 'Demografi & Infrastruktur',
        geometryType: 'LineString',
        visible: true,
        opacity: 0.9,
        color: '#4A90B8',
        strokeColor: '#4A90B8',
        weight: 2.5,
        order: 3,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: riverFeatures,
      }),
      applyPrefs({
        id: 'jaringan-jalan',
        name: 'Jaringan Jalan Desa / RW / RT',
        description:
          '177 ruas jalan desa, jalan RW, jalan RT, dan jalur utama hasil digitasi QGIS & OSM.',
        group: 'Demografi & Infrastruktur',
        geometryType: 'LineString',
        visible: true,
        opacity: 0.85,
        color: '#D98245',
        strokeColor: '#D98245',
        weight: 1.6,
        order: 4,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: roadFeatures,
      }),
      ...facilityLayers,
      applyPrefs({
        id: 'distribusi-populasi',
        name: 'Distribusi Populasi (Koroplet)',
        description:
          'Visualisasi tematik jumlah penduduk resmi dan sebaran fasilitas per wilayah desa.',
        group: 'Demografi & Infrastruktur',
        geometryType: 'Polygon',
        visible: false,
        opacity: 0.55,
        color: '#A9C5B5',
        strokeColor: '#315B72',
        weight: 1.5,
        order: 16,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: popFeatures,
      }),
      applyPrefs({
        id: 'infrastruktur-wilayah',
        name: 'Infrastruktur Wilayah (Tapak Bangunan)',
        description:
          '6.291 poligon tapak bangunan hasil digitasi QGIS 4 desa Kecamatan Karanglewas.',
        group: 'Demografi & Infrastruktur',
        geometryType: 'Polygon',
        visible: true,
        opacity: 0.55,
        color: '#6B91A5',
        strokeColor: '#315B72',
        weight: 0.7,
        order: 17,
        dataSource: 'Verified Data',
        crs: 'EPSG:4326',
        createdAt: '2026-12-29',
        features: buildingFeatures,
      }),
    ];

    const importedLayers: GisLayer[] = importedDatasets.map((ds, idx) =>
      applyPrefs({
        id: ds.layerId,
        name: ds.name,
        description: ds.description || `Dataset impor (${ds.format}) dengan ${ds.featureCount} fitur.`,
        group: 'Dataset Impor',
        geometryType:
          ds.geometryTypes.length === 1 &&
          (ds.geometryTypes[0] === 'Point' ||
            ds.geometryTypes[0] === 'Polygon' ||
            ds.geometryTypes[0] === 'LineString')
            ? (ds.geometryTypes[0] as 'Point' | 'Polygon' | 'LineString')
            : 'Mixed',
        visible: true,
        opacity: 0.85,
        color: '#315B72',
        strokeColor: '#263445',
        weight: 2,
        order: 20 + idx,
        dataSource: 'Imported Data',
        crs: ds.crs || 'EPSG:4326',
        createdAt: ds.uploadedAt,
        features: ds.geojson.features as GisFeature[],
      })
    );

    return [...baseLayers, ...importedLayers].sort((a, b) => a.order - b.order);
  }, [
    outerBoundaryFeatures,
    boundaryFeatures,
    roadFeatures,
    riverFeatures,
    buildingFeatures,
    facilities,
    regionalHierarchy.villages,
    importedDatasets,
    layerPrefs,
  ]);

  // Actions
  const toggleCategoryFilter = useCallback((cat: FacilityCategory) => {
    setActiveCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }, []);

  const setAllCategoriesActive = useCallback(() => {
    setActiveCategories([...FACILITY_CATEGORIES]);
  }, []);

  const addFacility = useCallback(
    (input: Omit<PublicFacility, 'id' | 'createdAt' | 'updatedAt'>): PublicFacility => {
      const now = new Date().toISOString();
      const created: PublicFacility = {
        ...input,
        id: `FAS-USR-${Date.now().toString().slice(-5)}`,
        createdAt: now,
        updatedAt: now,
      };
      setAddedFacilities((prev) => [created, ...prev]);
      addNotification('Fasilitas Ditambahkan', `${created.nama} berhasil ditambahkan ke peta.`, 'success');
      return created;
    },
    [addNotification]
  );

  const updateFacility = useCallback(
    (fac: PublicFacility) => {
      const updated: PublicFacility = { ...fac, updatedAt: new Date().toISOString() };
      setPatchedFacilities((prev) => ({ ...prev, [fac.id]: updated }));
      setSelectedFacility((cur) => (cur?.id === fac.id ? updated : cur));
      addNotification('Fasilitas Diperbarui', `Data ${updated.nama} berhasil diperbarui.`, 'success');
    },
    [addNotification]
  );

  const deleteFacility = useCallback(
    (id: string) => {
      setDeletedFacilityIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setSelectedFacility((cur) => (cur?.id === id ? null : cur));
      addNotification('Fasilitas Dihapus', `Fasilitas (${id}) telah dihapus dari tampilan aktif.`, 'warning');
    },
    [addNotification]
  );

  const focusOnFacility = useCallback(
    (fac: PublicFacility, switchToMap = false) => {
      setSelectedFacility(fac);
      setMapFocusRequest({
        center: [fac.latitude, fac.longitude],
        zoom: 16,
        highlightFeatureId: fac.id,
        nonce: Date.now(),
      });
      if (switchToMap) setActiveSection('peta');
    },
    []
  );

  const focusOnRegion = useCallback(
    (region: RegionalUnitSummary, switchToMap = false) => {
      setSelectedRegion(region);
      if (region.level === 'Kelurahan/Desa') {
        setSelectedKecamatan(region.kecamata);
        setSelectedDesa(region.kel_desa);
        if (region.feature) {
          const bounds = getFeatureBounds(region.feature);
          if (bounds) setMapFocusRequest({ bounds, nonce: Date.now() });
        }
      } else if (region.level === 'Kecamatan') {
        setSelectedKecamatan(region.kecamata);
        setSelectedDesa('Semua');
        const matching = boundaryFeatures.filter(
          (f) => String(f.properties.kecamata).toLowerCase() === region.kecamata.toLowerCase()
        );
        const bounds = getCollectionBounds(matching);
        if (bounds) setMapFocusRequest({ bounds, nonce: Date.now() });
      } else {
        setSelectedKecamatan('Semua');
        setSelectedDesa('Semua');
        const bounds = getCollectionBounds(boundaryFeatures);
        if (bounds) setMapFocusRequest({ bounds, nonce: Date.now() });
      }
      if (switchToMap) setActiveSection('peta');
    },
    [boundaryFeatures]
  );

  const focusOnAllRegions = useCallback(() => {
    setSelectedKecamatan('Semua');
    setSelectedDesa('Semua');
    setSelectedRegion(null);
    const bounds = getCollectionBounds(boundaryFeatures);
    if (bounds) setMapFocusRequest({ bounds, nonce: Date.now() });
  }, [boundaryFeatures]);

  const toggleLayerVisibility = useCallback(
    (layerId: string) => {
      const target = layers.find((l) => l.id === layerId);
      const nextVis = target ? !target.visible : true;
      setLayerPrefs((prev) => ({
        ...prev,
        [layerId]: { ...prev[layerId], visible: nextVis },
      }));
    },
    [layers]
  );

  const setLayerOpacity = useCallback((layerId: string, opacity: number) => {
    setLayerPrefs((prev) => ({
      ...prev,
      [layerId]: { ...prev[layerId], opacity },
    }));
  }, []);

  const updateLayerMetadata = useCallback(
    (
      layerId: string,
      patch: Partial<Pick<GisLayer, 'name' | 'description' | 'color' | 'visible' | 'opacity'>>
    ) => {
      setLayerPrefs((prev) => ({
        ...prev,
        [layerId]: { ...prev[layerId], ...patch },
      }));
    },
    []
  );

  const moveLayerOrder = useCallback(
    (layerId: string, direction: 'up' | 'down') => {
      const idx = layers.findIndex((l) => l.id === layerId);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= layers.length) return;
      const current = layers[idx];
      const neighbor = layers[swapIdx];
      setLayerPrefs((prev) => ({
        ...prev,
        [current.id]: { ...prev[current.id], order: neighbor.order },
        [neighbor.id]: { ...prev[neighbor.id], order: current.order },
      }));
    },
    [layers]
  );

  const focusOnLayer = useCallback(
    (layerId: string) => {
      const target = layers.find((l) => l.id === layerId);
      if (!target || target.features.length === 0) return;
      const bounds = getCollectionBounds(target.features);
      if (bounds) {
        setMapFocusRequest({ bounds, nonce: Date.now() });
        setActiveSection('peta');
      }
    },
    [layers]
  );

  const addImportedDataset = useCallback(
    (dataset: ImportedDataset) => {
      setImportedDatasets((prev) => [dataset, ...prev]);
      addNotification(
        'Dataset Berhasil Diimpor',
        `${dataset.name} (${dataset.featureCount} fitur) ditambahkan ke peta & manajemen layer.`,
        'success'
      );
    },
    [addNotification]
  );

  const deleteImportedDataset = useCallback(
    (datasetId: string) => {
      const target = importedDatasets.find((d) => d.id === datasetId);
      setImportedDatasets((prev) => prev.filter((d) => d.id !== datasetId));
      if (target) {
        addNotification('Dataset Dihapus', `Dataset ${target.name} dihapus dari workspace.`, 'warning');
      }
    },
    [importedDatasets, addNotification]
  );

  const updateSettings = useCallback((patch: Partial<WorkspaceSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.defaultBasemap) {
      setBasemap(patch.defaultBasemap);
    }
  }, []);

  const resetAllDemoData = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
    setAddedFacilities([]);
    setPatchedFacilities({});
    setDeletedFacilityIds([]);
    setImportedDatasets([]);
    setLayerPrefs({});
    setSettings(DEFAULT_SETTINGS);
    setBasemap(DEFAULT_SETTINGS.defaultBasemap);
    setSelectedKecamatan('Semua');
    setSelectedDesa('Semua');
    setSelectedRegion(null);
    setSelectedFacility(null);
    setAnalysisOverlay(null);
    setActiveCategories([...FACILITY_CATEGORIES]);
    addNotification('Data Demo Direset', 'Seluruh perubahan lokal dikembalikan ke kondisi awal.', 'info');
  }, [addNotification]);

  const value: GisContextValue = {
    loading,
    loadError,
    lastUpdated,
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    boundaryFeatures,
    buildingFeatures,
    regionalHierarchy,
    selectedKecamatan,
    setSelectedKecamatan,
    selectedDesa,
    setSelectedDesa,
    selectedRegion,
    setSelectedRegion,
    focusOnRegion,
    focusOnAllRegions,
    facilities,
    filteredFacilities,
    activeCategories,
    toggleCategoryFilter,
    setAllCategoriesActive,
    selectedFacility,
    setSelectedFacility,
    addFacility,
    updateFacility,
    deleteFacility,
    focusOnFacility,
    layers,
    toggleLayerVisibility,
    setLayerOpacity,
    updateLayerMetadata,
    moveLayerOrder,
    focusOnLayer,
    importedDatasets,
    addImportedDataset,
    deleteImportedDataset,
    basemap,
    setBasemap,
    mapFocusRequest,
    analysisOverlay,
    setAnalysisOverlay,
    globalSearchQuery,
    setGlobalSearchQuery,
    notifications,
    markAllNotificationsRead,
    addNotification,
    settings,
    updateSettings,
    resetAllDemoData,
  };

  return <GisContext.Provider value={value}>{children}</GisContext.Provider>;
}

export function useGis() {
  const ctx = useContext(GisContext);
  if (!ctx) throw new Error('useGis harus digunakan di dalam GisProvider');
  return ctx;
}

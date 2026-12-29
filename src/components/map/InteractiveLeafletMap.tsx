import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Bus,
  Crosshair,
  Eye,
  EyeOff,
  GraduationCap,
  HeartPulse,
  Landmark,
  Layers as LayersIcon,
  Maximize2,
  Minimize2,
  Minus,
  MoonStar,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  ShieldAlert,
  Square,
  Store,
  Trash2,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import {
  CATEGORY_META,
  FACILITY_CATEGORIES,
  type BasemapId,
  type DrawToolMode,
  type FacilityCategory,
  type PublicFacility,
} from '@/types/gis';
import {
  formatArea,
  formatCoords,
  formatDistance,
  formatNumber,
  getCollectionBounds,
  measureDistanceAndBearing,
  measurePolygonGeodesic,
} from '@/utils/spatial';
import { cn } from '@/utils/cn';

const BASEMAPS: Record<
  BasemapId,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  osm: {
    label: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satelit',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
  google: {
    label: 'Google Maps',
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps',
    maxZoom: 20,
  },
};

const DEFAULT_CENTER: [number, number] = [-7.415, 109.205];

const CATEGORY_ICON_COMPONENT: Record<
  FacilityCategory,
  React.ComponentType<{ className?: string }>
> = {
  Kesehatan: HeartPulse,
  Pendidikan: GraduationCap,
  Pemerintahan: Landmark,
  Transportasi: Bus,
  'Ruang Publik': Trees,
  Darurat: ShieldAlert,
  Ibadah: MoonStar,
  Pemakaman: Landmark,
  Kuliner: Utensils,
  'Perdagangan & Niaga': Store,
};

function getCategoryInnerSvg(category: FacilityCategory): string {
  switch (category) {
    case 'Kesehatan':
      return `<path d="M14.5 8.5h3v3h3v3h-3v3h-3v-3h-3v-3h3z" fill="#FFFFFF"/>`;
    case 'Pendidikan':
      return `
        <path d="M16 8.2L9.2 11.4 16 14.6l6.8-3.2L16 8.2z" fill="#FFFFFF"/>
        <path d="M11.6 13.4v2.9c0 1.2 2 2.2 4.4 2.2s4.4-1 4.4-2.2v-2.9l-4.4 2-4.4-2z" fill="#FFFFFF"/>
      `;
    case 'Pemerintahan':
      return `
        <path d="M16 7.5l-6.2 3.4h12.4L16 7.5z" fill="#FFFFFF"/>
        <rect x="10.8" y="11.6" width="1.7" height="4.6" rx="0.4" fill="#FFFFFF"/>
        <rect x="15.15" y="11.6" width="1.7" height="4.6" rx="0.4" fill="#FFFFFF"/>
        <rect x="19.5" y="11.6" width="1.7" height="4.6" rx="0.4" fill="#FFFFFF"/>
        <rect x="9.8" y="16.7" width="12.4" height="1.5" rx="0.4" fill="#FFFFFF"/>
      `;
    case 'Transportasi':
      return `
        <rect x="11.2" y="8.4" width="9.6" height="7.4" rx="1.6" fill="#FFFFFF"/>
        <rect x="12.4" y="9.6" width="7.2" height="3.1" rx="0.5" fill="#263445" fill-opacity="0.35"/>
        <circle cx="13.2" cy="14.3" r="0.9" fill="#263445" fill-opacity="0.45"/>
        <circle cx="18.8" cy="14.3" r="0.9" fill="#263445" fill-opacity="0.45"/>
        <rect x="12.2" y="16" width="1.6" height="1.6" rx="0.4" fill="#FFFFFF"/>
        <rect x="18.2" y="16" width="1.6" height="1.6" rx="0.4" fill="#FFFFFF"/>
      `;
    case 'Ruang Publik':
      return `
        <path d="M16 7.6l-4.4 5h2.2l-2.8 3.6h10l-2.8-3.6h2.2L16 7.6z" fill="#FFFFFF"/>
        <rect x="15.1" y="16.2" width="1.8" height="2.4" rx="0.4" fill="#FFFFFF"/>
      `;
    case 'Darurat':
      return `
        <path d="M16 7.8l-5 2v3.6c0 2.9 2.1 5.3 5 6.1 2.9-.8 5-3.2 5-6.1V9.8l-5-2z" fill="#FFFFFF"/>
        <rect x="15.2" y="10.4" width="1.6" height="4.2" rx="0.6" fill="#D98282"/>
        <circle cx="16" cy="16.2" r="0.95" fill="#D98282"/>
      `;
    case 'Ibadah':
      // Mosque dome & crescent silhouette
      return `
        <path d="M16 7.4c-2.2 1.6-3.6 3.3-3.6 5.1h7.2c0-1.8-1.4-3.5-3.6-5.1z" fill="#FFFFFF"/>
        <rect x="11.2" y="13.1" width="9.6" height="4.8" rx="0.7" fill="#FFFFFF"/>
        <rect x="14.9" y="14.8" width="2.2" height="3.1" rx="0.8" fill="#5B928A"/>
      `;
    case 'Pemakaman':
      // Memorial headstone
      return `
        <path d="M12.2 17.5v-5.2a3.8 3.8 0 0 1 7.6 0v5.2h-7.6z" fill="#FFFFFF"/>
        <rect x="10.5" y="17.2" width="11" height="1.6" rx="0.5" fill="#FFFFFF"/>
        <rect x="14" y="11.6" width="4" height="1.1" rx="0.4" fill="#7F8C99"/>
      `;
    case 'Kuliner':
      // Fork and knife / spoon
      return `
        <rect x="12" y="8.2" width="1.4" height="9.8" rx="0.6" fill="#FFFFFF"/>
        <rect x="10.7" y="8.2" width="1" height="3.6" rx="0.4" fill="#FFFFFF"/>
        <rect x="13.7" y="8.2" width="1" height="3.6" rx="0.4" fill="#FFFFFF"/>
        <path d="M18.6 8.2c1.4 0 2.3 1.2 2.3 2.7 0 1.2-.7 2.2-1.6 2.5v4.6h-1.5v-4.6c-.9-.3-1.5-1.3-1.5-2.5 0-1.5.9-2.7 2.3-2.7z" fill="#FFFFFF"/>
      `;
    case 'Perdagangan & Niaga':
      // Storefront awning + shop
      return `
        <path d="M10.4 9.2h11.2l.8 2.8H9.6l.8-2.8z" fill="#FFFFFF"/>
        <rect x="10.6" y="12.6" width="10.8" height="5.4" rx="0.7" fill="#FFFFFF"/>
        <rect x="14.5" y="14.2" width="3" height="3.8" rx="0.4" fill="#B58B52"/>
      `;
  }
}

function createPinIcon(
  category: FacilityCategory,
  color: string,
  highlighted = false,
  isPrimaryLandmark = false
) {
  const size = highlighted ? 38 : isPrimaryLandmark ? 34 : 30;
  const ring = highlighted
    ? `<circle cx="16" cy="14" r="14" fill="${color}" fill-opacity="0.22" />`
    : '';
  const innerSvg = getCategoryInnerSvg(category);
  const html = `
    <svg width="${size}" height="${size}" viewBox="0 0 32 34" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 5px rgba(38,52,69,0.32));">
      ${ring}
      <path d="M16 2C9.92 2 5 6.92 5 13c0 7.7 11 18.5 11 18.5S27 20.7 27 13C27 6.92 22.08 2 16 2z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
      ${innerSvg}
    </svg>
  `;
  return L.divIcon({
    className: 'facility-pin-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size - 2],
    popupAnchor: [0, -(size - 4)],
  });
}

function createClusterIcon(count: number) {
  const dim = count >= 20 ? 40 : count >= 10 ? 36 : 32;
  const html = `
    <div style="
      width:${dim}px;height:${dim}px;border-radius:9999px;
      background:#315B72;color:#FFFFFF;border:2.5px solid #FFFFFF;
      box-shadow:0 4px 10px rgba(38,52,69,0.28);
      display:flex;align-items:center;justify-content:center;
      font-weight:700;font-size:12px;font-family:'Plus Jakarta Sans',sans-serif;
    ">${count}</div>
  `;
  return L.divIcon({
    className: 'facility-cluster-icon',
    html,
    iconSize: [dim, dim],
    iconAnchor: [dim / 2, dim / 2],
  });
}

function createHeatmapCanvasLayer(points: Array<[number, number, number]>) {
  const HeatLayer = L.Layer.extend({
    onAdd(map: L.Map) {
      const canvas = L.DomUtil.create('canvas', 'leaflet-heatmap-layer') as HTMLCanvasElement;
      canvas.style.position = 'absolute';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '450';
      this._canvas = canvas;
      map.getPanes().overlayPane.appendChild(canvas);
      map.on('moveend zoomend resize', this._redraw, this);
      this._map = map;
      this._redraw();
    },
    onRemove(map: L.Map) {
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      map.off('moveend zoomend resize', this._redraw, this);
    },
    _redraw() {
      const map: L.Map = this._map;
      const canvas: HTMLCanvasElement = this._canvas;
      if (!map || !canvas) return;
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(canvas, topLeft);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, size.x, size.y);

      const zoom = map.getZoom();
      const radius = Math.max(18, Math.min(48, (zoom - 10) * 5 + 22));
      const shadow = document.createElement('canvas');
      shadow.width = size.x;
      shadow.height = size.y;
      const sctx = shadow.getContext('2d');
      if (!sctx) return;

      for (const [lat, lng, weight] of points) {
        const pt = map.latLngToContainerPoint([lat, lng]);
        if (pt.x < -radius || pt.y < -radius || pt.x > size.x + radius || pt.y > size.y + radius) {
          continue;
        }
        const grad = sctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        const alpha = Math.min(0.6, Math.max(0.18, weight * 0.4));
        grad.addColorStop(0, `rgba(0,0,0,${alpha})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        sctx.fillStyle = grad;
        sctx.beginPath();
        sctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        sctx.fill();
      }

      const img = sctx.getImageData(0, 0, size.x, size.y);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a === 0) continue;
        const t = a / 255;
        let r = 108, g = 155, b = 135;
        if (t < 0.45) {
          r = 107;
          g = 145;
          b = 165;
        } else if (t < 0.75) {
          r = 214;
          g = 166;
          b = 109;
        } else {
          r = 217;
          g = 130;
          b = 130;
        }
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
        d[i + 3] = Math.round(a * 0.78);
      }
      ctx.putImageData(img, 0, 0);
    },
  });
  return new (HeatLayer as unknown as new () => L.Layer)();
}

function getPopulationColor(pop: number) {
  if (pop >= 6500) return '#315B72';
  if (pop >= 5000) return '#527B91';
  if (pop >= 4200) return '#7BA1B5';
  return '#B7CEDB';
}

export interface InteractiveLeafletMapProps {
  heightClass?: string;
  compact?: boolean;
  showCategoryChips?: boolean;
  onInspectFacility?: (fac: PublicFacility) => void;
  onMapPointClick?: (lat: number, lng: number) => void;
  clickCaptureMode?: boolean;
  clickCaptureHint?: string;
}

export function InteractiveLeafletMap({
  heightClass = 'h-[540px]',
  compact = false,
  showCategoryChips = true,
  onInspectFacility,
  onMapPointClick,
  clickCaptureMode = false,
  clickCaptureHint,
}: InteractiveLeafletMapProps) {
  const {
    layers,
    toggleLayerVisibility,
    filteredFacilities,
    activeCategories,
    toggleCategoryFilter,
    setAllCategoriesActive,
    selectedFacility,
    setSelectedFacility,
    selectedRegion,
    regionalHierarchy,
    focusOnRegion,
    focusOnAllRegions,
    basemap,
    setBasemap,
    mapFocusRequest,
    analysisOverlay,
    settings,
    setActiveSection,
    focusOnFacility,
  } = useGis();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const boundariesGroupRef = useRef<L.LayerGroup | null>(null);
  const outerBoundaryGroupRef = useRef<L.LayerGroup | null>(null);
  const buildingsGroupRef = useRef<L.LayerGroup | null>(null);
  const riversGroupRef = useRef<L.LayerGroup | null>(null);
  const roadsGroupRef = useRef<L.LayerGroup | null>(null);
  const importedGroupRef = useRef<L.LayerGroup | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const analysisGroupRef = useRef<L.LayerGroup | null>(null);
  const measureGroupRef = useRef<L.LayerGroup | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const initialFitDoneRef = useRef(false);

  const [zoomLevel, setZoomLevel] = useState(13);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLayerPopover, setShowLayerPopover] = useState(false);
  const [showLegend, setShowLegend] = useState(!compact);
  const [mapSearch, setMapSearch] = useState('');
  const [showMapSearchList, setShowMapSearchList] = useState(false);

  const [drawMode, setDrawMode] = useState<DrawToolMode>('none');
  const [measurePoints, setMeasurePoints] = useState<Array<[number, number]>>([]);

  const mapSearchResults = useMemo(() => {
    const q = mapSearch.trim().toLowerCase();
    if (!q) return [];
    const matchedVillages = regionalHierarchy.villages
      .filter((v) => v.kel_desa.toLowerCase().includes(q) || v.kecamata.toLowerCase().includes(q))
      .slice(0, 3)
      .map((v) => ({ type: 'region' as const, label: `${v.nama} (Kec. ${v.kecamata})`, region: v }));
    const matchedFacs = filteredFacilities
      .filter((f) => f.nama.toLowerCase().includes(q) || f.kel_desa.toLowerCase().includes(q))
      .slice(0, 5)
      .map((f) => ({ type: 'facility' as const, label: f.nama, sub: f.kel_desa, facility: f }));
    return [...matchedVillages, ...matchedFacs];
  }, [mapSearch, regionalHierarchy.villages, filteredFacilities]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const canvas = L.canvas({ padding: 0.4 });
    canvasRendererRef.current = canvas;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 12,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.scale({ imperial: false, metric: true, position: 'bottomright' }).addTo(map);

    const bm = BASEMAPS[basemap] || BASEMAPS.osm;
    const tile = L.tileLayer(bm.url, {
      attribution: bm.attribution,
      maxZoom: bm.maxZoom,
    }).addTo(map);

    const boundariesGroup = L.layerGroup().addTo(map);
    const outerBoundaryGroup = L.layerGroup().addTo(map);
    const buildingsGroup = L.layerGroup().addTo(map);
    const riversGroup = L.layerGroup().addTo(map);
    const roadsGroup = L.layerGroup().addTo(map);
    const importedGroup = L.layerGroup().addTo(map);
    const analysisGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);
    const measureGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileRef.current = tile;
    boundariesGroupRef.current = boundariesGroup;
    outerBoundaryGroupRef.current = outerBoundaryGroup;
    buildingsGroupRef.current = buildingsGroup;
    riversGroupRef.current = riversGroup;
    roadsGroupRef.current = roadsGroup;
    importedGroupRef.current = importedGroup;
    analysisGroupRef.current = analysisGroup;
    markersGroupRef.current = markersGroup;
    measureGroupRef.current = measureGroup;

    map.on('zoomend', () => setZoomLevel(map.getZoom()));
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    map.on('mouseout', () => setCursorCoords(null));

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update Basemap
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const bm = BASEMAPS[basemap] || BASEMAPS.osm;
    tileRef.current = L.tileLayer(bm.url, {
      attribution: bm.attribution,
      maxZoom: bm.maxZoom,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [basemap]);

  // Handle Map Clicks (Measure Distance / Area / Spatial Analysis Pick)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      if (clickCaptureMode && onMapPointClick) {
        onMapPointClick(lat, lng);
        return;
      }
      if (drawMode === 'measure-distance' || drawMode === 'measure-area') {
        setMeasurePoints((prev) => [...prev, [lat, lng]]);
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [clickCaptureMode, onMapPointClick, drawMode]);

  // Render Measurement Overlay
  const measurementResult = useMemo(() => {
    if (drawMode === 'measure-distance' && measurePoints.length >= 2) {
      let totalMeters = 0;
      for (let i = 0; i < measurePoints.length - 1; i++) {
        const res = measureDistanceAndBearing(
          measurePoints[i][0],
          measurePoints[i][1],
          measurePoints[i + 1][0],
          measurePoints[i + 1][1]
        );
        totalMeters += res.meters;
      }
      return { type: 'distance' as const, totalMeters };
    }
    if (drawMode === 'measure-area' && measurePoints.length >= 3) {
      const res = measurePolygonGeodesic(measurePoints);
      return { type: 'area' as const, ...res };
    }
    return null;
  }, [drawMode, measurePoints]);

  useEffect(() => {
    const group = measureGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (measurePoints.length === 0) return;

    measurePoints.forEach(([lat, lng], idx) => {
      L.circleMarker([lat, lng], {
        radius: 5,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#315B72',
        fillOpacity: 1,
      })
        .bindTooltip(`Titik ${idx + 1}`, { direction: 'top' })
        .addTo(group);
    });

    if (drawMode === 'measure-distance' && measurePoints.length >= 2) {
      L.polyline(measurePoints, {
        color: '#315B72',
        weight: 3,
        dashArray: '6 4',
      }).addTo(group);
    } else if (drawMode === 'measure-area' && measurePoints.length >= 3) {
      L.polygon(measurePoints, {
        color: '#315B72',
        weight: 2.5,
        fillColor: '#A9C5B5',
        fillOpacity: 0.35,
      }).addTo(group);
    }
  }, [drawMode, measurePoints]);

  // Render Administrative Boundaries & Population Choropleth
  useEffect(() => {
    const group = boundariesGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    const adminLayer = layers.find((l) => l.id === 'batas-administrasi');
    const popLayer = layers.find((l) => l.id === 'distribusi-populasi');

    const showPop = popLayer?.visible;
    const showAdmin = adminLayer?.visible;

    if (!showAdmin && !showPop) return;

    const features = (showPop ? popLayer?.features : adminLayer?.features) || [];
    if (!features.length) return;

    const geo = L.geoJSON(
      { type: 'FeatureCollection', features } as GeoJSON.FeatureCollection,
      {
        style: (feature) => {
          const kel = String(feature?.properties?.kel_desa || '');
          const isSelected =
            selectedRegion &&
            selectedRegion.level === 'Kelurahan/Desa' &&
            selectedRegion.kel_desa.toLowerCase() === kel.toLowerCase();

          if (showPop) {
            const pop = Number(feature?.properties?.population_est || 4000);
            return {
              color: isSelected ? '#263445' : popLayer?.strokeColor || '#315B72',
              weight: isSelected ? 3 : 1.5,
              fillColor: getPopulationColor(pop),
              fillOpacity: popLayer?.opacity ?? 0.55,
            };
          }

          return {
            color: isSelected ? '#263445' : adminLayer?.strokeColor || '#315B72',
            weight: isSelected ? 3 : adminLayer?.weight || 2,
            dashArray: isSelected ? undefined : adminLayer?.strokeDasharray || '5 4',
            fillColor: isSelected ? '#315B72' : adminLayer?.color || '#6B91A5',
            fillOpacity: isSelected ? 0.28 : adminLayer?.opacity ?? 0.2,
          };
        },
        onEachFeature: (feature, layer) => {
          const kel = String(feature.properties?.kel_desa || feature.properties?.nama || '');
          const summary = regionalHierarchy.villages.find(
            (v) => v.kel_desa.toLowerCase() === kel.toLowerCase()
          );

          if (settings.showRegionLabels && kel) {
            layer.bindTooltip(kel, {
              sticky: true,
              className: 'village-tooltip',
            });
          }

          layer.on('click', () => {
            if (clickCaptureMode || drawMode !== 'none') return;
            const facCount = summary?.facility_count ?? 0;
            const areaText = summary
              ? formatArea(summary.area_sqm, settings.areaUnit)
              : '—';
            const popText = summary ? formatNumber(summary.population_est) : '—';

            const popupEl = document.createElement('div');
            popupEl.className = 'p-3.5 space-y-2 text-[#263445]';
            popupEl.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#315B72;background:#EAF1F5;padding:2px 8px;border-radius:999px;">Wilayah Administrasi</span>
                <span style="font-size:10px;color:#718096;font-family:monospace;">${summary?.kode || ''}</span>
              </div>
              <div>
                <div style="font-size:14px;font-weight:700;color:#263445;">${summary?.nama || kel}</div>
                <div style="font-size:11px;color:#718096;">Kec. ${summary?.kecamata || '-'}, Kab. Banyumas</div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;background:#F5F7FA;border-radius:8px;border:1px solid #E5EAF0;">
                <div><div style="font-size:10px;color:#718096;">Luas</div><div style="font-size:11px;font-weight:700;">${areaText}</div></div>
                <div><div style="font-size:10px;color:#718096;">Fasilitas</div><div style="font-size:11px;font-weight:700;">${facCount} titik</div></div>
                <div><div style="font-size:10px;color:#718096;">Penduduk</div><div style="font-size:11px;font-weight:700;">${popText}</div></div>
              </div>
              ${
                summary?.officialProfile
                  ? `<div style="font-size:10px;color:#718096;line-height:1.4;">
                      <strong>Kantor:</strong> ${summary.officialProfile.alamatKantor}<br/>
                      <strong>KK:</strong> ${formatNumber(summary.officialProfile.demografi.kepalaKeluarga)} KK • <strong>Portal:</strong> <a href="${summary.officialProfile.websiteUrl}" target="_blank" rel="noreferrer" style="color:#315B72;text-decoration:underline;">${summary.officialProfile.websiteUrl.replace('https://', '').replace('/', '')}</a>
                    </div>`
                  : ''
              }
              <button data-goto-region="1" style="width:100%;padding:6px 10px;border-radius:8px;background:#315B72;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;">
                Lihat Detail Wilayah
              </button>
            `;
            const btn = popupEl.querySelector('[data-goto-region]');
            if (btn && summary) {
              btn.addEventListener('click', () => {
                focusOnRegion(summary, false);
                setActiveSection('wilayah');
              });
            }
            layer.bindPopup(popupEl, { maxWidth: 290 }).openPopup();
            if (summary) focusOnRegion(summary, false);
          });
        },
      }
    );

    geo.addTo(group);

    if (!initialFitDoneRef.current) {
      // Fit initially to Karanglewas or all boundaries
      const karanglewas = features.filter(
        (f) => String(f.properties.kecamata).toLowerCase() === 'karanglewas'
      );
      const b = getCollectionBounds(karanglewas.length ? karanglewas : features);
      if (b) {
        map.fitBounds(b, { padding: [24, 24] });
        initialFitDoneRef.current = true;
      }
    }
  }, [
    layers,
    selectedRegion,
    regionalHierarchy.villages,
    settings.showRegionLabels,
    settings.areaUnit,
    clickCaptureMode,
    drawMode,
    focusOnRegion,
    setActiveSection,
  ]);

  // Render Infrastructure / Building Footprints for all 4 Karanglewas villages (Canvas-rendered)
  useEffect(() => {
    const group = buildingsGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const infraLayer = layers.find((l) => l.id === 'infrastruktur-wilayah');
    if (!infraLayer || !infraLayer.visible || !infraLayer.features.length) {
      return;
    }

    L.geoJSON(
      {
        type: 'FeatureCollection',
        features: infraLayer.features,
      } as GeoJSON.FeatureCollection,
      {
        style: () => ({
          color: infraLayer.strokeColor || '#315B72',
          weight: zoomLevel >= 15 ? 0.8 : 0.45,
          fillColor: infraLayer.color || '#6B91A5',
          fillOpacity: infraLayer.opacity ?? 0.55,
        }),
        interactive: false,
      }
    ).addTo(group);
  }, [layers, zoomLevel]);

  // Render Outer Kecamatan Boundary, Rivers, and Road Network from QGIS
  useEffect(() => {
    const outerGroup = outerBoundaryGroupRef.current;
    const riversGroup = riversGroupRef.current;
    const roadsGroup = roadsGroupRef.current;
    if (!outerGroup || !riversGroup || !roadsGroup) return;

    outerGroup.clearLayers();
    riversGroup.clearLayers();
    roadsGroup.clearLayers();

    const outerLayer = layers.find((l) => l.id === 'batas-kecamatan-outer');
    if (outerLayer && outerLayer.visible && outerLayer.features.length) {
      L.geoJSON(
        { type: 'FeatureCollection', features: outerLayer.features } as GeoJSON.FeatureCollection,
        {
          style: () => ({
            color: outerLayer.color || '#C95B5B',
            weight: 2.2,
            opacity: outerLayer.opacity ?? 0.85,
            fill: false,
          }),
          interactive: false,
        }
      ).addTo(outerGroup);
    }

    const riverLayer = layers.find((l) => l.id === 'sungai-wilayah');
    if (riverLayer && riverLayer.visible && riverLayer.features.length) {
      L.geoJSON(
        { type: 'FeatureCollection', features: riverLayer.features } as GeoJSON.FeatureCollection,
        {
          style: () => ({
            color: riverLayer.color || '#4A90B8',
            weight: 3,
            opacity: riverLayer.opacity ?? 0.9,
          }),
          onEachFeature: (feature, lyr) => {
            const p = feature.properties || {};
            lyr.bindPopup(`
              <div style="padding:10px 12px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;">
                <div style="font-size:10px;font-weight:700;color:#4A90B8;text-transform:uppercase;">Jaringan Sungai</div>
                <div style="font-size:13px;font-weight:700;color:#263445;margin-top:2px;">${p.nama || 'Sungai'}</div>
                <div style="color:#718096;margin-top:4px;">Lebar: ${p.lebar_m || '-'} m • Kedalaman: ${p.kedalaman_m || '-'} m</div>
              </div>
            `);
          },
        }
      ).addTo(riversGroup);
    }

    const roadLayer = layers.find((l) => l.id === 'jaringan-jalan');
    if (roadLayer && roadLayer.visible && roadLayer.features.length) {
      L.geoJSON(
        { type: 'FeatureCollection', features: roadLayer.features } as GeoJSON.FeatureCollection,
        {
          style: (feature) => {
            const lvl = String(feature?.properties?.road_level || '');
            const isMajor = lvl === 'Jalan Utama/OSM' || lvl === 'Jalan Desa';
            return {
              color: roadLayer.color || '#D98245',
              weight: isMajor ? 2.2 : 1.3,
              opacity: roadLayer.opacity ?? 0.85,
            };
          },
          onEachFeature: (feature, lyr) => {
            const p = feature.properties || {};
            lyr.bindPopup(`
              <div style="padding:10px 12px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;">
                <div style="font-size:10px;font-weight:700;color:#D98245;text-transform:uppercase;">${p.road_level || 'Jaringan Jalan'}</div>
                <div style="font-size:13px;font-weight:700;color:#263445;margin-top:2px;">${p.nama || 'Ruas Jalan'}</div>
                <div style="color:#718096;margin-top:4px;">Jenis: ${p.jenis_jalan || '-'} • Lebar: ${p.lebar_m || '-'} m • Panjang: ${formatNumber(Number(p.length_m || 0), 0)} m</div>
              </div>
            `);
          },
        }
      ).addTo(roadsGroup);
    }
  }, [layers]);

  // Render Imported Dataset Layers
  useEffect(() => {
    const group = importedGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const importedLayers = layers.filter((l) => l.group === 'Dataset Impor' && l.visible);
    for (const layer of importedLayers) {
      L.geoJSON(
        { type: 'FeatureCollection', features: layer.features } as GeoJSON.FeatureCollection,
        {
          style: () => ({
            color: layer.color || '#315B72',
            weight: 2,
            fillColor: layer.color || '#315B72',
            fillOpacity: Math.min(0.45, layer.opacity),
            opacity: layer.opacity,
          }),
          pointToLayer: (_f, latlng) =>
            L.circleMarker(latlng, {
              radius: 6,
              color: '#FFFFFF',
              weight: 1.5,
              fillColor: layer.color || '#315B72',
              fillOpacity: layer.opacity,
            }),
          onEachFeature: (feature, leafletLayer) => {
            const name = String(feature.properties?.nama || layer.name);
            const cat = String(feature.properties?.category || layer.group);
            leafletLayer.bindPopup(`
              <div style="padding:10px 12px;font-family:'Plus Jakarta Sans',sans-serif;">
                <div style="font-size:10px;font-weight:700;color:#315B72;text-transform:uppercase;">Dataset Impor</div>
                <div style="font-size:13px;font-weight:700;color:#263445;margin-top:2px;">${name}</div>
                <div style="font-size:11px;color:#718096;margin-top:2px;">Layer: ${layer.name} • ${cat}</div>
              </div>
            `);
          },
        }
      ).addTo(group);
    }
  }, [layers]);

  // Render Public Facility Markers (with zoom-aware spatial clustering)
  useEffect(() => {
    const group = markersGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    // Filter by individual category layer visibility too
    const layerVisByCat = new Map<FacilityCategory, { visible: boolean; color: string; opacity: number }>();
    for (const cat of FACILITY_CATEGORIES) {
      const lid = `fasilitas-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const l = layers.find((x) => x.id === lid);
      layerVisByCat.set(cat, {
        visible: l ? l.visible : true,
        color: l?.color || CATEGORY_META[cat].color,
        opacity: l?.opacity ?? 0.95,
      });
    }

    const visibleFacilities = filteredFacilities.filter((f) => {
      const lv = layerVisByCat.get(f.category);
      return lv ? lv.visible : true;
    });

    const shouldCluster = settings.enableClustering && zoomLevel < 15 && visibleFacilities.length > 8;

    const attachFacilityPopup = (marker: L.Marker, fac: PublicFacility) => {
      const meta = CATEGORY_META[fac.category];
      const popupNode = document.createElement('div');
      popupNode.style.padding = '12px 14px';
      popupNode.style.fontFamily = "'Plus Jakarta Sans', sans-serif";
      popupNode.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:${meta.bgLight};color:${meta.color};border:1px solid ${meta.color}44;">
            ${fac.category} • ${fac.subcategory}
          </span>
          <span style="font-size:10px;color:#718096;">${fac.dataSource}</span>
        </div>
        <div style="font-size:14px;font-weight:700;color:#263445;line-height:1.3;">${fac.nama}</div>
        <div style="font-size:11px;color:#718096;margin-top:3px;">${fac.alamat}</div>
        <div style="margin-top:8px;padding:7px 9px;background:#F5F7FA;border-radius:8px;border:1px solid #E5EAF0;font-size:11px;color:#263445;display:grid;gap:3px;">
          <div><strong>Wilayah:</strong> Desa ${fac.kel_desa}, Kec. ${fac.kecamata}</div>
          <div><strong>Koordinat:</strong> <span style="font-family:monospace;">${formatCoords(fac.latitude, fac.longitude, settings.coordFormat)}</span></div>
          <div><strong>Jam Layanan:</strong> ${fac.jamOperasional || '-'}</div>
        </div>
        <p style="font-size:11px;color:#718096;margin:8px 0 8px;line-height:1.4;">${fac.deskripsi || 'Fasilitas pelayanan publik.'}</p>
        <div style="display:flex;gap:6px;">
          <button data-fac-detail="1" style="flex:1;padding:6px 10px;border-radius:8px;background:#315B72;color:#FFFFFF;font-size:11px;font-weight:600;border:none;cursor:pointer;">
            Lihat Detail
          </button>
        </div>
      `;

      const detailBtn = popupNode.querySelector('[data-fac-detail]');
      if (detailBtn) {
        detailBtn.addEventListener('click', () => {
          setSelectedFacility(fac);
          if (onInspectFacility) {
            onInspectFacility(fac);
          } else {
            setActiveSection('fasilitas');
          }
        });
      }

      marker.bindPopup(popupNode, { maxWidth: 310 });
      const isBalaiDesa =
        fac.category === 'Pemerintahan' && fac.nama.toLowerCase().includes('balai desa');
      marker.bindTooltip(`${fac.nama} • Desa ${fac.kel_desa}`, {
        direction: 'top',
        offset: [0, -26],
        permanent: isBalaiDesa && zoomLevel >= 15,
        className: 'village-tooltip',
      });
      marker.on('click', () => {
        setSelectedFacility(fac);
        if (onInspectFacility) onInspectFacility(fac);
      });
    };

    if (!shouldCluster) {
      for (const fac of visibleFacilities) {
        const lv = layerVisByCat.get(fac.category);
        const color = lv?.color || CATEGORY_META[fac.category].color;
        const isHighlighted = selectedFacility?.id === fac.id;
        const isLandmark = fac.category === 'Pemerintahan';
        const marker = L.marker([fac.latitude, fac.longitude], {
          icon: createPinIcon(fac.category, color, isHighlighted, isLandmark),
          opacity: lv?.opacity ?? 1,
        });
        attachFacilityPopup(marker, fac);
        marker.addTo(group);
        if (isHighlighted && mapFocusRequest?.highlightFeatureId === fac.id) {
          marker.openPopup();
        }
      }
      return;
    }

    // Grid pixel clustering
    const cellSize = 48;
    const clusters = new Map<string, PublicFacility[]>();
    for (const fac of visibleFacilities) {
      const pt = map.latLngToContainerPoint([fac.latitude, fac.longitude]);
      const key = `${Math.floor(pt.x / cellSize)}:${Math.floor(pt.y / cellSize)}`;
      const arr = clusters.get(key) || [];
      arr.push(fac);
      clusters.set(key, arr);
    }

    clusters.forEach((groupFacs) => {
      if (groupFacs.length === 1) {
        const fac = groupFacs[0];
        const lv = layerVisByCat.get(fac.category);
        const color = lv?.color || CATEGORY_META[fac.category].color;
        const isLandmark = fac.category === 'Pemerintahan';
        const marker = L.marker([fac.latitude, fac.longitude], {
          icon: createPinIcon(
            fac.category,
            color,
            selectedFacility?.id === fac.id,
            isLandmark
          ),
          opacity: lv?.opacity ?? 1,
        });
        attachFacilityPopup(marker, fac);
        marker.addTo(group);
      } else {
        const avgLat = groupFacs.reduce((s, f) => s + f.latitude, 0) / groupFacs.length;
        const avgLng = groupFacs.reduce((s, f) => s + f.longitude, 0) / groupFacs.length;
        const clusterMarker = L.marker([avgLat, avgLng], {
          icon: createClusterIcon(groupFacs.length),
        });
        clusterMarker.bindTooltip(`${groupFacs.length} fasilitas publik — klik untuk memperbesar`, {
          direction: 'top',
        });
        clusterMarker.on('click', () => {
          const bounds = L.latLngBounds(groupFacs.map((f) => [f.latitude, f.longitude]));
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
        });
        clusterMarker.addTo(group);
      }
    });
  }, [
    filteredFacilities,
    layers,
    zoomLevel,
    settings.enableClustering,
    settings.coordFormat,
    selectedFacility,
    mapFocusRequest,
    onInspectFacility,
    setSelectedFacility,
    setActiveSection,
  ]);

  // Render Spatial Analysis Overlay
  useEffect(() => {
    const group = analysisGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!analysisOverlay) return;

    if (analysisOverlay.heatPoints && analysisOverlay.heatPoints.length > 0) {
      const heat = createHeatmapCanvasLayer(analysisOverlay.heatPoints);
      heat.addTo(group);
    }

    if (analysisOverlay.geojson) {
      L.geoJSON(analysisOverlay.geojson, {
        style: (feature) => {
          const role = String(feature?.properties?.role || '');
          if (role === 'buffer') {
            return {
              color: '#315B72',
              weight: 2,
              dashArray: '5 4',
              fillColor: '#6B91A5',
              fillOpacity: 0.2,
            };
          }
          if (role === 'area-poly') {
            return {
              color: '#6C9B87',
              weight: 2.5,
              fillColor: '#A9C5B5',
              fillOpacity: 0.3,
            };
          }
          return {
            color: '#D6A66D',
            weight: 2.5,
            dashArray: '5 4',
          };
        },
        pointToLayer: (feature, latlng) => {
          const role = String(feature?.properties?.role || '');
          return L.circleMarker(latlng, {
            radius: role === 'origin' ? 8 : 6,
            color: '#FFFFFF',
            weight: 2,
            fillColor: role === 'origin' ? '#315B72' : '#D98282',
            fillOpacity: 0.95,
          });
        },
      }).addTo(group);
    }
  }, [analysisOverlay]);

  // Handle Focus Requests
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapFocusRequest) return;
    if (mapFocusRequest.bounds) {
      map.fitBounds(mapFocusRequest.bounds, { padding: [32, 32], maxZoom: 16 });
    } else if (mapFocusRequest.center) {
      map.setView(mapFocusRequest.center, mapFocusRequest.zoom || 15, { animate: true });
    }
  }, [mapFocusRequest]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleResetView = () => {
    focusOnAllRegions();
    const map = mapRef.current;
    const karanglewas = layers
      .find((l) => l.id === 'batas-administrasi')
      ?.features.filter((f) => String(f.properties.kecamata).toLowerCase() === 'karanglewas');
    if (map && karanglewas && karanglewas.length) {
      const b = getCollectionBounds(karanglewas);
      if (b) map.fitBounds(b, { padding: [24, 24] });
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={cn(
        'relative w-full rounded-[12px] overflow-hidden border border-[#E5EAF0] bg-white shadow-card',
        isFullscreen ? 'h-screen rounded-none' : heightClass
      )}
    >
      {/* Map Container */}
      <div
        ref={containerRef}
        className={cn(
          'w-full h-full z-0',
          (clickCaptureMode || drawMode !== 'none') && 'cursor-crosshair'
        )}
      />

      {/* Top Toolbar Overlay (Left: Search & Filters, Right: 3 Basemaps & Controls) */}
      <div className="absolute top-3 left-3 right-3 z-[500] flex items-start justify-between gap-3 pointer-events-none">
        <div className="flex flex-col gap-2 min-w-0 flex-1 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {/* Map Search */}
          <div className="relative w-56 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#718096] absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={mapSearch}
              onFocus={() => setShowMapSearchList(true)}
              onBlur={() => setTimeout(() => setShowMapSearchList(false), 180)}
              onChange={(e) => {
                setMapSearch(e.target.value);
                setShowMapSearchList(true);
              }}
              placeholder="Cari lokasi atau fasilitas di peta..."
              className="h-8 w-full pl-8 pr-7 rounded-[10px] border border-[#E5EAF0] bg-white/95 backdrop-blur-sm text-xs text-[#263445] shadow-sm focus:border-[#315B72] focus:outline-none"
            />
            {mapSearch && (
              <button
                type="button"
                onClick={() => setMapSearch('')}
                className="absolute right-2 top-2 text-[#718096] hover:text-[#263445]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {showMapSearchList && mapSearch.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-[#E5EAF0] rounded-[10px] shadow-panel overflow-hidden z-50">
                {mapSearchResults.length === 0 ? (
                  <div className="p-3 text-[11px] text-[#718096] text-center">
                    Tidak ditemukan lokasi yang cocok.
                  </div>
                ) : (
                  mapSearchResults.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={() => {
                        if (item.type === 'region') {
                          focusOnRegion(item.region, false);
                        } else {
                          focusOnFacility(item.facility, false);
                        }
                        setShowMapSearchList(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[#EAF1F5] border-b last:border-b-0 border-[#E5EAF0]"
                    >
                      <div className="font-semibold text-[#263445] truncate">{item.label}</div>
                      {item.type === 'facility' && (
                        <div className="text-[10px] text-[#718096]">Desa {item.sub}</div>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Measurement Tools */}
          {!compact && (
            <div className="flex items-center bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[10px] shadow-sm p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setDrawMode((m) => (m === 'measure-distance' ? 'none' : 'measure-distance'));
                  setMeasurePoints([]);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-[8px] text-[11px] font-medium flex items-center gap-1 transition-colors',
                  drawMode === 'measure-distance'
                    ? 'bg-[#315B72] text-white'
                    : 'text-[#263445] hover:bg-[#EAF1F5]'
                )}
                title="Ukur Jarak di Peta"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ukur Jarak</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawMode((m) => (m === 'measure-area' ? 'none' : 'measure-area'));
                  setMeasurePoints([]);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-[8px] text-[11px] font-medium flex items-center gap-1 transition-colors',
                  drawMode === 'measure-area'
                    ? 'bg-[#315B72] text-white'
                    : 'text-[#263445] hover:bg-[#EAF1F5]'
                )}
                title="Ukur Luas Poligon di Peta"
              >
                <Square className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ukur Luas</span>
              </button>
              {measurePoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMeasurePoints([])}
                  className="px-2 py-1 rounded-[8px] text-[11px] text-[#A24E4E] hover:bg-[#FDF1F1]"
                  title="Bersihkan pengukuran"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Category Quick Filter Chips */}
        {showCategoryChips && (
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={setAllCategoriesActive}
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium border shadow-sm transition-colors',
                activeCategories.length === FACILITY_CATEGORIES.length
                  ? 'bg-[#315B72] text-white border-[#315B72]'
                  : 'bg-white/95 text-[#263445] border-[#E5EAF0] hover:bg-[#EAF1F5]'
              )}
            >
              Semua ({filteredFacilities.length})
            </button>
            {FACILITY_CATEGORIES.map((cat) => {
              const active = activeCategories.includes(cat);
              const meta = CATEGORY_META[cat];
              const IconComp = CATEGORY_ICON_COMPONENT[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategoryFilter(cat)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border shadow-sm transition-all',
                    active
                      ? 'bg-white/95 text-[#263445] border-[#CBD5E1]'
                      : 'bg-white/60 text-[#718096] border-[#E5EAF0] opacity-65'
                  )}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: meta.color }}
                  >
                    <IconComp className="w-2.5 h-2.5" />
                  </span>
                  {cat}
                </button>
              );
            })}
          </div>
        )}
        </div>

        {/* Top Right Compact Controls + 3 Basemap Categories */}
        <div className="flex items-start gap-2 shrink-0 pointer-events-auto">
        {/* 3 Basemap Categories: OpenStreetMap, Satelit, Google Maps */}
        <div className="bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[10px] shadow-sm p-0.5 flex items-center gap-0.5">
          {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setBasemap(id)}
              className={cn(
                'px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium transition-colors whitespace-nowrap',
                basemap === id
                  ? 'bg-[#315B72] text-white shadow-sm'
                  : 'text-[#263445] hover:bg-[#EAF1F5]'
              )}
            >
              {BASEMAPS[id].label}
            </button>
          ))}
        </div>

        {/* Vertical Map Tools Stack */}
        <div className="flex flex-col gap-1.5">
          <div className="bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[10px] shadow-sm flex flex-col overflow-hidden">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              className="p-2 text-[#263445] hover:bg-[#EAF1F5] border-b border-[#E5EAF0]"
              title="Perbesar (Zoom In)"
              aria-label="Zoom In"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              className="p-2 text-[#263445] hover:bg-[#EAF1F5]"
              title="Perkecil (Zoom Out)"
              aria-label="Zoom Out"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[10px] shadow-sm flex flex-col overflow-hidden">
            <button
              type="button"
              onClick={() => setShowLayerPopover((v) => !v)}
              className={cn(
                'p-2 border-b border-[#E5EAF0] transition-colors',
                showLayerPopover ? 'bg-[#315B72] text-white' : 'text-[#263445] hover:bg-[#EAF1F5]'
              )}
              title="Kontrol Layer"
              aria-label="Kontrol Layer"
            >
              <LayersIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="p-2 text-[#263445] hover:bg-[#EAF1F5] border-b border-[#E5EAF0]"
              title="Reset Tampilan Peta"
              aria-label="Reset Peta"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 text-[#263445] hover:bg-[#EAF1F5]"
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              aria-label="Layar Penuh"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Click Capture / Measurement Live Banner */}
      {(clickCaptureMode || drawMode !== 'none') && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-[520] bg-[#263445] text-white px-3.5 py-2 rounded-[10px] shadow-panel text-xs flex items-center gap-3">
          <Crosshair className="w-4 h-4 text-[#A9C5B5] shrink-0" />
          <span>
            {clickCaptureMode
              ? clickCaptureHint || 'Klik titik pada peta untuk memilih koordinat.'
              : drawMode === 'measure-distance'
              ? measurementResult?.type === 'distance'
                ? `Total Jarak: ${formatDistance(measurementResult.totalMeters, settings.distanceUnit)}`
                : `Klik minimal 2 titik pada peta (${measurePoints.length} titik dipilih)`
              : measurementResult?.type === 'area'
              ? `Luas: ${formatArea(measurementResult.areaSqm, settings.areaUnit)} (${formatNumber(measurementResult.areaSqm, 0)} m²)`
              : `Klik minimal 3 titik poligon (${measurePoints.length} titik dipilih)`}
          </span>
          {drawMode !== 'none' && (
            <button
              type="button"
              onClick={() => {
                setDrawMode('none');
                setMeasurePoints([]);
              }}
              className="text-[#A9C5B5] hover:text-white font-semibold"
            >
              Selesai
            </button>
          )}
        </div>
      )}

      {/* Layer Control Popover */}
      {showLayerPopover && (
        <div className="absolute top-14 right-14 z-[510] w-72 bg-white border border-[#E5EAF0] rounded-[12px] shadow-panel overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[#E5EAF0] flex items-center justify-between bg-[#F5F7FA]">
            <span className="text-xs font-semibold text-[#263445]">Visibilitas Layer Peta</span>
            <button
              type="button"
              onClick={() => setShowLayerPopover(false)}
              className="text-[#718096] hover:text-[#263445]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAF0]">
            {layers.map((layer) => (
              <div key={layer.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: layer.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#263445] truncate">{layer.name}</div>
                    <div className="text-[10px] text-[#718096]">{formatNumber(layer.features.length)} fitur</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLayerVisibility(layer.id)}
                  className={cn(
                    'p-1.5 rounded-[8px] transition-colors',
                    layer.visible
                      ? 'bg-[#EAF1F5] text-[#315B72]'
                      : 'bg-[#F5F7FA] text-[#718096]'
                  )}
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Left: Legend + Coordinate Bar */}
      <div className="absolute bottom-3 left-3 z-[500] flex flex-col gap-2 max-w-[330px]">
        {!showLegend && (
          <button
            type="button"
            onClick={() => setShowLegend(true)}
            className="bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[9px] px-2.5 py-1 text-[11px] font-medium text-[#263445] hover:bg-[#EAF1F5] shadow-sm w-fit"
          >
            Tampilkan Legenda
          </button>
        )}
        {showLegend && (
          <div className="bg-white/95 backdrop-blur-sm border border-[#E5EAF0] rounded-[12px] shadow-panel p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#263445]">Legenda Peta</span>
              <button
                type="button"
                onClick={() => setShowLegend(false)}
                className="text-[#718096] hover:text-[#263445]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1.5 text-[10px]">
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 pb-1.5 border-b border-[#E5EAF0]">
                <div className="flex items-center gap-1.5 text-[#263445]">
                  <span className="w-3.5 h-0.5 border-t-2 border-[#C95B5B]" />
                  <span>Batas Kecamatan</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#263445]">
                  <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#315B72]" />
                  <span>Batas 4 Desa</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#263445]">
                  <span className="w-3.5 h-0.5 border-t-2 border-[#D98245]" />
                  <span>Jaringan Jalan</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#263445]">
                  <span className="w-3.5 h-0.5 border-t-2 border-[#4A90B8]" />
                  <span>Sungai</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {FACILITY_CATEGORIES.map((cat) => {
                  const IconComp = CATEGORY_ICON_COMPONENT[cat];
                  return (
                    <div key={cat} className="flex items-center gap-1.5 text-[#263445] min-w-0">
                      <span
                        className="w-4 h-4 rounded-full flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: CATEGORY_META[cat].color }}
                      >
                        <IconComp className="w-2.5 h-2.5" />
                      </span>
                      <span className="truncate">
                        {cat === 'Pemerintahan' ? 'Balai Desa / Pem.' : cat}
                      </span>
                    </div>
                  );
                })}
              </div>
              {layers.find((l) => l.id === 'distribusi-populasi')?.visible && (
                <div className="pt-1.5 border-t border-[#E5EAF0] space-y-1">
                  <div className="text-[10px] font-semibold text-[#718096]">
                    Populasi Penduduk Desa (Jiwa)
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-2 flex-1 rounded-sm bg-[#B7CEDB]" />
                    <span className="h-2 flex-1 rounded-sm bg-[#7BA1B5]" />
                    <span className="h-2 flex-1 rounded-sm bg-[#527B91]" />
                    <span className="h-2 flex-1 rounded-sm bg-[#315B72]" />
                  </div>
                  <div className="flex justify-between text-[9px] text-[#718096]">
                    <span>5.010</span>
                    <span>7.231</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Coordinate Display */}
        <div className="bg-white/92 backdrop-blur-sm border border-[#E5EAF0] rounded-[9px] px-2.5 py-1 text-[10px] font-mono text-[#263445] shadow-sm inline-flex items-center gap-2 w-fit">
          <span className="text-[#718096]">Zoom {zoomLevel}</span>
          <span className="text-[#CBD5E1]">|</span>
          <span>
            {cursorCoords
              ? formatCoords(cursorCoords.lat, cursorCoords.lng, settings.coordFormat)
              : formatCoords(DEFAULT_CENTER[0], DEFAULT_CENTER[1], settings.coordFormat)}
          </span>
        </div>
      </div>
    </div>
  );
}

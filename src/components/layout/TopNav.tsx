import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  Globe2,
  MapPin,
  Menu,
  RotateCcw,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import type { NavSection } from '@/types/gis';
import { Badge, CategoryBadge } from '@/components/ui/Primitives';
import { cn } from '@/utils/cn';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  peta: 'Peta Interaktif',
  wilayah: 'Data Wilayah',
  fasilitas: 'Fasilitas Publik',
  analisis: 'Analisis Spasial',
  layer: 'Manajemen Layer',
  data: 'Manajemen Data',
  laporan: 'Laporan & Statistik',
  pengaturan: 'Pengaturan',
};

export function TopNav({ onOpenMobileSidebar }: { onOpenMobileSidebar: () => void }) {
  const {
    activeSection,
    setActiveSection,
    selectedKecamatan,
    selectedDesa,
    regionalHierarchy,
    focusOnRegion,
    facilities,
    focusOnFacility,
    notifications,
    markAllNotificationsRead,
    settings,
    resetAllDemoData,
    globalSearchQuery,
    setGlobalSearchQuery,
  } = useGis();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return { regions: [], facilities: [] };

    const regions = regionalHierarchy.villages
      .filter(
        (v) =>
          v.kel_desa.toLowerCase().includes(q) ||
          v.kecamata.toLowerCase().includes(q) ||
          v.kode.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedFacilities = facilities
      .filter(
        (f) =>
          f.nama.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.subcategory.toLowerCase().includes(q) ||
          f.kel_desa.toLowerCase().includes(q) ||
          f.alamat.toLowerCase().includes(q)
      )
      .slice(0, 6);

    return { regions, facilities: matchedFacilities };
  }, [globalSearchQuery, regionalHierarchy.villages, facilities]);

  return (
    <header className="h-16 bg-white border-b border-[#E5EAF0] px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0 z-30 no-print">
      {/* Left: Mobile Menu + Brand/Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-[10px] border border-[#E5EAF0] text-[#263445] hover:bg-[#F5F7FA]"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-[#718096] min-w-0">
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#315B72] hover:underline truncate"
          >
            <Globe2 className="w-3.5 h-3.5 shrink-0" />
            Regional GIS
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1] shrink-0" />
          <span className="truncate hidden md:inline">Kab. Banyumas</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1] shrink-0 hidden md:inline" />
          <span className="font-semibold text-[#263445] truncate">
            {SECTION_TITLES[activeSection]}
          </span>
          {selectedKecamatan !== 'Semua' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1] shrink-0" />
              <Badge variant="primary">
                Kec. {selectedKecamatan}
                {selectedDesa !== 'Semua' ? ` / ${selectedDesa}` : ''}
              </Badge>
            </>
          )}
        </nav>

        <div className="sm:hidden font-semibold text-sm text-[#263445] truncate">
          {SECTION_TITLES[activeSection]}
        </div>
      </div>

      {/* Right: Search + Region Quick Select + Notifications + Settings + Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global Search */}
        <div className="relative hidden md:block w-56 xl:w-72">
          <Search className="w-4 h-4 text-[#718096] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={globalSearchQuery}
            onFocus={() => setShowSearchResults(true)}
            onBlur={() => setTimeout(() => setShowSearchResults(false), 180)}
            onChange={(e) => {
              setGlobalSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            placeholder="Cari lokasi, desa, fasilitas..."
            className="h-9 w-full pl-9 pr-8 rounded-[10px] border border-[#E5EAF0] bg-[#F5F7FA] text-xs text-[#263445] placeholder:text-[#718096] focus:bg-white focus:border-[#315B72] focus:outline-none focus:ring-2 focus:ring-[#315B72]/15"
          />
          {globalSearchQuery && (
            <button
              type="button"
              onClick={() => setGlobalSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-[#718096] hover:text-[#263445]"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {showSearchResults && globalSearchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E5EAF0] rounded-[12px] shadow-panel z-50 overflow-hidden">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#718096] bg-[#F5F7FA] border-b border-[#E5EAF0]">
                Hasil Pencarian Lokasi &amp; Fasilitas
              </div>
              {searchResults.regions.length === 0 && searchResults.facilities.length === 0 ? (
                <div className="px-3 py-4 text-xs text-[#718096] text-center">
                  Tidak ditemukan hasil untuk &ldquo;{globalSearchQuery}&rdquo;.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAF0]">
                  {searchResults.regions.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onMouseDown={() => {
                        focusOnRegion(r, true);
                        setShowSearchResults(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[#EAF1F5]/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#315B72] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#263445] truncate">
                            {r.nama}
                          </div>
                          <div className="text-[11px] text-[#718096] truncate">
                            Kec. {r.kecamata} • {r.kode}
                          </div>
                        </div>
                      </div>
                      <Badge variant="slate">Wilayah</Badge>
                    </button>
                  ))}

                  {searchResults.facilities.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onMouseDown={() => {
                        focusOnFacility(f, true);
                        setShowSearchResults(false);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[#EAF1F5]/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-[#6B91A5] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#263445] truncate">
                            {f.nama}
                          </div>
                          <div className="text-[11px] text-[#718096] truncate">
                            Desa {f.kel_desa}, Kec. {f.kecamata}
                          </div>
                        </div>
                      </div>
                      <CategoryBadge category={f.category} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Settings Shortcut */}
        <button
          type="button"
          onClick={() => setActiveSection('pengaturan')}
          className={cn(
            'p-2 rounded-[10px] border transition-colors',
            activeSection === 'pengaturan'
              ? 'border-[#315B72] bg-[#EAF1F5] text-[#315B72]'
              : 'border-[#E5EAF0] text-[#718096] hover:text-[#263445] hover:bg-[#F5F7FA]'
          )}
          title="Pengaturan Sistem"
          aria-label="Pengaturan"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifs((v) => !v);
              setShowProfileMenu(false);
            }}
            className="relative p-2 rounded-[10px] border border-[#E5EAF0] text-[#718096] hover:text-[#263445] hover:bg-[#F5F7FA]"
            title="Notifikasi Sistem"
            aria-label="Notifikasi"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#315B72] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5EAF0] rounded-[12px] shadow-panel z-50 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#E5EAF0] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#263445]">Notifikasi</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[#315B72] hover:underline"
                >
                  Tandai sudah dibaca
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAF0]">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn('px-3.5 py-2.5 text-xs space-y-0.5', !n.read && 'bg-[#EAF1F5]/45')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#263445]">{n.title}</span>
                      <span className="text-[10px] text-[#718096]">{n.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-[#718096] leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((v) => !v);
              setShowNotifs(false);
            }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-[10px] border border-[#E5EAF0] hover:bg-[#F5F7FA]"
          >
            <div className="h-7 w-7 rounded-[8px] bg-[#315B72] text-white flex items-center justify-center text-xs font-semibold">
              {settings.analystName
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-xs font-semibold text-[#263445] leading-tight">
                {settings.analystName}
              </div>
              <div className="text-[10px] text-[#718096] leading-tight">
                {settings.analystRole}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#718096] hidden lg:block" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E5EAF0] rounded-[12px] shadow-panel z-50 p-1.5">
              <div className="px-2.5 py-2 border-b border-[#E5EAF0] mb-1">
                <div className="text-xs font-semibold text-[#263445]">{settings.analystName}</div>
                <div className="text-[11px] font-medium text-[#315B72]">{settings.analystRole}</div>
                <div className="text-[10px] text-[#718096] truncate mt-0.5">{settings.agencyName}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('pengaturan');
                  setShowProfileMenu(false);
                }}
                className="w-full px-2.5 py-2 text-left text-xs text-[#263445] hover:bg-[#F5F7FA] rounded-[9px] flex items-center gap-2"
              >
                <User className="w-3.5 h-3.5 text-[#315B72]" />
                Profil &amp; Pengaturan
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllDemoData();
                  setShowProfileMenu(false);
                }}
                className="w-full px-2.5 py-2 text-left text-xs text-[#A24E4E] hover:bg-[#FDF1F1] rounded-[9px] flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Data Demo Lokal
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

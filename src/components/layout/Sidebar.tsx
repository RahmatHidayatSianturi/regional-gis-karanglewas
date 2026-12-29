import React from 'react';
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Database,
  Globe2,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MapPinned,
  Radar,
  Settings,
  X,
} from 'lucide-react';
import { useGis } from '@/context/GisContext';
import type { NavSection } from '@/types/gis';
import { cn } from '@/utils/cn';
import { formatNumber } from '@/utils/spatial';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'facilities' | 'layers' | 'regions';
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'peta', label: 'Peta Interaktif', icon: MapIcon },
  { id: 'wilayah', label: 'Data Wilayah', icon: MapPinned, badgeKey: 'regions' },
  { id: 'fasilitas', label: 'Fasilitas Publik', icon: Building2, badgeKey: 'facilities' },
  { id: 'analisis', label: 'Analisis Spasial', icon: Radar },
  { id: 'layer', label: 'Manajemen Layer', icon: Layers, badgeKey: 'layers' },
  { id: 'data', label: 'Manajemen Data', icon: Database },
  { id: 'laporan', label: 'Laporan & Statistik', icon: BarChart3 },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const {
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    layers,
    facilities,
    regionalHierarchy,
  } = useGis();

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const getBadgeValue = (key?: 'facilities' | 'layers' | 'regions') => {
    if (key === 'facilities') return formatNumber(facilities.length);
    if (key === 'layers') return formatNumber(layers.filter((l) => l.visible).length);
    if (key === 'regions') return formatNumber(regionalHierarchy.villages.length);
    return null;
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#263445]/45 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col bg-[#263445] text-[#EAF1F5] border-r border-[#1F2B3A] transition-all duration-200 shrink-0',
          sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-64',
          mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-[11px] bg-[#315B72] border border-white/15 flex items-center justify-center text-white shadow-sm shrink-0">
              <Globe2 className="w-5 h-5 text-[#A9C5B5]" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-white truncate">
                  Regional <span className="text-[#A9C5B5]">GIS</span>
                </div>
                <div className="text-[10px] text-[#B8C7D4] truncate">
                  Fasilitas Publik &amp; Wilayah
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-[10px] text-[#B8C7D4] hover:text-white hover:bg-white/10"
            aria-label="Tutup navigasi"
          >
            <X className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-[9px] border border-white/15 text-[#B8C7D4] hover:text-white hover:bg-white/10 transition-colors"
            title={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8CA2B5]">
              Menu Utama GIS
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const badge = getBadgeValue(item.badgeKey);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-[11px] text-[13px] font-medium transition-all relative',
                  active
                    ? 'bg-[#315B72] text-white shadow-sm'
                    : 'text-[#C6D4E0] hover:bg-white/[0.07] hover:text-white',
                  sidebarCollapsed && 'justify-center px-2'
                )}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#A9C5B5]" />
                )}
                <Icon
                  className={cn(
                    'w-[18px] h-[18px] shrink-0',
                    active ? 'text-[#A9C5B5]' : 'text-[#95AABF]'
                  )}
                />
                {!sidebarCollapsed && (
                  <>
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {badge && (
                      <span
                        className={cn(
                          'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-white/10 text-[#B8C7D4]'
                        )}
                      >
                        {badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Tagline / Attribution */}
        {!sidebarCollapsed && (
          <div className="p-3 border-t border-white/10">
            <div className="rounded-[11px] bg-white/[0.06] border border-white/10 p-3 space-y-1">
              <div className="text-[11px] font-semibold text-white">Regional GIS Platform</div>
              <p className="text-[10px] text-[#A9BAC9] leading-relaxed">
                Memetakan Fasilitas Publik. Memahami Wilayah. Memberdayakan Masyarakat.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

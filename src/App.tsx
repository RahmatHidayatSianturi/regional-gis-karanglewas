import React, { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { GisProvider, useGis } from '@/context/GisContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopNav } from '@/components/layout/TopNav';
import { Dashboard } from '@/pages/Dashboard';
import { InteractiveMap } from '@/pages/InteractiveMap';
import { RegionalData } from '@/pages/RegionalData';
import { PublicFacilities } from '@/pages/PublicFacilities';
import { SpatialAnalysis } from '@/pages/SpatialAnalysis';
import { LayerManagement } from '@/pages/LayerManagement';
import { DataManagement } from '@/pages/DataManagement';
import { Reports } from '@/pages/Reports';
import { Settings } from '@/pages/Settings';

function MainShell() {
  const { activeSection, loading, loadError } = useGis();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen h-screen flex bg-[#F5F7FA] text-[#263445] overflow-hidden">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopNav onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {loading ? (
            <div className="h-full min-h-[360px] flex flex-col items-center justify-center gap-3 text-[#718096]">
              <Loader2 className="w-8 h-8 animate-spin text-[#315B72]" />
              <div className="text-sm font-semibold text-[#263445]">
                Memuat Data Spasial Regional GIS...
              </div>
              <div className="text-xs text-[#718096]">
                Menyiapkan batas wilayah QGIS Kecamatan Karanglewas (4 desa) serta fasilitas publik
              </div>
            </div>
          ) : loadError ? (
            <div className="max-w-lg mx-auto mt-12 rounded-[14px] border border-[#F0CACA] bg-[#FDF1F1] p-6 text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-[#D98282] mx-auto" />
              <div className="text-sm font-bold text-[#263445]">Gagal Memuat Layer GIS</div>
              <div className="text-xs text-[#A24E4E]">{loadError}</div>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && <Dashboard />}
              {activeSection === 'peta' && <InteractiveMap />}
              {activeSection === 'wilayah' && <RegionalData />}
              {activeSection === 'fasilitas' && <PublicFacilities />}
              {activeSection === 'analisis' && <SpatialAnalysis />}
              {activeSection === 'layer' && <LayerManagement />}
              {activeSection === 'data' && <DataManagement />}
              {activeSection === 'laporan' && <Reports />}
              {activeSection === 'pengaturan' && <Settings />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GisProvider>
      <MainShell />
    </GisProvider>
  );
}

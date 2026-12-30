import { Outlet, useLocation } from 'react-router-dom';
import { useState, useCallback } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const TITLES = {
  '/': 'Dashboard',
  '/raw-materials': 'Raw Materials',
  '/suppliers': 'Suppliers',
  '/storage': 'Storage',
  '/production': 'Production',
  '/products': 'Products',
  '/boxes': 'Packaging & Boxes',
  '/sales': 'Sales Orders',
  '/billing': 'Billing & Invoices',
  '/reports': 'Reports & Insights',
  '/settings': 'Settings',
};

export default function AppLayout() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const title = pathname.startsWith('/billing/')
    ? 'Invoice Details'
    : TITLES[pathname] || 'CreamStock';

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const openSidebar = useCallback(() => setSidebarOpen(true), []);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />

      <div className="flex-1 flex flex-col min-w-0 h-dvh">
        <Topbar title={title} onMenuClick={openSidebar} />
        <main className="flex-1 overflow-y-auto px-4 py-5 md:px-6 lg:px-8 lg:py-6">
          <div className="max-w-[1440px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

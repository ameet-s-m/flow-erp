import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = (path: string) => {
    if (path.startsWith('/dashboard')) return 'Operational Dashboard';
    if (path.startsWith('/customers/')) return 'Customer Profile & Timeline';
    if (path.startsWith('/customers')) return 'Customer CRM';
    if (path.startsWith('/products/')) return 'Product Details & Stock';
    if (path.startsWith('/products')) return 'Product Catalog & Inventory';
    if (path.startsWith('/inventory/movements')) return 'Stock Movement Audit Log';
    if (path.startsWith('/challans/create')) return 'Create Delivery Challan';
    if (path.startsWith('/challans/')) return 'Delivery Challan Details';
    if (path.startsWith('/challans')) return 'Sales Delivery Challans';
    return 'Operations Portal';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <Navbar
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          pageTitle={getPageTitle(location.pathname)}
        />

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-150">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

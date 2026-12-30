import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import { ToastProvider } from './components/ui/Toast';

import Dashboard from './pages/dashboard/Dashboard';

import RawMaterialList from './pages/rawMaterials/RawMaterialList/RawMaterialList';
import SupplierList from './pages/suppliers/SupplierList/SupplierList';
import StorageList from './pages/storage/StorageList/StorageList';
import ProductionList from './pages/production/ProductionList/ProductionList';
import ProductList from './pages/products/ProductList/ProductList';
import BoxList from './pages/boxes/BoxList/BoxList';
import SaleList from './pages/sales/SaleList/SaleList';
import InvoiceList from './pages/billing/InvoiceList/InvoiceList';
import Reports from './pages/reports/Reports';
import Settings from './pages/settings/Settings';
import NotFound from './pages/NotFound/NotFound';
import InvoiceDetail from './pages/billing/InvoiceDetail/InvoiceDetail';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="raw-materials" element={<RawMaterialList />} />
            <Route path="suppliers" element={<SupplierList />} />
            <Route path="storage" element={<StorageList />} />
            <Route path="production" element={<ProductionList />} />
            <Route path="products" element={<ProductList />} />
            <Route path="boxes" element={<BoxList />} />
            <Route path="sales" element={<SaleList />} />
            <Route path="billing" element={<InvoiceList />} />
            <Route path="billing/:id" element={<InvoiceDetail />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
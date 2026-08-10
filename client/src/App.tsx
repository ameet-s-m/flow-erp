import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { CustomerList } from './pages/Customers/CustomerList';
import { CustomerDetail } from './pages/Customers/CustomerDetail';
import { ProductList } from './pages/Inventory/ProductList';
import { ProductDetail } from './pages/Inventory/ProductDetail';
import { MovementList } from './pages/Inventory/MovementList';
import { ChallanList } from './pages/Challans/ChallanList';
import { CreateChallan } from './pages/Challans/CreateChallan';
import { ChallanDetail } from './pages/Challans/ChallanDetail';
import { NotFound } from './pages/NotFound';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />

            {/* Protected Portal Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />

              {/* Customer CRM Module */}
              <Route path="customers" element={<CustomerList />} />
              <Route path="customers/:id" element={<CustomerDetail />} />

              {/* Product & Inventory Module */}
              <Route path="products" element={<ProductList />} />
              <Route path="products/:id" element={<ProductDetail />} />
              <Route path="inventory/movements" element={<MovementList />} />

              {/* Sales Challan Module */}
              <Route path="challans" element={<ChallanList />} />
              <Route
                path="challans/create"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'SALES']}>
                    <CreateChallan />
                  </ProtectedRoute>
                }
              />
              <Route path="challans/:id" element={<ChallanDetail />} />
            </Route>

            {/* 404 Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;

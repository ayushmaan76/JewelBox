import { AppShell } from '@/components/layout/app-shell';
import { AuthSync } from '@/components/auth-sync';
import { useAuthStore } from '@/stores/auth.store';
import { BillingPage } from '@/pages/billing';
import { BillDetailPage } from '@/pages/bill-detail';
import { NewBillingPage } from '@/pages/new-billing';
import { DashboardPage } from '@/pages/dashboard';
import { InventoryPage } from '@/pages/inventory';
import { LoginPage } from '@/pages/login';
import { RatesPage } from '@/pages/rates';
import { CustomersPage } from '@/pages/customers';
import { SuppliersPage } from '@/pages/suppliers';
import { PurchasesPage } from '@/pages/purchases';
import { ExpensesPage } from '@/pages/expenses';
import { ReportsPage } from '@/pages/reports';
import { SalesPage } from '@/pages/sales';
import { SettingsPage } from '@/pages/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api } from '@/lib/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchInterval: 15_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasToken = api.hasValidSession();
  if (!isAuthenticated || !hasToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthSync />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="billing/new" element={<NewBillingPage />} />
            <Route path="billing/:id" element={<BillDetailPage />} />
            <Route path="purchases" element={<PurchasesPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="rates" element={<RatesPage />} />
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

import { lazy, Suspense } from 'react';
import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../layouts/AdminLayout';
import PrivateRoute from './PrivateRoute';

const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'));
const ProductListPage = lazy(() => import('../pages/products/ProductListPage'));
const ProductFormPage = lazy(() => import('../pages/products/ProductFormPage'));
const CategoryPage = lazy(() => import('../pages/categories/CategoryPage'));
const CustomerListPage = lazy(() => import('../pages/customers/CustomerListPage'));
const CustomerFormPage = lazy(() => import('../pages/customers/CustomerFormPage'));
const InventoryPage = lazy(() => import('../pages/inventory/InventoryPage'));
const StockMovementsPage = lazy(() => import('../pages/inventory/StockMovementsPage'));
const POSPage = lazy(() => import('../pages/sales/POSPage'));
const SalesHistoryPage = lazy(() => import('../pages/sales/SalesHistoryPage'));
const SaleDetailPage = lazy(() => import('../pages/sales/SaleDetailPage'));
const InvoicePage = lazy(() => import('../pages/sales/InvoicePage'));
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage'));
const UserListPage = lazy(() => import('../pages/users/UserListPage'));
const UserFormPage = lazy(() => import('../pages/users/UserFormPage'));
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage'));
const AuditLogPage = lazy(() => import('../pages/audit/AuditLogPage'));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));

const PageLoader = () => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      width: '100%',
    }}
  >
    <CircularProgress color="primary" />
  </Box>
);

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          width: '100%',
        }}
      >
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const NotFoundPage = () => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      p: 3,
      bgcolor: 'background.default',
    }}
  >
    <Paper
      elevation={0}
      sx={{
        p: 5,
        maxWidth: 440,
        width: '100%',
        textAlign: 'center',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
      }}
    >
      <Typography variant="h2" color="primary" fontWeight={700} gutterBottom>
        404
      </Typography>
      <Typography variant="h5" gutterBottom>
        Page Not Found
      </Typography>
      <Typography variant="body2" sx={{ mb: 3 }}>
        The page you are looking for does not exist or has been moved.
      </Typography>
      <Button component={Link} to="/dashboard" variant="contained" color="primary">
        Go to Dashboard
      </Button>
    </Paper>
  </Box>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />

        <Route element={<PrivateRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/products" element={<ProductListPage />} />
            <Route path="/products/new" element={<ProductFormPage />} />
            <Route path="/products/:id/edit" element={<ProductFormPage />} />

            <Route path="/categories" element={<CategoryPage />} />

            <Route path="/customers" element={<CustomerListPage />} />
            <Route path="/customers/new" element={<CustomerFormPage />} />
            <Route path="/customers/:id/edit" element={<CustomerFormPage />} />

            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/inventory/movements" element={<StockMovementsPage />} />

            <Route path="/sales/new" element={<POSPage />} />
            <Route path="/sales" element={<SalesHistoryPage />} />
            <Route path="/sales/:id" element={<SaleDetailPage />} />
            <Route path="/sales/:id/invoice" element={<InvoicePage />} />

            <Route element={<PrivateRoute roles={['admin', 'manager']} />}>
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/users" element={<UserListPage />} />
            </Route>

            <Route element={<PrivateRoute roles={['admin']} />}>
              <Route path="/users/new" element={<UserFormPage />} />
              <Route path="/users/:id/edit" element={<UserFormPage />} />
              <Route path="/audit-logs" element={<AuditLogPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;

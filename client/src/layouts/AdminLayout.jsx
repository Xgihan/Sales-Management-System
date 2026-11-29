import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import './AdminLayout.css';

const AdminLayout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isDashboardRoute = location.pathname === '/dashboard';

  // Close mobile sidebar drawer whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const handleToggleMobile = useCallback(() => {
    setMobileOpen((prev) => !prev);
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div
      className={`admin-layout ${isDashboardRoute ? 'dashboard-layout' : ''} ${
        sidebarCollapsed ? 'sidebar-is-collapsed' : ''
      }`}
    >
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={handleToggleCollapse}
        onCloseMobile={handleCloseMobile}
      />

      {mobileOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={handleCloseMobile}
          aria-hidden="true"
        />
      )}

      <div className="admin-main-wrapper">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          mobileOpen={mobileOpen}
          onToggleMobile={handleToggleMobile}
          onToggleCollapse={handleToggleCollapse}
        />

        <main className="admin-main-content">
          <div className="admin-content-inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

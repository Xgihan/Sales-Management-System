import { useMemo, useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Avatar, Tooltip } from '@mui/material';
import {
  ShoppingCart,
  LayoutDashboard,
  Package,
  Tags,
  Users,
  Warehouse,
  Receipt,
  BarChart3,
  UserCog,
  Bell,
  FileText,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notificationService';
import './Sidebar.css';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Products',
    path: '/products',
    icon: Package,
  },
  {
    label: 'Categories',
    path: '/categories',
    icon: Tags,
  },
  {
    label: 'Customers',
    path: '/customers',
    icon: Users,
  },
  {
    label: 'Inventory',
    path: '/inventory',
    icon: Warehouse,
  },
  {
    label: 'New Sale',
    path: '/sales/new',
    icon: ShoppingCart,
  },
  {
    label: 'Sales History',
    path: '/sales',
    icon: Receipt,
    end: true,
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: BarChart3,
    roles: ['admin', 'manager'],
  },
  {
    label: 'Users',
    path: '/users',
    icon: UserCog,
    roles: ['admin', 'manager'],
  },
  {
    label: 'Notifications',
    path: '/notifications',
    icon: Bell,
  },
  {
    label: 'Audit Logs',
    path: '/audit-logs',
    icon: FileText,
    roles: ['admin'],
  },
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    roles: ['admin'],
  },
];

const formatRole = (role) => {
  if (!role) return 'Staff';
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const Sidebar = ({
  collapsed = false,
  mobileOpen = false,
  onToggleCollapse,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const visibleItems = useMemo(() => {
    const userRole = user?.role;
    return NAV_ITEMS.filter((item) => {
      if (!item.roles) return true;
      return userRole ? item.roles.includes(userRole) : false;
    });
  }, [user?.role]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await notificationService.getUnreadCount();
      const count = response.data?.data?.count ?? response.data?.count ?? 0;
      setUnreadCount(Number(count) || 0);
    } catch {
      // Keep the last known count if notification polling fails.
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isNavItemActive = (item, routerIsActive) => {
    if (item.path === '/sales') {
      return (
        location.pathname === '/sales' ||
        (location.pathname.startsWith('/sales/') && location.pathname !== '/sales/new')
      );
    }
    return routerIsActive;
  };

  return (
    <aside
      className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${
        mobileOpen ? 'sidebar-mobile-open' : ''
      }`}
      aria-label="Sidebar navigation"
    >
      <div className="sidebar-header">
        <div className="sidebar-brand" onClick={() => navigate('/dashboard')} role="button" tabIndex={0}>
          <div className="sidebar-logo-icon">
            <ShoppingCart size={20} strokeWidth={2.2} />
          </div>
          {!collapsed && (
            <span className="sidebar-brand-copy">
              <span className="sidebar-logo-text">Sales Pro</span>
              <span className="sidebar-brand-subtitle">Grow Your Business</span>
            </span>
          )}
        </div>

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>

        <button
          type="button"
          className="sidebar-mobile-close-btn"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <ul className="sidebar-nav-list">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const linkContent = (
              <NavLink
                to={item.path}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isNavItemActive(item, isActive) ? 'active' : ''}`
                }
              >
                <span className="sidebar-nav-icon">
                  <Icon size={20} strokeWidth={1.9} />
                </span>
                {!collapsed && <span className="sidebar-nav-label">{item.label}</span>}
                {item.label === 'Notifications' && unreadCount > 0 && (
                  <span className="sidebar-notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </NavLink>
            );

            return (
              <li key={item.path} className="sidebar-nav-item">
                {collapsed ? (
                  <Tooltip title={item.label} placement="right" arrow>
                    {linkContent}
                  </Tooltip>
                ) : (
                  linkContent
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <Avatar className="sidebar-user-avatar" alt={user?.name || 'User'}>
            {getInitials(user?.name)}
          </Avatar>
          {!collapsed && (
            <div className="sidebar-user-info">
              <span className="sidebar-user-name" title={user?.name}>
                {user?.name || 'User'}
              </span>
              <span className="sidebar-user-role">{formatRole(user?.role)}</span>
            </div>
          )}
        </div>

        {collapsed ? (
          <Tooltip title="Logout" placement="right" arrow>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={handleLogout}
              aria-label="Logout"
            >
              <LogOut size={19} />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;

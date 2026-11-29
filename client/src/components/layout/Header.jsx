import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material';
import { Bell, ChevronDown, LogOut, Menu as MenuIcon, Search, Settings, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notificationService';
import './Header.css';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/products': 'Products',
  '/categories': 'Categories',
  '/customers': 'Customers',
  '/inventory': 'Inventory',
  '/sales/new': 'New Sale',
  '/sales': 'Sales History',
  '/reports': 'Reports',
  '/users': 'Users',
  '/notifications': 'Notifications',
  '/audit-logs': 'Audit Logs',
  '/settings': 'Settings',
  '/profile': 'Profile',
};

const getPageTitle = (pathname) => {
  if (PAGE_TITLES[pathname]) {
    return PAGE_TITLES[pathname];
  }

  // Match longest prefix for nested routes (e.g. /products/new, /sales/:id)
  const sortedPrefixes = Object.keys(PAGE_TITLES).sort((a, b) => b.length - a.length);
  for (const prefix of sortedPrefixes) {
    if (pathname.startsWith(`${prefix}/`)) {
      if (prefix === '/sales') return 'Sale Details';
      return PAGE_TITLES[prefix];
    }
  }

  const segment = pathname.split('/').filter(Boolean)[0];
  if (!segment) return 'Dashboard';
  return segment
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const Header = ({ onToggleMobile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [unreadCount, setUnreadCount] = useState(0);
  const [anchorEl, setAnchorEl] = useState(null);
  const searchRef = useRef(null);

  const menuOpen = Boolean(anchorEl);
  const pageTitle = getPageTitle(location.pathname);
  const isDashboard = location.pathname === '/dashboard';

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await notificationService.getUnreadCount();
      const count = response.data?.data?.count ?? response.data?.count ?? 0;
      setUnreadCount(Number(count) || 0);
    } catch {
      // Keep previous count if notification polling fails silently
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount, location.pathname]);

  useEffect(() => {
    const handleSearchShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleSearchShortcut);
    return () => window.removeEventListener('keydown', handleSearchShortcut);
  }, []);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNavigate = (path) => {
    handleMenuClose();
    navigate(path);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <IconButton
          className="header-menu-btn"
          onClick={onToggleMobile}
          aria-label="Open navigation menu"
          size="medium"
        >
          <MenuIcon size={22} />
        </IconButton>

        <label className="header-search">
          <Search size={17} aria-hidden="true" />
          <input ref={searchRef} type="search" placeholder="Search anything..." aria-label="Search anything" />
          <kbd>Ctrl + K</kbd>
        </label>
        {!isDashboard && <h1 className="header-page-title">{pageTitle}</h1>}
      </div>

      <div className="header-right">
        <Tooltip title="Notifications">
          <IconButton
            className="header-notification-btn"
            onClick={() => navigate('/notifications')}
            aria-label={`Notifications (${unreadCount} unread)`}
          >
            <Badge
              badgeContent={unreadCount}
              color="error"
              max={99}
              invisible={unreadCount <= 0}
            >
              <Bell size={20} />
            </Badge>
          </IconButton>
        </Tooltip>

        <button
          type="button"
          className="header-user-trigger"
          onClick={handleMenuOpen}
          aria-controls={menuOpen ? 'header-user-menu' : undefined}
          aria-haspopup="true"
          aria-expanded={menuOpen ? 'true' : undefined}
        >
          <Avatar className="header-user-avatar" alt={user?.name || 'User'}>
            {getInitials(user?.name)}
          </Avatar>
          <div className="header-user-meta">
            <span className="header-user-name">{user?.name || 'User'}</span>
            <span className="header-user-email">{user?.email || ''}</span>
          </div>
          <ChevronDown size={16} className={`header-chevron ${menuOpen ? 'open' : ''}`} />
        </button>

        <Menu
          id="header-user-menu"
          anchorEl={anchorEl}
          open={menuOpen}
          onClose={handleMenuClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            elevation: 3,
            sx: {
              mt: 1,
              minWidth: 200,
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
            },
          }}
        >
          <MenuItem onClick={() => handleNavigate('/profile')}>
            <ListItemIcon>
              <User size={18} />
            </ListItemIcon>
            Profile
          </MenuItem>
          {user?.role === 'admin' && (
            <MenuItem onClick={() => handleNavigate('/settings')}>
              <ListItemIcon>
                <Settings size={18} />
              </ListItemIcon>
              Settings
            </MenuItem>
          )}
          <Divider />
          <MenuItem onClick={handleLogout} sx={{ color: 'var(--error)' }}>
            <ListItemIcon sx={{ color: 'var(--error)' }}>
              <LogOut size={18} />
            </ListItemIcon>
            Logout
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
};

export default Header;

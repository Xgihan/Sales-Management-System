import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Skeleton,
} from '@mui/material';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Info,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import notificationService from '../../services/notificationService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import './NotificationsPage.css';

const TYPE_META = {
  low_stock: {
    label: 'Low Stock',
    icon: AlertTriangle,
    className: 'is-warning',
  },
  out_of_stock: {
    label: 'Out of Stock',
    icon: XCircle,
    className: 'is-error',
  },
  system: {
    label: 'System',
    icon: Info,
    className: 'is-info',
  },
};

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);

  const [typeFilter, setTypeFilter] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [typeFilter, readFilter]);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (readFilter !== '') params.isRead = readFilter;
      if (typeFilter) params.type = typeFilter;

      const res = await notificationService.getNotifications(params);
      const data = res.data?.data || {};
      setNotifications(data.notifications || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [page, readFilter, typeFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const displayedNotifications = useMemo(() => {
    if (!typeFilter) return notifications;
    return notifications.filter((n) => n.type === typeFilter);
  }, [notifications, typeFilter]);

  const unreadCount = useMemo(
    () => displayedNotifications.filter((n) => !n.isRead).length,
    [displayedNotifications]
  );

  const handleMarkAsRead = async (id) => {
    setMarkingId(id);
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
      );
      toast.success('Notification marked as read.');
    } catch (error) {
      toast.error(error?.message || 'Failed to mark notification as read.');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(error?.message || 'Failed to mark all notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="notifications-page page-container">
      <PageHeader
        title="Notifications"
        subtitle="Stay informed about low stock alerts, out-of-stock items, and system events."
        actions={
          <Button
            variant="contained"
            color="primary"
            startIcon={<CheckCheck size={17} />}
            disabled={markingAll || unreadCount === 0}
            onClick={handleMarkAllAsRead}
          >
            {markingAll ? 'Marking...' : 'Mark All as Read'}
          </Button>
        }
      />

      <div className="notifications-toolbar card">
        <div className="notifications-filters">
          <FormControl size="small" className="notifications-filter-select">
            <InputLabel id="notif-type-label">Type</InputLabel>
            <Select
              labelId="notif-type-label"
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              <MenuItem value="low_stock">Low Stock</MenuItem>
              <MenuItem value="out_of_stock">Out of Stock</MenuItem>
              <MenuItem value="system">System</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" className="notifications-filter-select">
            <InputLabel id="notif-read-label">Read Status</InputLabel>
            <Select
              labelId="notif-read-label"
              label="Read Status"
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="false">Unread</MenuItem>
              <MenuItem value="true">Read</MenuItem>
            </Select>
          </FormControl>
        </div>
      </div>

      {loading ? (
        <div className="notifications-list">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card key={`notif-skel-${idx}`} className="notification-card">
              <CardContent>
                <Skeleton variant="text" width="35%" height={24} />
                <Skeleton variant="text" width="80%" height={20} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : displayedNotifications.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You're all caught up! No notifications match your selected filters."
          />
        </div>
      ) : (
        <div className="notifications-list">
          {displayedNotifications.map((notif) => {
            const meta = TYPE_META[notif.type] || TYPE_META.system;
            const Icon = meta.icon;
            return (
              <Card
                key={notif._id}
                className={`notification-card ${
                  !notif.isRead ? 'notification-card--unread' : ''
                } ${!notif.isRead ? `notification-border-${meta.className}` : ''}`}
              >
                <CardContent className="notification-card-content">
                  <div className={`notification-icon ${meta.className}`}>
                    <Icon size={20} />
                  </div>

                  <div className="notification-body">
                    <div className="notification-top-row">
                      <div className="notification-title-group">
                        <h3 className="notification-title">{notif.title}</h3>
                        <StatusBadge status={notif.type} label={meta.label} />
                        {!notif.isRead && (
                          <span className="notification-unread-dot" title="Unread" />
                        )}
                      </div>
                      <span className="notification-date">
                        {formatDateTime(notif.createdAt)}
                      </span>
                    </div>

                    <p className="notification-message">{notif.message}</p>
                  </div>

                  {!notif.isRead && (
                    <div className="notification-action">
                      <Button
                        size="small"
                        variant="outlined"
                        color="primary"
                        startIcon={<Check size={15} />}
                        disabled={markingId === notif._id}
                        onClick={() => handleMarkAsRead(notif._id)}
                      >
                        {markingId === notif._id ? 'Saving...' : 'Mark as Read'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="notifications-pagination">
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, val) => setPage(val)}
            color="primary"
            shape="rounded"
          />
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;

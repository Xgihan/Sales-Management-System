import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Button,
  Chip,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  Edit,
  Plus,
  Power,
  PowerOff,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import userService from '../../services/userService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import './UserListPage.css';

const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  sales_staff: 'Sales Staff',
};

const ROLE_CHIP_COLORS = {
  admin: 'primary',
  manager: 'info',
  sales_staff: 'default',
};

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const UserListPage = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [confirmState, setConfirmState] = useState({
    open: false,
    targetUser: null,
    loading: false,
  });

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter !== '') params.isActive = statusFilter;

      const res = await userService.getUsers(params);
      const data = res.data?.data || {};
      setUsers(data.users || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenToggleConfirm = (targetUser) => {
    setConfirmState({
      open: true,
      targetUser,
      loading: false,
    });
  };

  const handleCloseConfirm = () => {
    if (confirmState.loading) return;
    setConfirmState({ open: false, targetUser: null, loading: false });
  };

  const handleConfirmToggleStatus = async () => {
    const target = confirmState.targetUser;
    if (!target) return;

    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await userService.toggleStatus(target._id);
      const updated = res.data?.data;
      toast.success(
        res.data?.message ||
          `User "${target.name}" ${target.isActive ? 'deactivated' : 'activated'} successfully.`
      );
      setUsers((prev) =>
        prev.map((item) =>
          item._id === target._id
            ? { ...item, isActive: updated?.isActive ?? !item.isActive }
            : item
        )
      );
      setConfirmState({ open: false, targetUser: null, loading: false });
    } catch (error) {
      toast.error(error?.message || 'Failed to update user status.');
      setConfirmState((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(searchInput || roleFilter || statusFilter !== '');

  const columns = [
    {
      id: 'name',
      label: 'User',
      minWidth: 210,
      render: (row) => (
        <div className="user-name-cell">
          <Avatar className="user-avatar">{getInitials(row.name)}</Avatar>
          <div className="user-name-meta">
            <span className="user-name-text">{row.name}</span>
            {row.phone && <span className="user-phone-text">{row.phone}</span>}
          </div>
        </div>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      minWidth: 210,
      render: (row) => <span className="user-email-text">{row.email}</span>,
    },
    {
      id: 'role',
      label: 'Role',
      align: 'center',
      render: (row) => (
        <Chip
          size="small"
          label={ROLE_LABELS[row.role] || row.role}
          color={ROLE_CHIP_COLORS[row.role] || 'default'}
          variant={row.role === 'sales_staff' ? 'outlined' : 'filled'}
          className="user-role-chip"
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'active' : 'inactive'} />
      ),
    },
    ...(isAdmin
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            render: (row) => {
              const isSelf = row._id === currentUser?._id;
              return (
                <div
                  className="user-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Tooltip title="Edit user">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => navigate(`/users/${row._id}/edit`)}
                      aria-label={`Edit ${row.name}`}
                    >
                      <Edit size={17} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip
                    title={
                      isSelf
                        ? 'Cannot deactivate your own account'
                        : row.isActive
                        ? 'Deactivate user'
                        : 'Activate user'
                    }
                  >
                    <span>
                      <IconButton
                        size="small"
                        color={row.isActive ? 'error' : 'success'}
                        disabled={isSelf}
                        onClick={() => handleOpenToggleConfirm(row)}
                        aria-label={
                          row.isActive
                            ? `Deactivate ${row.name}`
                            : `Activate ${row.name}`
                        }
                      >
                        {row.isActive ? <PowerOff size={17} /> : <Power size={17} />}
                      </IconButton>
                    </span>
                  </Tooltip>
                </div>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <div className="user-list-page page-container">
      <PageHeader
        title="User Management"
        subtitle="Manage team accounts, roles, and access permissions."
        actions={
          isAdmin && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<Plus size={18} />}
              onClick={() => navigate('/users/new')}
            >
              Add User
            </Button>
          )
        }
      />

      <div className="user-toolbar card">
        <div className="user-search-box">
          <TextField
            fullWidth
            size="small"
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} className="user-search-icon" />
                </InputAdornment>
              ),
              endAdornment: searchInput ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
          />
        </div>

        <div className="user-filter-group">
          <FormControl size="small" className="user-filter-select">
            <InputLabel id="user-role-filter-label">Role</InputLabel>
            <Select
              labelId="user-role-filter-label"
              label="Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <MenuItem value="">All Roles</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
              <MenuItem value="manager">Manager</MenuItem>
              <MenuItem value="sales_staff">Sales Staff</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" className="user-filter-select">
            <InputLabel id="user-status-filter-label">Status</InputLabel>
            <Select
              labelId="user-status-filter-label"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </Select>
          </FormControl>

          {hasActiveFilters && (
            <Button
              variant="text"
              color="secondary"
              size="small"
              startIcon={<X size={15} />}
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        emptyMessage="No users found"
        emptyDescription={
          hasActiveFilters
            ? 'Try adjusting your search, role, or status filters.'
            : 'Add a user to grant team members access to the system.'
        }
        onRowClick={isAdmin ? (row) => navigate(`/users/${row._id}/edit`) : undefined}
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.targetUser?.isActive ? 'Deactivate User' : 'Activate User'
        }
        message={
          confirmState.targetUser?.isActive
            ? `Are you sure you want to deactivate "${confirmState.targetUser?.name}"? They will no longer be able to sign in.`
            : `Are you sure you want to activate "${confirmState.targetUser?.name}"?`
        }
        confirmText={confirmState.targetUser?.isActive ? 'Deactivate' : 'Activate'}
        severity={confirmState.targetUser?.isActive ? 'error' : 'warning'}
        loading={confirmState.loading}
        onConfirm={handleConfirmToggleStatus}
        onCancel={handleCloseConfirm}
      />
    </div>
  );
};

export default UserListPage;

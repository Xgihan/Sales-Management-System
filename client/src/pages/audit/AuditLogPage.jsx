import { useState, useEffect, useCallback } from 'react';
import {
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Button,
} from '@mui/material';
import {
  Calendar,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import auditLogService from '../../services/auditLogService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import './AuditLogPage.css';

const AUDIT_MODULE_OPTIONS = [
  { value: 'auth', label: 'Auth' },
  { value: 'user', label: 'User' },
  { value: 'product', label: 'Product' },
  { value: 'category', label: 'Category' },
  { value: 'customer', label: 'Customer' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'sale', label: 'Sale' },
  { value: 'refund', label: 'Refund' },
  { value: 'settings', label: 'Settings' },
];

const MODULE_CHIP_CLASS = {
  auth: 'audit-module-chip--auth',
  user: 'audit-module-chip--user',
  product: 'audit-module-chip--product',
  category: 'audit-module-chip--category',
  customer: 'audit-module-chip--customer',
  inventory: 'audit-module-chip--inventory',
  sale: 'audit-module-chip--sale',
  refund: 'audit-module-chip--refund',
  settings: 'audit-module-chip--settings',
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

const formatModuleLabel = (moduleName) => {
  if (!moduleName) return '-';
  return moduleName.charAt(0).toUpperCase() + moduleName.slice(1);
};

const AuditLogPage = () => {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [moduleFilter, setModuleFilter] = useState('');
  const [actionInput, setActionInput] = useState('');
  const debouncedAction = useDebounce(actionInput, 400);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [moduleFilter, debouncedAction, startDate, endDate]);

  const fetchAuditLogs = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }

    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (moduleFilter) params.module = moduleFilter;
      if (debouncedAction.trim()) params.action = debouncedAction.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await auditLogService.getLogs(params);
      const data = res.data?.data || {};
      setLogs(data.logs || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems ?? (data.logs?.length || 0));
    } catch (error) {
      toast.error(error?.message || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, page, moduleFilter, debouncedAction, startDate, endDate]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const handleResetFilters = () => {
    setModuleFilter('');
    setActionInput('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(moduleFilter || actionInput || startDate || endDate);

  const columns = [
    {
      id: 'user',
      label: 'User',
      minWidth: 180,
      render: (row) => (
        <div className="audit-user-cell">
          <span className="audit-user-name">{row.user?.name || 'System'}</span>
          {row.user?.email && (
            <span className="audit-user-email">{row.user.email}</span>
          )}
        </div>
      ),
    },
    {
      id: 'action',
      label: 'Action',
      minWidth: 160,
      render: (row) => (
        <span className="audit-action-badge">{row.action || '-'}</span>
      ),
    },
    {
      id: 'module',
      label: 'Module',
      minWidth: 120,
      render: (row) => (
        <Chip
          label={formatModuleLabel(row.module)}
          size="small"
          className={`audit-module-chip ${MODULE_CHIP_CLASS[row.module] || ''}`}
        />
      ),
    },
    {
      id: 'description',
      label: 'Description',
      minWidth: 260,
      render: (row) => (
        <span className="audit-description-text">
          {row.description || '-'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      label: 'Date',
      minWidth: 170,
      render: (row) => (
        <span className="audit-date-text">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ];

  if (!isAdmin) {
    return (
      <div className="page-container audit-log-page">
        <PageHeader
          title="Audit Logs"
          subtitle="Track administrative, inventory, and sales activities across the system"
        />
        <div className="card audit-restricted-card">
          <ShieldCheck size={40} className="audit-restricted-icon" />
          <h3>Administrator Access Required</h3>
          <p className="text-muted">
            Only administrators can view system audit logs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container audit-log-page">
      <PageHeader
        title="Audit Logs"
        subtitle="Track administrative, inventory, and sales activities across the system"
        actions={
          <div className="audit-count-pill">
            <span>{totalItems}</span>
            <span>{totalItems === 1 ? 'entry' : 'entries'}</span>
          </div>
        }
      />

      <div className="card audit-filters-card">
        <div className="audit-filters-grid">
          <TextField
            size="small"
            placeholder="Filter by action..."
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color="var(--text-muted)" />
                </InputAdornment>
              ),
            }}
          />

          <FormControl size="small" fullWidth>
            <InputLabel id="audit-module-filter-label">Module</InputLabel>
            <Select
              labelId="audit-module-filter-label"
              label="Module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
            >
              <MenuItem value="">All Modules</MenuItem>
              {AUDIT_MODULE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            size="small"
            type="date"
            label="From Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Calendar size={15} color="var(--text-muted)" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            size="small"
            type="date"
            label="To Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Calendar size={15} color="var(--text-muted)" />
                </InputAdornment>
              ),
            }}
          />

          {hasActiveFilters && (
            <Button
              variant="outlined"
              color="secondary"
              size="small"
              startIcon={<X size={15} />}
              onClick={handleResetFilters}
              className="audit-reset-btn"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="card audit-table-card">
        <DataTable
          columns={columns}
          rows={logs}
          loading={loading}
          emptyMessage="No audit logs found"
          emptyDescription={
            hasActiveFilters
              ? 'Try clearing or adjusting your module, action, or date filters.'
              : 'System activity logs will appear here as users perform actions.'
          }
          pagination={{
            page,
            totalPages,
            onPageChange: setPage,
          }}
        />
      </div>
    </div>
  );
};

export default AuditLogPage;

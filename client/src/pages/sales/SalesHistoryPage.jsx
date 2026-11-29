import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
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
  Calendar,
  Eye,
  Plus,
  Printer,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import useDebounce from '../../hooks/useDebounce';
import saleService from '../../services/saleService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import './SalesHistoryPage.css';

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

const formatPaymentMethod = (method) => {
  if (!method) return '-';
  return String(method)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const SalesHistoryPage = () => {
  const navigate = useNavigate();

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, paymentFilter, startDate, endDate]);

  const fetchSales = useCallback(async () => {
    if (startDate && endDate && startDate > endDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }

    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter) params.saleStatus = statusFilter;
      if (paymentFilter) params.paymentMethod = paymentFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await saleService.getSales(params);
      const data = res.data?.data || {};
      setSales(data.sales || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load sales history.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, paymentFilter, startDate, endDate]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setPaymentFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchInput || statusFilter || paymentFilter || startDate || endDate
  );

  const columns = [
    {
      id: 'invoiceNumber',
      label: 'Invoice #',
      render: (row) => (
        <span className="sales-invoice-code">{row.invoiceNumber || '-'}</span>
      ),
    },
    {
      id: 'customer',
      label: 'Customer',
      render: (row) => (
        <span className="sales-customer-name">{row.customer?.name || 'Guest'}</span>
      ),
    },
    {
      id: 'items',
      label: 'Items',
      align: 'center',
      render: (row) => row.items?.length ?? 0,
    },
    {
      id: 'totalAmount',
      label: 'Total',
      align: 'right',
      render: (row) => (
        <span className="sales-total-amount">{formatCurrency(row.totalAmount)}</span>
      ),
    },
    {
      id: 'paymentMethod',
      label: 'Payment Method',
      render: (row) => (
        <span className="sales-payment-method">
          {formatPaymentMethod(row.paymentMethod)}
        </span>
      ),
    },
    {
      id: 'saleStatus',
      label: 'Status',
      align: 'center',
      render: (row) => <StatusBadge status={row.saleStatus} />,
    },
    {
      id: 'createdAt',
      label: 'Date',
      minWidth: 165,
      render: (row) => (
        <span className="sales-date-text">{formatDateTime(row.createdAt)}</span>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="sales-row-actions" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="View Sale Details">
            <IconButton
              size="small"
              color="primary"
              onClick={() => navigate(`/sales/${row._id}`)}
              aria-label={`View ${row.invoiceNumber}`}
            >
              <Eye size={17} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Print Invoice">
            <IconButton
              size="small"
              color="secondary"
              onClick={() => navigate(`/sales/${row._id}/invoice`)}
              aria-label={`Print ${row.invoiceNumber}`}
            >
              <Printer size={17} />
            </IconButton>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div className="sales-history-page page-container">
      <div className="sales-page-heading">
        <div className="sales-page-heading-icon" aria-hidden="true">
          <Receipt size={38} strokeWidth={1.8} />
        </div>
        <PageHeader
          title="Sales History"
          subtitle="Review completed orders, refunds, cancellations, and printable invoices."
          actions={
            <Button
              variant="contained"
              color="primary"
              startIcon={<Plus size={18} />}
              onClick={() => navigate('/sales/new')}
            >
              New Sale (POS)
            </Button>
          }
        />
      </div>

      <div className="sales-toolbar card">
        <div className="sales-search-row">
          <div className="sales-search-box">
            <TextField
              fullWidth
              size="small"
              placeholder="Search by invoice number (e.g., INV-0001)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} className="sales-search-icon" />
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

          <FormControl size="small" className="sales-filter-select">
            <InputLabel id="sales-status-filter-label">Status</InputLabel>
            <Select
              labelId="sales-status-filter-label"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="partially_refunded">Partially Refunded</MenuItem>
              <MenuItem value="refunded">Refunded</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" className="sales-filter-select">
            <InputLabel id="sales-payment-filter-label">Payment</InputLabel>
            <Select
              labelId="sales-payment-filter-label"
              label="Payment"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <MenuItem value="">All Methods</MenuItem>
              <MenuItem value="cash">Cash</MenuItem>
              <MenuItem value="card">Card</MenuItem>
              <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
            </Select>
          </FormControl>

          <div className="sales-date-group">
            <Calendar size={16} className="sales-date-icon" />
            <TextField
              type="date"
              size="small"
              label="From"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              className="sales-date-input"
            />
            <TextField
              type="date"
              size="small"
              label="To"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              className="sales-date-input"
            />
          </div>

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
        rows={sales}
        loading={loading}
        emptyMessage="No sales found"
        emptyDescription={
          hasActiveFilters
            ? 'Try adjusting your invoice search, date range, or status filters.'
            : 'Create your first sale in the POS terminal.'
        }
        onRowClick={(row) => navigate(`/sales/${row._id}`)}
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />
    </div>
  );
};

export default SalesHistoryPage;

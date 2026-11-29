import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { ArrowLeft, Calendar, X } from 'lucide-react';
import { toast } from 'react-toastify';
import inventoryService from '../../services/inventoryService';
import productService from '../../services/productService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import './StockMovementsPage.css';

const MOVEMENT_TYPE_OPTIONS = [
  { value: 'stock_in', label: 'Stock In' },
  { value: 'sale_deduction', label: 'Sale Deduction' },
  { value: 'sale_cancellation', label: 'Sale Cancellation' },
  { value: 'customer_return', label: 'Customer Return' },
  { value: 'manual_adjustment', label: 'Manual Adjustment' },
];

const MOVEMENT_BADGE_MAP = {
  stock_in: 'success',
  sale_deduction: 'warning',
  sale_cancellation: 'info',
  customer_return: 'info',
  manual_adjustment: 'default',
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

const StockMovementsPage = () => {
  const navigate = useNavigate();

  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [productFilter, setProductFilter] = useState('');
  const [movementTypeFilter, setMovementTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await productService.getProducts({ limit: 200 });
        setProducts(res.data?.data?.products || []);
      } catch {
        // Ignore product dropdown load failure
      }
    };
    loadProducts();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [productFilter, movementTypeFilter, startDate, endDate]);

  const fetchMovements = useCallback(async () => {
    if (startDate && endDate && startDate > endDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }

    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (productFilter) params.product = productFilter;
      if (movementTypeFilter) params.movementType = movementTypeFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        params.endDate = end.toISOString();
      }

      const res = await inventoryService.getMovements(params);
      const data = res.data?.data || {};
      setMovements(data.movements || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load stock movements.');
    } finally {
      setLoading(false);
    }
  }, [page, productFilter, movementTypeFilter, startDate, endDate]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  const handleResetFilters = () => {
    setProductFilter('');
    setMovementTypeFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    productFilter || movementTypeFilter || startDate || endDate
  );

  const columns = [
    {
      id: 'product',
      label: 'Product',
      minWidth: 190,
      render: (row) => (
        <div className="movements-product-cell">
          <span className="movements-product-name">
            {row.product?.name || 'Deleted Product'}
          </span>
          {row.product?.sku && (
            <span className="movements-product-sku">{row.product.sku}</span>
          )}
        </div>
      ),
    },
    {
      id: 'movementType',
      label: 'Movement Type',
      render: (row) => (
        <StatusBadge
          status={row.movementType}
          type={MOVEMENT_BADGE_MAP[row.movementType] || 'default'}
        />
      ),
    },
    {
      id: 'quantity',
      label: 'Quantity',
      align: 'center',
      render: (row) => {
        const qty = Number(row.quantity ?? 0);
        const isPositive = qty > 0;
        return (
          <span
            className={`movements-qty-badge ${
              isPositive ? 'is-positive' : 'is-negative'
            }`}
          >
            {isPositive ? `+${qty}` : qty}
          </span>
        );
      },
    },
    {
      id: 'previousQuantity',
      label: 'Previous Qty',
      align: 'center',
      render: (row) => row.previousQuantity ?? '-',
    },
    {
      id: 'newQuantity',
      label: 'New Qty',
      align: 'center',
      render: (row) => (
        <span className="movements-new-qty">{row.newQuantity ?? '-'}</span>
      ),
    },
    {
      id: 'reason',
      label: 'Reason',
      minWidth: 180,
      render: (row) => (
        <span className="movements-reason">{row.reason || '-'}</span>
      ),
    },
    {
      id: 'createdBy',
      label: 'User',
      render: (row) => row.createdBy?.name || '-',
    },
    {
      id: 'createdAt',
      label: 'Date',
      minWidth: 165,
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="stock-movements-page page-container">
      <PageHeader
        title="Stock Movement History"
        subtitle="Audit trail of every stock addition, sale deduction, cancellation, return, and manual adjustment."
        actions={
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowLeft size={17} />}
            onClick={() => navigate('/inventory')}
          >
            Back to Inventory
          </Button>
        }
      />

      <div className="movements-toolbar card">
        <div className="movements-filters-grid">
          <FormControl size="small" className="movements-filter-field">
            <InputLabel id="movements-product-label">Product</InputLabel>
            <Select
              labelId="movements-product-label"
              label="Product"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
            >
              <MenuItem value="">All Products</MenuItem>
              {products.map((p) => (
                <MenuItem key={p._id} value={p._id}>
                  {p.name} ({p.sku})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" className="movements-filter-field">
            <InputLabel id="movements-type-label">Movement Type</InputLabel>
            <Select
              labelId="movements-type-label"
              label="Movement Type"
              value={movementTypeFilter}
              onChange={(e) => setMovementTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              {MOVEMENT_TYPE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <div className="movements-date-range">
            <Calendar size={16} className="movements-date-icon" />
            <TextField
              type="date"
              size="small"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              className="movements-date-input"
            />
            <TextField
              type="date"
              size="small"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              className="movements-date-input"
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
        rows={movements}
        loading={loading}
        emptyMessage="No stock movements found"
        emptyDescription={
          hasActiveFilters
            ? 'Try adjusting your product, type, or date filters.'
            : 'Stock movements will appear here as inventory changes occur.'
        }
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />
    </div>
  );
};

export default StockMovementsPage;

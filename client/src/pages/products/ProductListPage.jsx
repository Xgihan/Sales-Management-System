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
  Edit,
  Package,
  Plus,
  Power,
  PowerOff,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import './ProductListPage.css';

const ProductListPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [confirmState, setConfirmState] = useState({
    open: false,
    product: null,
    loading: false,
  });

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await categoryService.getCategories({ limit: 100 });
        setCategories(res.data?.data?.categories || []);
      } catch {
        // Ignore category filter load error silently
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter !== '') params.isActive = statusFilter;

      const res = await productService.getProducts(params);
      const data = res.data?.data || {};
      setProducts(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleOpenToggleConfirm = (product) => {
    setConfirmState({
      open: true,
      product,
      loading: false,
    });
  };

  const handleCloseConfirm = () => {
    if (confirmState.loading) return;
    setConfirmState({ open: false, product: null, loading: false });
  };

  const handleConfirmToggleStatus = async () => {
    const target = confirmState.product;
    if (!target) return;

    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await productService.toggleStatus(target._id);
      const updated = res.data?.data;
      toast.success(
        res.data?.message ||
          `Product "${target.name}" ${target.isActive ? 'deactivated' : 'activated'} successfully.`
      );
      setProducts((prev) =>
        prev.map((item) =>
          item._id === target._id
            ? { ...item, isActive: updated?.isActive ?? !item.isActive }
            : item
        )
      );
      setConfirmState({ open: false, product: null, loading: false });
    } catch (error) {
      toast.error(error?.message || 'Failed to update product status.');
      setConfirmState((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(searchInput || categoryFilter || statusFilter !== '');

  const columns = [
    {
      id: 'name',
      label: 'Product',
      minWidth: 220,
      render: (row) => (
        <div className="product-cell-main">
          {row.image ? (
            <img
              src={row.image}
              alt={row.name}
              className="product-thumb"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="product-thumb-placeholder">
              <Package size={18} />
            </div>
          )}
          <div className="product-cell-text">
            <span className="product-cell-name">{row.name}</span>
            {row.description && (
              <span className="product-cell-desc">{row.description}</span>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'sku',
      label: 'SKU',
      render: (row) => <span className="product-sku">{row.sku}</span>,
    },
    {
      id: 'category',
      label: 'Category',
      render: (row) => row.category?.name || '-',
    },
    {
      id: 'sellingPrice',
      label: 'Selling Price',
      align: 'right',
      render: (row) => (
        <span className="product-price">{formatCurrency(row.sellingPrice)}</span>
      ),
    },
    {
      id: 'stockQuantity',
      label: 'Stock',
      align: 'center',
      render: (row) => {
        const qty = Number(row.stockQuantity ?? 0);
        const reorder = Number(row.reorderLevel ?? 0);
        const stockClass =
          qty === 0 ? 'is-out' : qty <= reorder ? 'is-low' : 'is-ok';
        return (
          <span className={`product-stock-pill ${stockClass}`}>
            {qty}
          </span>
        );
      },
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'active' : 'inactive'} />
      ),
    },
    ...(canManage
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            render: (row) => (
              <div
                className="product-actions"
                onClick={(e) => e.stopPropagation()}
              >
                <Tooltip title="Edit product">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => navigate(`/products/${row._id}/edit`)}
                    aria-label={`Edit ${row.name}`}
                  >
                    <Edit size={17} />
                  </IconButton>
                </Tooltip>
                <Tooltip title={row.isActive ? 'Deactivate product' : 'Activate product'}>
                  <IconButton
                    size="small"
                    color={row.isActive ? 'error' : 'success'}
                    onClick={() => handleOpenToggleConfirm(row)}
                    aria-label={
                      row.isActive ? `Deactivate ${row.name}` : `Activate ${row.name}`
                    }
                  >
                    {row.isActive ? <PowerOff size={17} /> : <Power size={17} />}
                  </IconButton>
                </Tooltip>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="product-list-page page-container">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog, pricing, and stock thresholds."
        actions={
          canManage && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<Plus size={18} />}
              onClick={() => navigate('/products/new')}
            >
              Add Product
            </Button>
          )
        }
      />

      <div className="product-toolbar card">
        <div className="product-search-box">
          <TextField
            fullWidth
            size="small"
            placeholder="Search by product name or SKU..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} className="product-search-icon" />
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

        <div className="product-filter-group">
          <FormControl size="small" className="product-filter-select">
            <InputLabel id="product-category-filter-label">Category</InputLabel>
            <Select
              labelId="product-category-filter-label"
              label="Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <MenuItem value="">All Categories</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat._id} value={cat._id}>
                  {cat.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" className="product-filter-select">
            <InputLabel id="product-status-filter-label">Status</InputLabel>
            <Select
              labelId="product-status-filter-label"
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
              onClick={handleResetFilters}
              startIcon={<X size={15} />}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={products}
        loading={loading}
        emptyMessage="No products found"
        emptyDescription={
          hasActiveFilters
            ? 'Try adjusting your search or filter criteria.'
            : 'Add your first product to start building your catalog.'
        }
        onRowClick={
          canManage ? (row) => navigate(`/products/${row._id}/edit`) : undefined
        }
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.product?.isActive
            ? 'Deactivate Product'
            : 'Activate Product'
        }
        message={
          confirmState.product?.isActive
            ? `Are you sure you want to deactivate "${confirmState.product?.name}"? Inactive products cannot be sold.`
            : `Are you sure you want to activate "${confirmState.product?.name}"?`
        }
        confirmText={confirmState.product?.isActive ? 'Deactivate' : 'Activate'}
        severity={confirmState.product?.isActive ? 'error' : 'warning'}
        loading={confirmState.loading}
        onConfirm={handleConfirmToggleStatus}
        onCancel={handleCloseConfirm}
      />
    </div>
  );
};

export default ProductListPage;

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  ArrowUpDown,
  History,
  Package,
  PackagePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import inventoryService from '../../services/inventoryService';
import categoryService from '../../services/categoryService';
import productService from '../../services/productService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import './InventoryPage.css';

const stockInSchema = z.object({
  productId: z.string().min(1, 'Please select a product'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a valid number' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1'),
  reason: z.string().trim().max(250, 'Reason is too long').optional().or(z.literal('')),
});

const adjustStockSchema = z.object({
  productId: z.string().min(1, 'Please select a product'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Adjustment quantity must be a valid number' })
    .int('Quantity must be a whole number')
    .refine((val) => val !== 0, 'Adjustment quantity cannot be 0'),
  reason: z
    .string()
    .trim()
    .min(1, 'Reason is required for stock adjustments')
    .max(250, 'Reason is too long'),
});

const getStockStatusInfo = (stockQty, reorderLevel) => {
  const qty = Number(stockQty ?? 0);
  const reorder = Number(reorderLevel ?? 0);

  if (qty <= 0) {
    return { key: 'out_of_stock', label: 'Out of Stock', className: 'is-out' };
  }
  if (qty <= reorder) {
    return { key: 'low_stock', label: 'Low Stock', className: 'is-low' };
  }
  return { key: 'in_stock', label: 'In Stock', className: 'is-ok' };
};

const InventoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [inventory, setInventory] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [stockInOpen, setStockInOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const stockInForm = useForm({
    resolver: zodResolver(stockInSchema),
    defaultValues: {
      productId: '',
      quantity: 1,
      reason: '',
    },
  });

  const adjustForm = useForm({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: {
      productId: '',
      quantity: '',
      reason: '',
    },
  });

  const loadMetadata = useCallback(async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        categoryService.getCategories({ limit: 100 }),
        productService.getProducts({ limit: 200, isActive: 'true' }),
      ]);
      setCategories(catRes.data?.data?.categories || []);
      setAllProducts(prodRes.data?.data?.products || []);
    } catch {
      // Ignore metadata error silently; table still loads
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, stockStatusFilter]);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (stockStatusFilter === 'low') params.lowStock = 'true';
      if (stockStatusFilter === 'out') params.outOfStock = 'true';

      const res = await inventoryService.getInventory(params);
      const data = res.data?.data || {};
      setInventory(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, stockStatusFilter]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const openStockInDialog = (product = null) => {
    stockInForm.reset({
      productId: product?._id || '',
      quantity: 1,
      reason: '',
    });
    setStockInOpen(true);
  };

  const closeStockInDialog = () => {
    if (stockInForm.formState.isSubmitting) return;
    setStockInOpen(false);
  };

  const openAdjustDialog = (product = null) => {
    adjustForm.reset({
      productId: product?._id || '',
      quantity: '',
      reason: '',
    });
    setAdjustOpen(true);
  };

  const closeAdjustDialog = () => {
    if (adjustForm.formState.isSubmitting) return;
    setAdjustOpen(false);
  };

  const handleStockInSubmit = async (data) => {
    try {
      await inventoryService.stockIn({
        productId: data.productId,
        quantity: Number(data.quantity),
        reason: data.reason?.trim() || undefined,
      });
      toast.success('Stock added successfully.');
      setStockInOpen(false);
      fetchInventory();
      loadMetadata();
    } catch (error) {
      toast.error(error?.message || 'Failed to add stock.');
    }
  };

  const handleAdjustSubmit = async (data) => {
    const selectedProduct = allProducts.find((p) => p._id === data.productId);
    const qty = Number(data.quantity);
    if (selectedProduct && Number(selectedProduct.stockQuantity) + qty < 0) {
      adjustForm.setError('quantity', {
        type: 'manual',
        message: `Cannot reduce stock below 0 (current: ${selectedProduct.stockQuantity}).`,
      });
      return;
    }

    try {
      await inventoryService.adjustStock({
        productId: data.productId,
        quantity: qty,
        reason: data.reason.trim(),
      });
      toast.success('Stock adjusted successfully.');
      setAdjustOpen(false);
      fetchInventory();
      loadMetadata();
    } catch (error) {
      toast.error(error?.message || 'Failed to adjust stock.');
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryFilter('');
    setStockStatusFilter('all');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchInput || categoryFilter || stockStatusFilter !== 'all'
  );

  const selectedAdjustProductId = adjustForm.watch('productId');
  const selectedAdjustQty = adjustForm.watch('quantity');
  const selectedAdjustProduct = allProducts.find(
    (p) => p._id === selectedAdjustProductId
  );

  const columns = [
    {
      id: 'name',
      label: 'Product',
      minWidth: 220,
      render: (row) => (
        <div className="inventory-product-cell">
          <div className="inventory-product-icon">
            <Package size={17} />
          </div>
          <span className="inventory-product-name">{row.name}</span>
        </div>
      ),
    },
    {
      id: 'sku',
      label: 'SKU',
      render: (row) => <span className="inventory-sku">{row.sku}</span>,
    },
    {
      id: 'category',
      label: 'Category',
      render: (row) => row.category?.name || '-',
    },
    {
      id: 'stockQuantity',
      label: 'Current Stock',
      align: 'center',
      render: (row) => {
        const statusInfo = getStockStatusInfo(row.stockQuantity, row.reorderLevel);
        return (
          <span className={`inventory-stock-pill ${statusInfo.className}`}>
            {Number(row.stockQuantity ?? 0)}
          </span>
        );
      },
    },
    {
      id: 'reorderLevel',
      label: 'Reorder Level',
      align: 'center',
      render: (row) => (
        <span className="inventory-reorder-val">{Number(row.reorderLevel ?? 0)}</span>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center',
      render: (row) => {
        const statusInfo = getStockStatusInfo(row.stockQuantity, row.reorderLevel);
        return <StatusBadge status={statusInfo.key} label={statusInfo.label} />;
      },
    },
    ...(canManage
      ? [
          {
            id: 'actions',
            label: 'Actions',
            align: 'right',
            render: (row) => (
              <div className="inventory-row-actions">
                <Tooltip title="Stock In">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => openStockInDialog(row)}
                    aria-label={`Stock in ${row.name}`}
                  >
                    <PackagePlus size={17} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Adjust Stock">
                  <IconButton
                    size="small"
                    color="secondary"
                    onClick={() => openAdjustDialog(row)}
                    aria-label={`Adjust stock for ${row.name}`}
                  >
                    <SlidersHorizontal size={17} />
                  </IconButton>
                </Tooltip>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="inventory-page page-container">
      <PageHeader
        title="Inventory Management"
        subtitle="Monitor real-time stock levels, replenish inventory, and record adjustments."
        actions={
          <div className="inventory-header-actions">
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<History size={17} />}
              onClick={() => navigate('/inventory/movements')}
            >
              Stock Movements
            </Button>
            {canManage && (
              <>
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<ArrowUpDown size={17} />}
                  onClick={() => openAdjustDialog()}
                >
                  Adjust Stock
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<PackagePlus size={17} />}
                  onClick={() => openStockInDialog()}
                >
                  Stock In
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="inventory-toolbar card">
        <div className="inventory-search-box">
          <TextField
            fullWidth
            size="small"
            placeholder="Search by product name or SKU..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} className="inventory-search-icon" />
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

        <div className="inventory-filter-group">
          <FormControl size="small" className="inventory-filter-select">
            <InputLabel id="inventory-category-label">Category</InputLabel>
            <Select
              labelId="inventory-category-label"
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

          <FormControl size="small" className="inventory-filter-select">
            <InputLabel id="inventory-status-label">Stock Status</InputLabel>
            <Select
              labelId="inventory-status-label"
              label="Stock Status"
              value={stockStatusFilter}
              onChange={(e) => setStockStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All Stock</MenuItem>
              <MenuItem value="low">Low Stock</MenuItem>
              <MenuItem value="out">Out of Stock</MenuItem>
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
        rows={inventory}
        loading={loading}
        emptyMessage="No inventory items found"
        emptyDescription={
          hasActiveFilters
            ? 'Try adjusting your search or filter criteria.'
            : 'No active products are currently in inventory.'
        }
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />

      {/* Stock In Dialog */}
      <Dialog
        open={stockInOpen}
        onClose={closeStockInDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Stock In (Replenish Inventory)</DialogTitle>
        <form onSubmit={stockInForm.handleSubmit(handleStockInSubmit)} noValidate>
          <DialogContent className="inventory-dialog-content">
            <Controller
              name="productId"
              control={stockInForm.control}
              render={({ field }) => (
                <FormControl
                  fullWidth
                  required
                  error={Boolean(stockInForm.formState.errors.productId)}
                >
                  <InputLabel id="stock-in-product-label">Product</InputLabel>
                  <Select
                    {...field}
                    labelId="stock-in-product-label"
                    label="Product"
                    disabled={stockInForm.formState.isSubmitting}
                  >
                    <MenuItem value="">
                      <em>Select a product</em>
                    </MenuItem>
                    {allProducts.map((p) => (
                      <MenuItem key={p._id} value={p._id}>
                        {p.name} ({p.sku}) — Stock: {p.stockQuantity}
                      </MenuItem>
                    ))}
                  </Select>
                  {stockInForm.formState.errors.productId && (
                    <FormHelperText>
                      {stockInForm.formState.errors.productId.message}
                    </FormHelperText>
                  )}
                </FormControl>
              )}
            />

            <TextField
              fullWidth
              required
              type="number"
              label="Quantity to Add"
              inputProps={{ min: 1, step: 1 }}
              disabled={stockInForm.formState.isSubmitting}
              error={Boolean(stockInForm.formState.errors.quantity)}
              helperText={stockInForm.formState.errors.quantity?.message}
              {...stockInForm.register('quantity')}
            />

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Reason / Reference"
              placeholder="e.g., Supplier shipment #PO-1024"
              disabled={stockInForm.formState.isSubmitting}
              error={Boolean(stockInForm.formState.errors.reason)}
              helperText={stockInForm.formState.errors.reason?.message}
              {...stockInForm.register('reason')}
            />
          </DialogContent>
          <DialogActions className="inventory-dialog-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              onClick={closeStockInDialog}
              disabled={stockInForm.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={stockInForm.formState.isSubmitting}
              startIcon={
                stockInForm.formState.isSubmitting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <PackagePlus size={16} />
                )
              }
            >
              {stockInForm.formState.isSubmitting ? 'Adding...' : 'Add Stock'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Adjust Stock Dialog */}
      <Dialog
        open={adjustOpen}
        onClose={closeAdjustDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Adjust Stock</DialogTitle>
        <form onSubmit={adjustForm.handleSubmit(handleAdjustSubmit)} noValidate>
          <DialogContent className="inventory-dialog-content">
            <Controller
              name="productId"
              control={adjustForm.control}
              render={({ field }) => (
                <FormControl
                  fullWidth
                  required
                  error={Boolean(adjustForm.formState.errors.productId)}
                >
                  <InputLabel id="adjust-product-label">Product</InputLabel>
                  <Select
                    {...field}
                    labelId="adjust-product-label"
                    label="Product"
                    disabled={adjustForm.formState.isSubmitting}
                  >
                    <MenuItem value="">
                      <em>Select a product</em>
                    </MenuItem>
                    {allProducts.map((p) => (
                      <MenuItem key={p._id} value={p._id}>
                        {p.name} ({p.sku}) — Stock: {p.stockQuantity}
                      </MenuItem>
                    ))}
                  </Select>
                  {adjustForm.formState.errors.productId && (
                    <FormHelperText>
                      {adjustForm.formState.errors.productId.message}
                    </FormHelperText>
                  )}
                </FormControl>
              )}
            />

            <TextField
              fullWidth
              required
              type="number"
              label="Adjustment Quantity (+/-)"
              placeholder="e.g., 5 or -3"
              inputProps={{ step: 1 }}
              disabled={adjustForm.formState.isSubmitting}
              error={Boolean(adjustForm.formState.errors.quantity)}
              helperText={
                adjustForm.formState.errors.quantity?.message ||
                'Use positive numbers to add or negative numbers to deduct'
              }
              {...adjustForm.register('quantity')}
            />

            {selectedAdjustProduct && (
              <div className="inventory-adjust-preview">
                <span>
                  Current: <strong>{selectedAdjustProduct.stockQuantity}</strong>
                </span>
                {selectedAdjustQty !== '' && !Number.isNaN(Number(selectedAdjustQty)) && (
                  <span>
                    New:{' '}
                    <strong
                      className={
                        Number(selectedAdjustProduct.stockQuantity) + Number(selectedAdjustQty) < 0
                          ? 'text-error'
                          : 'text-success'
                      }
                    >
                      {Number(selectedAdjustProduct.stockQuantity) + Number(selectedAdjustQty)}
                    </strong>
                  </span>
                )}
              </div>
            )}

            <TextField
              fullWidth
              required
              multiline
              rows={2}
              label="Reason"
              placeholder="e.g., Physical count reconciliation / damaged items"
              disabled={adjustForm.formState.isSubmitting}
              error={Boolean(adjustForm.formState.errors.reason)}
              helperText={adjustForm.formState.errors.reason?.message}
              {...adjustForm.register('reason')}
            />
          </DialogContent>
          <DialogActions className="inventory-dialog-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              onClick={closeAdjustDialog}
              disabled={adjustForm.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={adjustForm.formState.isSubmitting}
              startIcon={
                adjustForm.formState.isSubmitting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <ArrowUpDown size={16} />
                )
              }
            >
              {adjustForm.formState.isSubmitting ? 'Saving...' : 'Save Adjustment'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
};

export default InventoryPage;

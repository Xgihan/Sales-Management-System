import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Autocomplete,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import {
  CheckCircle2,
  Minus,
  Package,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import customerService from '../../services/customerService';
import settingsService from '../../services/settingsService';
import saleService from '../../services/saleService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import './POSPage.css';

const GUEST_CUSTOMER = { _id: null, name: 'Guest (Walk-in Customer)' };

const POSPage = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({
    taxEnabled: false,
    taxRate: 0,
    maxDiscountPercent: 50,
  });
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(GUEST_CUSTOMER);
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [completedSale, setCompletedSale] = useState(null);

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, custRes, settingsRes] = await Promise.all([
        productService.getProducts({ isActive: 'true', limit: 200 }),
        categoryService.getCategories({ limit: 100 }),
        customerService.getCustomers({ limit: 200 }),
        settingsService.getSettings(),
      ]);

      setProducts(prodRes.data?.data?.products || []);
      setCategories(catRes.data?.data?.categories || []);
      setCustomers(custRes.data?.data?.customers || []);
      if (settingsRes.data?.data) {
        setSettings(settingsRes.data.data);
      }
    } catch (error) {
      toast.error(error?.message || 'Failed to load POS data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const refreshProducts = async () => {
    try {
      const prodRes = await productService.getProducts({ isActive: 'true', limit: 200 });
      setProducts(prodRes.data?.data?.products || []);
    } catch {
      // Ignore silent stock refresh error
    }
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory) {
        const catId = product.category?._id || product.category;
        if (catId !== selectedCategory) return false;
      }
      if (!query) return true;
      return (
        product.name?.toLowerCase().includes(query) ||
        product.sku?.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const customerOptions = useMemo(
    () => [GUEST_CUSTOMER, ...customers],
    [customers]
  );

  const handleAddToCart = (product) => {
    const availableStock = Number(product.stockQuantity ?? 0);
    if (availableStock <= 0) {
      toast.warning(`"${product.name}" is out of stock.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product._id === product._id);
      if (existing) {
        if (existing.quantity + 1 > availableStock) {
          toast.warning(
            `Cannot add more "${product.name}". Only ${availableStock} in stock.`
          );
          return prev;
        }
        return prev.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product._id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          const maxStock = Number(item.product.stockQuantity ?? 0);
          if (nextQty > maxStock) {
            toast.warning(
              `Only ${maxStock} units available for "${item.product.name}".`
            );
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product._id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
    setSelectedCustomer(GUEST_CUSTOMER);
    setDiscountInput('');
    setPaymentMethod('cash');
    setNotes('');
  };

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.product.sellingPrice) * item.quantity,
        0
      ),
    [cart]
  );

  const discountAmount = useMemo(() => {
    const parsed = parseFloat(discountInput);
    if (Number.isNaN(parsed) || parsed < 0) return 0;
    return parsed;
  }, [discountInput]);

  const maxDiscountPercent = Number(settings?.maxDiscountPercent ?? 100);
  const maxAllowedDiscount = (subtotal * maxDiscountPercent) / 100;
  const discountExceedsMax =
    subtotal > 0 &&
    (discountAmount > subtotal || discountAmount > maxAllowedDiscount + 0.001);

  const effectiveDiscount = Math.min(discountAmount, subtotal);
  const afterDiscount = Math.max(0, subtotal - effectiveDiscount);
  const taxRate = settings?.taxEnabled ? Number(settings.taxRate || 0) : 0;
  const taxAmount = parseFloat(((afterDiscount * taxRate) / 100).toFixed(2));
  const totalAmount = parseFloat((afterDiscount + taxAmount).toFixed(2));

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.warning('Please add at least one product to the cart.');
      return;
    }

    if (discountAmount < 0) {
      toast.error('Discount cannot be negative.');
      return;
    }

    if (discountAmount > subtotal) {
      toast.error('Discount cannot exceed the subtotal.');
      return;
    }

    if (discountExceedsMax) {
      toast.error(`Discount cannot exceed ${maxDiscountPercent}% of subtotal.`);
      return;
    }

    for (const item of cart) {
      if (item.quantity > Number(item.product.stockQuantity ?? 0)) {
        toast.error(
          `Insufficient stock for "${item.product.name}". Available: ${item.product.stockQuantity}.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: selectedCustomer?._id || null,
        items: cart.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
        })),
        discount: effectiveDiscount,
        paymentMethod,
        notes: notes.trim() || undefined,
      };

      const res = await saleService.createSale(payload);
      const created = res.data?.data;
      toast.success(
        `Sale completed! Invoice: ${created?.invoiceNumber || 'Created'}`
      );
      setCompletedSale(created);
      handleClearCart();
      refreshProducts();
    } catch (error) {
      toast.error(error?.message || 'Failed to complete sale.');
      refreshProducts();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Loading Point of Sale..." />
      </div>
    );
  }

  return (
    <div className="pos-page page-container">
      <div className="pos-page-heading">
        <div className="pos-page-heading-icon" aria-hidden="true">
          <ShoppingCart size={38} strokeWidth={1.8} />
        </div>
        <PageHeader
          title="Point of Sale"
          subtitle="Select products to build a cart and process customer checkout."
          actions={
            <Button
              variant="outlined"
              color="secondary"
              onClick={() => navigate('/sales')}
            >
              Sales History
            </Button>
          }
        />
      </div>

      <div className="pos-layout">
        {/* LEFT PANEL: PRODUCTS */}
        <section className="pos-products-panel card" aria-label="Product catalog">
          <div className="pos-products-toolbar">
            <TextField
              fullWidth
              size="small"
              placeholder="Search products by name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} className="pos-search-icon" />
                  </InputAdornment>
                ),
                endAdornment: searchQuery ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={16} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            <FormControl size="small" className="pos-category-filter">
              <InputLabel id="pos-category-label">Category</InputLabel>
              <Select
                labelId="pos-category-label"
                label="Category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="pos-products-empty">
              <EmptyState
                icon={Package}
                title="No matching products"
                description="Try another name, SKU, or category filter."
              />
            </div>
          ) : (
            <div className="pos-products-grid">
              {filteredProducts.map((product) => {
                const stock = Number(product.stockQuantity ?? 0);
                const reorder = Number(product.reorderLevel ?? 0);
                const isOut = stock <= 0;
                const isLow = !isOut && stock <= reorder;
                const inCartQty =
                  cart.find((c) => c.product._id === product._id)?.quantity || 0;

                return (
                  <button
                    key={product._id}
                    type="button"
                    className={`pos-product-card ${isOut ? 'is-disabled' : ''} ${
                      inCartQty > 0 ? 'is-in-cart' : ''
                    }`}
                    onClick={() => handleAddToCart(product)}
                    disabled={isOut}
                  >
                    <div className="pos-product-card-top">
                      <span className="pos-product-sku">{product.sku}</span>
                      <span
                        className={`pos-product-stock ${
                          isOut ? 'is-out' : isLow ? 'is-low' : 'is-ok'
                        }`}
                      >
                        {isOut ? 'Out' : `${stock} left`}
                      </span>
                    </div>

                    <div className="pos-product-body">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="pos-product-thumb"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="pos-product-thumb-placeholder">
                          <Package size={20} />
                        </div>
                      )}
                      <div className="pos-product-info">
                        <span className="pos-product-name" title={product.name}>
                          {product.name}
                        </span>
                        <span className="pos-product-category">
                          {product.category?.name || 'Uncategorized'}
                        </span>
                      </div>
                    </div>

                    <div className="pos-product-card-bottom">
                      <span className="pos-product-price">
                        {formatCurrency(product.sellingPrice)}
                      </span>
                      {inCartQty > 0 && (
                        <span className="pos-in-cart-badge">
                          {inCartQty} in cart
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT PANEL: CART */}
        <aside className="pos-cart-panel card" aria-label="Checkout cart">
          <div className="pos-cart-header">
            <div className="pos-cart-title-group">
              <ShoppingCart size={20} className="pos-cart-icon" />
              <h3 className="pos-cart-title">
                Current Sale ({cart.reduce((acc, i) => acc + i.quantity, 0)} items)
              </h3>
            </div>
            {cart.length > 0 && (
              <Button
                size="small"
                color="error"
                variant="text"
                onClick={handleClearCart}
                disabled={submitting}
              >
                Clear
              </Button>
            )}
          </div>

          <div className="pos-customer-select">
            <Autocomplete
              size="small"
              options={customerOptions}
              value={selectedCustomer}
              onChange={(_, newValue) =>
                setSelectedCustomer(newValue || GUEST_CUSTOMER)
              }
              getOptionLabel={(option) =>
                option?._id
                  ? `${option.name}${option.phone ? ` (${option.phone})` : ''}`
                  : option?.name || 'Guest'
              }
              isOptionEqualToValue={(option, value) =>
                option?._id === value?._id
              }
              disableClearable
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Customer"
                  placeholder="Search customer or select Guest"
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: (
                      <>
                        <InputAdornment position="start">
                          <User size={16} className="pos-search-icon" />
                        </InputAdornment>
                        {params.InputProps.startAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
          </div>

          <div className="pos-cart-items">
            {cart.length === 0 ? (
              <div className="pos-cart-empty">
                <ShoppingBag size={36} strokeWidth={1.5} />
                <p>Cart is empty</p>
                <span>Click products on the left to add them to this sale.</span>
              </div>
            ) : (
              <table className="pos-cart-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="text-center">Qty</th>
                    <th className="text-right">Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {cart.map(({ product, quantity }) => {
                    const lineTotal = Number(product.sellingPrice) * quantity;
                    return (
                      <tr key={product._id}>
                        <td>
                          <div className="pos-cart-item-info">
                            <span className="pos-cart-item-name">
                              {product.name}
                            </span>
                            <span className="pos-cart-item-price">
                              {formatCurrency(product.sellingPrice)} each
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="pos-qty-control">
                            <IconButton
                              size="small"
                              onClick={() => handleUpdateQty(product._id, -1)}
                              disabled={submitting}
                              aria-label={`Decrease ${product.name}`}
                            >
                              <Minus size={14} />
                            </IconButton>
                            <span className="pos-qty-value">{quantity}</span>
                            <IconButton
                              size="small"
                              onClick={() => handleUpdateQty(product._id, 1)}
                              disabled={submitting}
                              aria-label={`Increase ${product.name}`}
                            >
                              <Plus size={14} />
                            </IconButton>
                          </div>
                        </td>
                        <td className="text-right pos-cart-line-total">
                          {formatCurrency(lineTotal)}
                        </td>
                        <td className="text-right">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleRemoveFromCart(product._id)}
                            disabled={submitting}
                            aria-label={`Remove ${product.name}`}
                          >
                            <Trash2 size={15} />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <Divider />

          <div className="pos-checkout-controls">
            <div className="pos-checkout-row">
              <TextField
                size="small"
                type="number"
                label="Discount (Rs.)"
                placeholder="0.00"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                inputProps={{ min: 0, step: '0.01' }}
                disabled={submitting || cart.length === 0}
                error={discountExceedsMax}
                helperText={
                  discountExceedsMax
                    ? `Max allowed: ${formatCurrency(maxAllowedDiscount)} (${maxDiscountPercent}%)`
                    : ''
                }
              />

              <FormControl size="small" fullWidth>
                <InputLabel id="pos-payment-method-label">Payment Method</InputLabel>
                <Select
                  labelId="pos-payment-method-label"
                  label="Payment Method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={submitting}
                >
                  <MenuItem value="cash">Cash</MenuItem>
                  <MenuItem value="card">Card</MenuItem>
                  <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                </Select>
              </FormControl>
            </div>

            <TextField
              size="small"
              fullWidth
              label="Sale Notes (Optional)"
              placeholder="Any notes for this receipt..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="pos-summary">
            <div className="pos-summary-line">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="pos-summary-line">
              <span>Discount</span>
              <span className={effectiveDiscount > 0 ? 'text-error' : ''}>
                -{formatCurrency(effectiveDiscount)}
              </span>
            </div>
            <div className="pos-summary-line">
              <span>Tax ({taxRate}%)</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <Divider />
            <div className="pos-summary-total">
              <span>Total</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            disabled={cart.length === 0 || submitting || discountExceedsMax}
            onClick={handleCompleteSale}
            startIcon={
              submitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <CheckCircle2 size={19} />
              )
            }
          >
            {submitting
              ? 'Processing Sale...'
              : `Complete Sale • ${formatCurrency(totalAmount)}`}
          </Button>
        </aside>
      </div>

      {/* Sale Completed Dialog */}
      <Dialog
        open={Boolean(completedSale)}
        onClose={() => setCompletedSale(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle className="pos-success-title">
          <CheckCircle2 size={28} className="text-success" />
          <span>Sale Completed!</span>
        </DialogTitle>
        <DialogContent className="pos-success-content">
          <p className="pos-success-invoice">
            Invoice Number: <strong>{completedSale?.invoiceNumber}</strong>
          </p>
          <p className="pos-success-total">
            Total Paid:{' '}
            <strong>{formatCurrency(completedSale?.totalAmount)}</strong>
          </p>
          <p className="pos-success-customer">
            Customer:{' '}
            {completedSale?.customer?.name || 'Guest (Walk-in Customer)'}
          </p>
        </DialogContent>
        <DialogActions className="pos-success-actions">
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<Printer size={17} />}
            onClick={() => {
              const saleId = completedSale?._id;
              setCompletedSale(null);
              if (saleId) navigate(`/sales/${saleId}/invoice`);
            }}
          >
            Print Invoice
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setCompletedSale(null)}
          >
            New Sale
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default POSPage;

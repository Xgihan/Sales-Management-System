import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import {
  ArrowLeft,
  Ban,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import saleService from '../../services/saleService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './SaleDetailPage.css';

const cancelSchema = z.object({
  reason: z.string().trim().min(1, 'Cancellation reason is required'),
});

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

const SaleDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);

  // Refund dialog state
  const [refundSelection, setRefundSelection] = useState({});
  const [refundReason, setRefundReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('cash');
  const [restockItems, setRestockItems] = useState(true);
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  const cancelForm = useForm({
    resolver: zodResolver(cancelSchema),
    defaultValues: { reason: '' },
  });

  const fetchSale = useCallback(async () => {
    setLoading(true);
    try {
      const res = await saleService.getSale(id);
      setSale(res.data?.data || null);
    } catch (error) {
      toast.error(error?.message || 'Failed to load sale details.');
      navigate('/sales', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchSale();
  }, [fetchSale]);

  const handleOpenCancel = () => {
    cancelForm.reset({ reason: '' });
    setCancelOpen(true);
  };

  const handleConfirmCancel = async (data) => {
    try {
      await saleService.cancelSale(id, { reason: data.reason.trim() });
      toast.success('Sale cancelled and stock restored.');
      setCancelOpen(false);
      fetchSale();
    } catch (error) {
      toast.error(error?.message || 'Failed to cancel sale.');
    }
  };

  const handleOpenRefund = () => {
    if (!sale) return;
    const initialSelection = {};
    sale.items.forEach((item) => {
      const prodId = item.product?._id || item.product;
      initialSelection[prodId] = {
        selected: false,
        quantity: 1,
        maxQuantity: item.quantity,
      };
    });
    setRefundSelection(initialSelection);
    setRefundReason('');
    setRefundMethod(sale.paymentMethod || 'cash');
    setRestockItems(true);
    setRefundOpen(true);
  };

  const handleRefundToggleItem = (prodId, checked) => {
    setRefundSelection((prev) => ({
      ...prev,
      [prodId]: { ...prev[prodId], selected: checked },
    }));
  };

  const handleRefundQtyChange = (prodId, val) => {
    const parsed = Math.max(1, parseInt(val, 10) || 1);
    setRefundSelection((prev) => {
      const maxQty = prev[prodId]?.maxQuantity || 1;
      return {
        ...prev,
        [prodId]: {
          ...prev[prodId],
          quantity: Math.min(parsed, maxQty),
        },
      };
    });
  };

  const handleConfirmRefund = async (e) => {
    e.preventDefault();
    const selectedItems = Object.entries(refundSelection)
      .filter(([, cfg]) => cfg.selected && cfg.quantity > 0)
      .map(([product, cfg]) => ({
        product,
        quantity: Number(cfg.quantity),
      }));

    if (selectedItems.length === 0) {
      toast.warning('Please select at least one item to refund.');
      return;
    }

    if (!refundReason.trim()) {
      toast.warning('Please enter a refund reason.');
      return;
    }

    setRefundSubmitting(true);
    try {
      await saleService.processRefund(id, {
        items: selectedItems,
        reason: refundReason.trim(),
        refundMethod,
        restockItems,
      });
      toast.success('Refund processed successfully.');
      setRefundOpen(false);
      fetchSale();
    } catch (error) {
      toast.error(error?.message || 'Failed to process refund.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Loading sale details..." />
      </div>
    );
  }

  if (!sale) return null;

  const canCancel = canManage && sale.saleStatus === 'completed';
  const canRefund =
    canManage &&
    ['completed', 'partially_refunded'].includes(sale.saleStatus);

  return (
    <div className="sale-detail-page page-container">
      <PageHeader
        title={`Sale ${sale.invoiceNumber}`}
        subtitle={`Recorded on ${formatDateTime(sale.createdAt)}`}
        actions={
          <div className="sale-detail-header-actions">
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<ArrowLeft size={17} />}
              onClick={() => navigate('/sales')}
            >
              Back to Sales
            </Button>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<Printer size={17} />}
              onClick={() => navigate(`/sales/${sale._id}/invoice`)}
            >
              Print Invoice
            </Button>
            {canRefund && (
              <Button
                variant="contained"
                color="warning"
                startIcon={<RotateCcw size={17} />}
                onClick={handleOpenRefund}
              >
                Process Refund
              </Button>
            )}
            {canCancel && (
              <Button
                variant="contained"
                color="error"
                startIcon={<Ban size={17} />}
                onClick={handleOpenCancel}
              >
                Cancel Sale
              </Button>
            )}
          </div>
        }
      />

      {/* Info Grid */}
      <div className="sale-detail-info-grid">
        <div className="sale-detail-card card">
          <h3 className="sale-detail-section-title">Transaction Information</h3>
          <div className="sale-detail-meta-list">
            <div className="sale-detail-meta-row">
              <span>Invoice Number</span>
              <strong className="sale-detail-invoice-code">
                {sale.invoiceNumber}
              </strong>
            </div>
            <div className="sale-detail-meta-row">
              <span>Sale Status</span>
              <StatusBadge status={sale.saleStatus} />
            </div>
            <div className="sale-detail-meta-row">
              <span>Payment Method</span>
              <strong>{formatPaymentMethod(sale.paymentMethod)}</strong>
            </div>
            <div className="sale-detail-meta-row">
              <span>Payment Status</span>
              <StatusBadge status={sale.paymentStatus} />
            </div>
            <div className="sale-detail-meta-row">
              <span>Processed By</span>
              <strong>{sale.createdBy?.name || '-'}</strong>
            </div>
            <div className="sale-detail-meta-row">
              <span>Date</span>
              <span>{formatDateTime(sale.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="sale-detail-card card">
          <h3 className="sale-detail-section-title">Customer &amp; Notes</h3>
          <div className="sale-detail-meta-list">
            <div className="sale-detail-meta-row">
              <span>Customer Name</span>
              <strong>{sale.customer?.name || 'Guest (Walk-in)'}</strong>
            </div>
            <div className="sale-detail-meta-row">
              <span>Email</span>
              <span>{sale.customer?.email || '-'}</span>
            </div>
            <div className="sale-detail-meta-row">
              <span>Phone</span>
              <span>{sale.customer?.phone || '-'}</span>
            </div>
            {sale.notes && (
              <div className="sale-detail-notes-box">
                <span className="sale-detail-notes-label">Notes</span>
                <p className="sale-detail-notes-text">{sale.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="sale-detail-card card">
        <h3 className="sale-detail-section-title">Line Items</h3>
        <TableContainer>
          <Table size="small" aria-label="sale items">
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell>SKU</TableCell>
                <TableCell align="center">Qty</TableCell>
                <TableCell align="right">Unit Price</TableCell>
                <TableCell align="right">Discount</TableCell>
                <TableCell align="right">Line Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sale.items?.map((item, idx) => (
                <TableRow key={item._id || idx}>
                  <TableCell className="sale-detail-item-name">
                    {item.productName}
                  </TableCell>
                  <TableCell>
                    <span className="sale-detail-sku">{item.sku}</span>
                  </TableCell>
                  <TableCell align="center">{item.quantity}</TableCell>
                  <TableCell align="right">
                    {formatCurrency(item.unitPrice)}
                  </TableCell>
                  <TableCell align="right">
                    {formatCurrency(item.discount)}
                  </TableCell>
                  <TableCell align="right" className="sale-detail-line-total">
                    {formatCurrency(item.lineTotal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Totals */}
        <div className="sale-detail-totals-wrapper">
          <div className="sale-detail-totals-box">
            <div className="sale-detail-total-row">
              <span>Subtotal</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className="sale-detail-total-row">
              <span>Discount</span>
              <span className={sale.discount > 0 ? 'text-error' : ''}>
                -{formatCurrency(sale.discount)}
              </span>
            </div>
            <div className="sale-detail-total-row">
              <span>Tax ({sale.taxRate ?? 0}%)</span>
              <span>{formatCurrency(sale.taxAmount)}</span>
            </div>
            <Divider />
            <div className="sale-detail-total-grand">
              <span>Total Amount</span>
              <span>{formatCurrency(sale.totalAmount)}</span>
            </div>
            {Number(sale.refundedAmount) > 0 && (
              <>
                <div className="sale-detail-total-row text-error">
                  <span>Refunded Amount</span>
                  <span>-{formatCurrency(sale.refundedAmount)}</span>
                </div>
                <div className="sale-detail-total-net">
                  <span>Net Total</span>
                  <span>
                    {formatCurrency(
                      Math.max(0, Number(sale.totalAmount) - Number(sale.refundedAmount))
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Sale Dialog */}
      <Dialog
        open={cancelOpen}
        onClose={() => !cancelForm.formState.isSubmitting && setCancelOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Cancel Sale {sale.invoiceNumber}</DialogTitle>
        <form onSubmit={cancelForm.handleSubmit(handleConfirmCancel)} noValidate>
          <DialogContent className="sale-detail-dialog-content">
            <p className="sale-detail-dialog-hint">
              Cancelling this sale will mark it as cancelled and restore all item
              quantities back into inventory.
            </p>
            <TextField
              fullWidth
              required
              multiline
              rows={3}
              label="Cancellation Reason"
              placeholder="Explain why this sale is being cancelled..."
              disabled={cancelForm.formState.isSubmitting}
              error={Boolean(cancelForm.formState.errors.reason)}
              helperText={cancelForm.formState.errors.reason?.message}
              {...cancelForm.register('reason')}
            />
          </DialogContent>
          <DialogActions className="sale-detail-dialog-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              disabled={cancelForm.formState.isSubmitting}
              onClick={() => setCancelOpen(false)}
            >
              Keep Sale
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="error"
              disabled={cancelForm.formState.isSubmitting}
              startIcon={
                cancelForm.formState.isSubmitting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Ban size={16} />
                )
              }
            >
              {cancelForm.formState.isSubmitting
                ? 'Cancelling...'
                : 'Confirm Cancel'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Process Refund Dialog */}
      <Dialog
        open={refundOpen}
        onClose={() => !refundSubmitting && setRefundOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Process Refund — {sale.invoiceNumber}</DialogTitle>
        <form onSubmit={handleConfirmRefund} noValidate>
          <DialogContent className="sale-detail-dialog-content">
            <p className="sale-detail-dialog-hint">
              Select the items and quantities to refund.
            </p>

            <div className="sale-refund-items-list">
              {sale.items?.map((item) => {
                const prodId = item.product?._id || item.product;
                const cfg = refundSelection[prodId] || {
                  selected: false,
                  quantity: 1,
                  maxQuantity: item.quantity,
                };
                return (
                  <div key={prodId} className="sale-refund-item-row">
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={cfg.selected}
                          onChange={(e) =>
                            handleRefundToggleItem(prodId, e.target.checked)
                          }
                          disabled={refundSubmitting}
                        />
                      }
                      label={
                        <div className="sale-refund-item-label">
                          <span className="sale-refund-item-name">
                            {item.productName}
                          </span>
                          <span className="sale-refund-item-meta">
                            Purchased: {item.quantity} •{' '}
                            {formatCurrency(item.lineTotal / item.quantity)}/unit
                          </span>
                        </div>
                      }
                    />
                    <TextField
                      type="number"
                      size="small"
                      label="Refund Qty"
                      value={cfg.quantity}
                      onChange={(e) =>
                        handleRefundQtyChange(prodId, e.target.value)
                      }
                      disabled={!cfg.selected || refundSubmitting}
                      inputProps={{ min: 1, max: item.quantity, step: 1 }}
                      className="sale-refund-qty-input"
                    />
                  </div>
                );
              })}
            </div>

            <div className="sale-refund-controls-grid">
              <FormControl size="small" fullWidth>
                <InputLabel id="refund-method-label">Refund Method</InputLabel>
                <Select
                  labelId="refund-method-label"
                  label="Refund Method"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                  disabled={refundSubmitting}
                >
                  <MenuItem value="cash">Cash</MenuItem>
                  <MenuItem value="card">Card</MenuItem>
                  <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={restockItems}
                    onChange={(e) => setRestockItems(e.target.checked)}
                    disabled={refundSubmitting}
                  />
                }
                label="Restock returned items to inventory"
              />
            </div>

            <TextField
              fullWidth
              required
              multiline
              rows={2}
              label="Refund Reason"
              placeholder="e.g., Customer returned defective item"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              disabled={refundSubmitting}
            />
          </DialogContent>
          <DialogActions className="sale-detail-dialog-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              disabled={refundSubmitting}
              onClick={() => setRefundOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="warning"
              disabled={refundSubmitting}
              startIcon={
                refundSubmitting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <RotateCcw size={16} />
                )
              }
            >
              {refundSubmitting ? 'Processing...' : 'Submit Refund'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
};

export default SaleDetailPage;

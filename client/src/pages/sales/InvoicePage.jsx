import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Divider } from '@mui/material';
import { ArrowLeft, Printer, ShoppingCart } from 'lucide-react';
import { toast } from 'react-toastify';
import saleService from '../../services/saleService';
import { formatCurrency } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './InvoicePage.css';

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

const InvoicePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoiceData, setInvoiceData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchInvoice = useCallback(async () => {
    setLoading(true);
    try {
      const res = await saleService.getInvoice(id);
      setInvoiceData(res.data?.data || null);
    } catch (error) {
      toast.error(error?.message || 'Failed to load invoice.');
      navigate('/sales', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  if (loading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Preparing printable invoice..." />
      </div>
    );
  }

  if (!invoiceData?.sale) return null;

  const { sale, business } = invoiceData;
  const businessName = business?.businessName || 'Sales Pro Store';
  const businessAddress = business?.businessAddress || '';
  const businessPhone = business?.businessPhone || '';
  const businessEmail = business?.businessEmail || '';

  return (
    <div className="invoice-page page-container">
      <div className="invoice-toolbar no-print">
        <Button
          variant="outlined"
          color="secondary"
          startIcon={<ArrowLeft size={17} />}
          onClick={() => navigate(`/sales/${id}`)}
        >
          Back to Sale Details
        </Button>

        <Button
          variant="contained"
          color="primary"
          startIcon={<Printer size={17} />}
          onClick={() => window.print()}
        >
          Print Invoice
        </Button>
      </div>

      <article className="invoice-sheet">
        {/* Business & Invoice Header */}
        <header className="invoice-header">
          <div className="invoice-brand">
            {business?.logo ? (
              <img
                src={business.logo}
                alt={businessName}
                className="invoice-logo"
              />
            ) : (
              <div className="invoice-logo-fallback">
                <ShoppingCart size={26} />
              </div>
            )}
            <div className="invoice-business-info">
              <h1 className="invoice-business-name">{businessName}</h1>
              {businessAddress && <p>{businessAddress}</p>}
              {(businessPhone || businessEmail) && (
                <p>
                  {[businessPhone, businessEmail].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          <div className="invoice-meta">
            <span className="invoice-label">INVOICE</span>
            <h2 className="invoice-number">{sale.invoiceNumber}</h2>
            <p className="invoice-date">Date: {formatDateTime(sale.createdAt)}</p>
            <p className="invoice-status">
              Status: <strong>{String(sale.saleStatus || '').replace(/_/g, ' ').toUpperCase()}</strong>
            </p>
          </div>
        </header>

        <Divider />

        {/* Bill To & Payment Info */}
        <section className="invoice-parties">
          <div className="invoice-party-block">
            <h3>Bill To</h3>
            <p className="invoice-customer-name">
              {sale.customer?.name || 'Guest'}
            </p>
            {sale.customer?.email && <p>{sale.customer.email}</p>}
            {sale.customer?.phone && <p>{sale.customer.phone}</p>}
            {sale.customer?.address && (
              <p>
                {[
                  sale.customer.address.street,
                  sale.customer.address.city,
                  sale.customer.address.state,
                  sale.customer.address.zipCode,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            )}
          </div>

          <div className="invoice-party-block invoice-party-right">
            <h3>Payment Details</h3>
            <p>
              Method: <strong>{formatPaymentMethod(sale.paymentMethod)}</strong>
            </p>
            <p>
              Payment Status:{' '}
              <strong>
                {String(sale.paymentStatus || 'paid')
                  .replace(/_/g, ' ')
                  .toUpperCase()}
              </strong>
            </p>
            <p>Served By: {sale.createdBy?.name || 'Staff'}</p>
          </div>
        </section>

        {/* Items Table */}
        <section className="invoice-table-section">
          <table className="invoice-items-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Item Description</th>
                <th>SKU</th>
                <th className="text-center">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Discount</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {sale.items?.map((item, index) => (
                <tr key={item._id || index}>
                  <td>{index + 1}</td>
                  <td className="invoice-item-name">{item.productName}</td>
                  <td className="invoice-item-sku">{item.sku}</td>
                  <td className="text-center">{item.quantity}</td>
                  <td className="text-right">{formatCurrency(item.unitPrice)}</td>
                  <td className="text-right">{formatCurrency(item.discount)}</td>
                  <td className="text-right invoice-item-total">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Totals */}
        <section className="invoice-totals-section">
          <div className="invoice-totals-box">
            <div className="invoice-total-row">
              <span>Subtotal</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className="invoice-total-row">
              <span>Discount</span>
              <span>-{formatCurrency(sale.discount)}</span>
            </div>
            <div className="invoice-total-row">
              <span>Tax ({sale.taxRate ?? 0}%)</span>
              <span>{formatCurrency(sale.taxAmount)}</span>
            </div>
            <Divider />
            <div className="invoice-total-grand">
              <span>Total</span>
              <span>{formatCurrency(sale.totalAmount)}</span>
            </div>
            {Number(sale.refundedAmount) > 0 && (
              <div className="invoice-total-row invoice-refunded-row">
                <span>Refunded</span>
                <span>-{formatCurrency(sale.refundedAmount)}</span>
              </div>
            )}
          </div>
        </section>

        {sale.notes && (
          <section className="invoice-notes">
            <strong>Notes:</strong> {sale.notes}
          </section>
        )}

        <footer className="invoice-footer">
          <p>Thank you for your business!</p>
          <span>Generated by {businessName}</span>
        </footer>
      </article>
    </div>
  );
};

export default InvoicePage;

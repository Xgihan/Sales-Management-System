import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  TextField,
} from '@mui/material';
import {
  ArrowLeft,
  Receipt,
  Save,
} from 'lucide-react';
import { toast } from 'react-toastify';
import customerService from '../../services/customerService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './CustomerFormPage.css';

const customerSchema = z.object({
  name: z
    .string()
    .min(1, 'Customer name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .trim(),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z.string().trim().optional().or(z.literal('')),
  address: z.object({
    street: z.string().trim().optional().or(z.literal('')),
    city: z.string().trim().optional().or(z.literal('')),
    state: z.string().trim().optional().or(z.literal('')),
    zipCode: z.string().trim().optional().or(z.literal('')),
  }),
});

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatPaymentMethod = (method) => {
  if (!method) return '-';
  return String(method)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const CustomerFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [purchases, setPurchases] = useState([]);
  const [purchasesLoading, setPurchasesLoading] = useState(false);
  const [purchasesPage, setPurchasesPage] = useState(1);
  const [purchasesTotalPages, setPurchasesTotalPages] = useState(1);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
      },
    },
  });

  useEffect(() => {
    if (!isEditMode) return;

    const loadCustomer = async () => {
      setInitialLoading(true);
      try {
        const res = await customerService.getCustomer(id);
        const customer = res.data?.data;
        if (customer) {
          reset({
            name: customer.name || '',
            email: customer.email || '',
            phone: customer.phone || '',
            address: {
              street: customer.address?.street || '',
              city: customer.address?.city || '',
              state: customer.address?.state || '',
              zipCode: customer.address?.zipCode || '',
            },
          });
        }
      } catch (error) {
        toast.error(error?.message || 'Failed to load customer details.');
        navigate('/customers', { replace: true });
      } finally {
        setInitialLoading(false);
      }
    };

    loadCustomer();
  }, [id, isEditMode, navigate, reset]);

  const fetchPurchases = useCallback(async () => {
    if (!isEditMode) return;

    setPurchasesLoading(true);
    try {
      const res = await customerService.getPurchases(id, {
        page: purchasesPage,
        limit: 10,
      });
      const data = res.data?.data || {};
      setPurchases(data.sales || []);
      setPurchasesTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load customer purchase history.');
    } finally {
      setPurchasesLoading(false);
    }
  }, [id, isEditMode, purchasesPage]);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        name: data.name.trim(),
        phone: data.phone ? data.phone.trim() : '',
        address: {
          street: data.address?.street ? data.address.street.trim() : '',
          city: data.address?.city ? data.address.city.trim() : '',
          state: data.address?.state ? data.address.state.trim() : '',
          zipCode: data.address?.zipCode ? data.address.zipCode.trim() : '',
        },
      };

      const trimmedEmail = data.email?.trim();
      if (trimmedEmail) {
        payload.email = trimmedEmail.toLowerCase();
      } else if (isEditMode) {
        payload.email = '';
      }

      if (isEditMode) {
        await customerService.updateCustomer(id, payload);
        toast.success('Customer updated successfully.');
      } else {
        await customerService.createCustomer(payload);
        toast.success('Customer created successfully.');
      }

      navigate('/customers');
    } catch (error) {
      toast.error(
        error?.message || `Failed to ${isEditMode ? 'update' : 'create'} customer.`
      );
    }
  };

  const purchaseColumns = [
    {
      id: 'invoiceNumber',
      label: 'Invoice',
      render: (row) => (
        <span className="customer-purchase-invoice">{row.invoiceNumber || '-'}</span>
      ),
    },
    {
      id: 'createdAt',
      label: 'Date',
      render: (row) => formatDate(row.createdAt),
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
        <span className="customer-purchase-total">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      id: 'paymentMethod',
      label: 'Payment',
      render: (row) => formatPaymentMethod(row.paymentMethod),
    },
    {
      id: 'saleStatus',
      label: 'Status',
      align: 'center',
      render: (row) => <StatusBadge status={row.saleStatus} />,
    },
  ];

  if (initialLoading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Loading customer details..." />
      </div>
    );
  }

  return (
    <div className="customer-form-page page-container">
      <PageHeader
        title={isEditMode ? 'Edit Customer' : 'Add New Customer'}
        subtitle={
          isEditMode
            ? 'Update customer information and review their purchase history.'
            : 'Create a new customer profile.'
        }
        actions={
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowLeft size={17} />}
            onClick={() => navigate('/customers')}
          >
            Back to Customers
          </Button>
        }
      />

      <form className="customer-form-card card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <h3 className="customer-form-section-title">Contact Information</h3>

        <div className="customer-form-grid">
          <div className="customer-form-field customer-form-field--full">
            <TextField
              fullWidth
              required
              label="Full Name"
              placeholder="e.g., Jane Doe"
              disabled={isSubmitting}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />
          </div>

          <div className="customer-form-field">
            <TextField
              fullWidth
              type="email"
              label="Email Address"
              placeholder="e.g., jane@example.com"
              disabled={isSubmitting}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              {...register('email')}
            />
          </div>

          <div className="customer-form-field">
            <TextField
              fullWidth
              label="Phone Number"
              placeholder="e.g., +1 (555) 123-4567"
              disabled={isSubmitting}
              error={Boolean(errors.phone)}
              helperText={errors.phone?.message}
              {...register('phone')}
            />
          </div>
        </div>

        <h3 className="customer-form-section-title customer-form-section-title--spaced">
          Address Details
        </h3>

        <div className="customer-form-grid">
          <div className="customer-form-field customer-form-field--full">
            <TextField
              fullWidth
              label="Street Address"
              placeholder="e.g., 123 Main Street, Suite 4B"
              disabled={isSubmitting}
              error={Boolean(errors.address?.street)}
              helperText={errors.address?.street?.message}
              {...register('address.street')}
            />
          </div>

          <div className="customer-form-field">
            <TextField
              fullWidth
              label="City"
              placeholder="e.g., San Francisco"
              disabled={isSubmitting}
              error={Boolean(errors.address?.city)}
              helperText={errors.address?.city?.message}
              {...register('address.city')}
            />
          </div>

          <div className="customer-form-field">
            <TextField
              fullWidth
              label="State / Province"
              placeholder="e.g., CA"
              disabled={isSubmitting}
              error={Boolean(errors.address?.state)}
              helperText={errors.address?.state?.message}
              {...register('address.state')}
            />
          </div>

          <div className="customer-form-field">
            <TextField
              fullWidth
              label="Zip / Postal Code"
              placeholder="e.g., 94105"
              disabled={isSubmitting}
              error={Boolean(errors.address?.zipCode)}
              helperText={errors.address?.zipCode?.message}
              {...register('address.zipCode')}
            />
          </div>
        </div>

        <div className="customer-form-actions">
          <Button
            type="button"
            variant="outlined"
            color="secondary"
            disabled={isSubmitting}
            onClick={() => navigate('/customers')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <Save size={18} />
              )
            }
          >
            {isSubmitting
              ? isEditMode
                ? 'Updating...'
                : 'Saving...'
              : isEditMode
              ? 'Update Customer'
              : 'Save Customer'}
          </Button>
        </div>
      </form>

      {isEditMode && (
        <section className="customer-purchases-section" aria-label="Customer purchase history">
          <div className="customer-purchases-header">
            <div className="customer-purchases-title-group">
              <span className="customer-purchases-icon">
                <Receipt size={18} />
              </span>
              <div>
                <h3 className="customer-purchases-title">Purchase History</h3>
                <p className="customer-purchases-subtitle">
                  All recorded transactions for this customer
                </p>
              </div>
            </div>
          </div>

          <DataTable
            columns={purchaseColumns}
            rows={purchases}
            loading={purchasesLoading}
            emptyMessage="No purchases yet"
            emptyDescription="This customer has not made any purchases yet."
            onRowClick={(row) => navigate(`/sales/${row._id}`)}
            pagination={{
              page: purchasesPage,
              totalPages: purchasesTotalPages,
              onPageChange: (newPage) => setPurchasesPage(newPage),
            }}
          />
        </section>
      )}
    </div>
  );
};

export default CustomerFormPage;

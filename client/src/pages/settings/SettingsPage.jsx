import { useState, useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  Divider,
  FormControlLabel,
  InputAdornment,
  Switch,
  TextField,
} from '@mui/material';
import {
  Building2,
  FileText,
  ImagePlus,
  Package,
  Percent,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import settingsService from '../../services/settingsService';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './SettingsPage.css';

const ALLOWED_LOGO_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
];
const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024;

const settingsSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required'),
  businessAddress: z.string().trim().optional().or(z.literal('')),
  businessPhone: z.string().trim().optional().or(z.literal('')),
  businessEmail: z
    .string()
    .trim()
    .email('Invalid business email format')
    .optional()
    .or(z.literal('')),
  currency: z.string().trim().min(1, 'Currency code is required'),
  taxEnabled: z.boolean(),
  taxRate: z.coerce
    .number({ invalid_type_error: 'Tax rate must be a number' })
    .min(0, 'Tax rate cannot be negative')
    .max(100, 'Tax rate cannot exceed 100%'),
  invoicePrefix: z.string().trim().min(1, 'Invoice prefix is required'),
  nextInvoiceNumber: z.coerce
    .number({ invalid_type_error: 'Must be a number' })
    .int()
    .min(1, 'Must be at least 1'),
  lowStockThreshold: z.coerce
    .number({ invalid_type_error: 'Threshold must be a number' })
    .int('Threshold must be a whole number')
    .min(0, 'Threshold cannot be negative'),
  maxDiscountPercent: z.coerce
    .number({ invalid_type_error: 'Discount limit must be a number' })
    .min(0, 'Discount cannot be negative')
    .max(100, 'Discount cannot exceed 100%'),
});

const SettingsPage = () => {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState('');
  const [selectedLogoFile, setSelectedLogoFile] = useState(null);
  const [savedLogoPath, setSavedLogoPath] = useState('');

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      businessName: 'My Business',
      businessAddress: '',
      businessPhone: '',
      businessEmail: '',
      currency: 'LKR',
      taxEnabled: true,
      taxRate: 0,
      invoicePrefix: 'INV',
      nextInvoiceNumber: 1,
      lowStockThreshold: 10,
      maxDiscountPercent: 50,
    },
  });

  const taxEnabled = watch('taxEnabled');
  const invoicePrefix = watch('invoicePrefix');
  const nextInvoiceNumber = watch('nextInvoiceNumber');

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      if (!isAdmin) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await settingsService.getSettings();
        const data = res.data?.data || {};
        reset({
          businessName: data.businessName || 'My Business',
          businessAddress: data.businessAddress || '',
          businessPhone: data.businessPhone || '',
          businessEmail: data.businessEmail || '',
          currency: data.currency || 'LKR',
          taxEnabled: data.taxEnabled ?? true,
          taxRate: data.taxRate ?? 0,
          invoicePrefix: data.invoicePrefix || 'INV',
          nextInvoiceNumber: data.nextInvoiceNumber ?? 1,
          lowStockThreshold: data.lowStockThreshold ?? 10,
          maxDiscountPercent: data.maxDiscountPercent ?? 50,
        });
        setSavedLogoPath(data.logo || '');
        setLogoPreview(data.logo || '');
      } catch (error) {
        toast.error(error?.message || 'Failed to load system settings.');
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [isAdmin, reset]);

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      toast.error('Please upload a valid image (JPEG, PNG, GIF, or WebP).');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      toast.error('Logo image must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setSelectedLogoFile(file);
    setLogoPreview(previewUrl);
  };

  const handleClearSelectedLogo = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedLogoFile(null);
    setLogoPreview(savedLogoPath || '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const jsonPayload = {
        businessName: values.businessName,
        businessAddress: values.businessAddress || '',
        businessPhone: values.businessPhone || '',
        businessEmail: values.businessEmail || '',
        currency: values.currency,
        taxEnabled: Boolean(values.taxEnabled),
        taxRate: Number(values.taxRate),
        invoicePrefix: values.invoicePrefix,
        lowStockThreshold: Number(values.lowStockThreshold),
        maxDiscountPercent: Number(values.maxDiscountPercent),
      };

      const res = await settingsService.updateSettings(jsonPayload);
      let updatedSettings = res.data?.data || {};

      // Upload logo in a dedicated FormData request so server JSON schema types stay intact
      if (selectedLogoFile) {
        const logoFormData = new FormData();
        logoFormData.append('logo', selectedLogoFile);
        const logoRes = await settingsService.updateSettings(logoFormData);
        updatedSettings = logoRes.data?.data || updatedSettings;
      }

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      setSelectedLogoFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      const finalLogo = updatedSettings.logo || savedLogoPath || '';
      setSavedLogoPath(finalLogo);
      setLogoPreview(finalLogo);

      reset({
        businessName: updatedSettings.businessName ?? values.businessName,
        businessAddress: updatedSettings.businessAddress ?? values.businessAddress,
        businessPhone: updatedSettings.businessPhone ?? values.businessPhone,
        businessEmail: updatedSettings.businessEmail ?? values.businessEmail,
        currency: updatedSettings.currency ?? values.currency,
        taxEnabled: updatedSettings.taxEnabled ?? values.taxEnabled,
        taxRate: updatedSettings.taxRate ?? values.taxRate,
        invoicePrefix: updatedSettings.invoicePrefix ?? values.invoicePrefix,
        nextInvoiceNumber:
          updatedSettings.nextInvoiceNumber ?? values.nextInvoiceNumber,
        lowStockThreshold:
          updatedSettings.lowStockThreshold ?? values.lowStockThreshold,
        maxDiscountPercent:
          updatedSettings.maxDiscountPercent ?? values.maxDiscountPercent,
      });

      toast.success('System settings saved successfully.');
    } catch (error) {
      toast.error(error?.message || 'Failed to save system settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="page-container settings-page">
        <PageHeader
          title="System Settings"
          subtitle="Configure business details, taxation, invoices, and inventory defaults"
        />
        <div className="card settings-restricted-card">
          <ShieldCheck size={40} className="settings-restricted-icon" />
          <h3>Administrator Access Required</h3>
          <p className="text-muted">
            Only administrators can modify system configuration settings.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page-container settings-page">
        <PageHeader
          title="System Settings"
          subtitle="Configure business details, taxation, invoices, and inventory defaults"
        />
        <LoadingSpinner message="Loading system settings..." />
      </div>
    );
  }

  const formattedSampleInvoice = `${invoicePrefix || 'INV'}-${String(
    Number(nextInvoiceNumber) || 1
  ).padStart(5, '0')}`;

  return (
    <div className="page-container settings-page">
      <PageHeader
        title="System Settings"
        subtitle="Configure business details, taxation, invoices, and inventory defaults"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="settings-form" noValidate>
        <div className="settings-grid">
          {/* Business Information Section */}
          <section className="card settings-section settings-section--full">
            <div className="settings-section-header">
              <div className="settings-section-icon">
                <Building2 size={20} />
              </div>
              <div>
                <h3 className="settings-section-title">Business Information</h3>
                <p className="settings-section-subtitle">
                  Displayed on printed invoices, receipts, and store headers
                </p>
              </div>
            </div>

            <Divider className="settings-divider" />

            <div className="settings-business-layout">
              <div className="settings-fields-grid">
                <Controller
                  name="businessName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Business Name"
                      required
                      fullWidth
                      error={Boolean(errors.businessName)}
                      helperText={errors.businessName?.message}
                    />
                  )}
                />

                <Controller
                  name="businessEmail"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Business Email"
                      type="email"
                      fullWidth
                      error={Boolean(errors.businessEmail)}
                      helperText={errors.businessEmail?.message}
                    />
                  )}
                />

                <Controller
                  name="businessPhone"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Business Phone"
                      fullWidth
                      error={Boolean(errors.businessPhone)}
                      helperText={errors.businessPhone?.message}
                    />
                  )}
                />

                <Controller
                  name="currency"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Currency Code"
                      placeholder="LKR"
                      required
                      fullWidth
                      error={Boolean(errors.currency)}
                      helperText={
                        errors.currency?.message || 'e.g. LKR, USD, EUR'
                      }
                    />
                  )}
                />

                <div className="settings-field-full">
                  <Controller
                    name="businessAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Business Address"
                        multiline
                        rows={3}
                        fullWidth
                        error={Boolean(errors.businessAddress)}
                        helperText={errors.businessAddress?.message}
                      />
                    )}
                  />
                </div>
              </div>

              <div className="settings-logo-panel">
                <span className="settings-logo-label">Business Logo</span>
                <div className="settings-logo-preview-box">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Business logo preview"
                      className="settings-logo-preview-img"
                    />
                  ) : (
                    <div className="settings-logo-placeholder">
                      <ImagePlus size={28} />
                      <span>No logo uploaded</span>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  onChange={handleLogoChange}
                  className="settings-file-input"
                  id="business-logo-upload"
                />

                <div className="settings-logo-actions">
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<ImagePlus size={16} />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {logoPreview ? 'Change Logo' : 'Upload Logo'}
                  </Button>

                  {selectedLogoFile && (
                    <Button
                      variant="text"
                      color="error"
                      size="small"
                      startIcon={<Trash2 size={15} />}
                      onClick={handleClearSelectedLogo}
                    >
                      Revert
                    </Button>
                  )}
                </div>

                <span className="settings-logo-hint">
                  PNG, JPG, GIF or WebP up to 5 MB
                </span>
              </div>
            </div>
          </section>

          {/* Tax Configuration Section */}
          <section className="card settings-section">
            <div className="settings-section-header">
              <div className="settings-section-icon">
                <Percent size={20} />
              </div>
              <div>
                <h3 className="settings-section-title">Tax Configuration</h3>
                <p className="settings-section-subtitle">
                  Control sales tax calculation at POS checkout
                </p>
              </div>
            </div>

            <Divider className="settings-divider" />

            <div className="settings-stack">
              <div className="settings-switch-row">
                <div>
                  <div className="settings-switch-title">Enable Sales Tax</div>
                  <div className="settings-switch-desc">
                    Automatically apply tax rate to taxable orders
                  </div>
                </div>
                <Controller
                  name="taxEnabled"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      label=""
                      control={
                        <Switch
                          checked={Boolean(field.value)}
                          onChange={(e) => field.onChange(e.target.checked)}
                          color="primary"
                        />
                      }
                    />
                  )}
                />
              </div>

              <Controller
                name="taxRate"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Default Tax Rate"
                    type="number"
                    disabled={!taxEnabled}
                    fullWidth
                    inputProps={{ min: 0, max: 100, step: 0.01 }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">%</InputAdornment>
                      ),
                    }}
                    error={Boolean(errors.taxRate)}
                    helperText={
                      errors.taxRate?.message ||
                      (taxEnabled
                        ? 'Percentage applied to net order amount (0 - 100)'
                        : 'Tax is currently disabled')
                    }
                  />
                )}
              />
            </div>
          </section>

          {/* Invoice Configuration Section */}
          <section className="card settings-section">
            <div className="settings-section-header">
              <div className="settings-section-icon">
                <FileText size={20} />
              </div>
              <div>
                <h3 className="settings-section-title">Invoice Configuration</h3>
                <p className="settings-section-subtitle">
                  Customize sequential invoice numbering format
                </p>
              </div>
            </div>

            <Divider className="settings-divider" />

            <div className="settings-stack">
              <Controller
                name="invoicePrefix"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Invoice Prefix"
                    required
                    fullWidth
                    error={Boolean(errors.invoicePrefix)}
                    helperText={
                      errors.invoicePrefix?.message ||
                      `Sample format: ${formattedSampleInvoice}`
                    }
                  />
                )}
              />

              <Controller
                name="nextInvoiceNumber"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Next Invoice Number"
                    type="number"
                    fullWidth
                    disabled
                    error={Boolean(errors.nextInvoiceNumber)}
                    helperText="Auto-incremented by the server after each completed sale"
                  />
                )}
              />
            </div>
          </section>

          {/* Inventory & Sales Limits Section */}
          <section className="card settings-section settings-section--full">
            <div className="settings-section-header">
              <div className="settings-section-icon">
                <Package size={20} />
              </div>
              <div>
                <h3 className="settings-section-title">
                  Inventory &amp; Sales Controls
                </h3>
                <p className="settings-section-subtitle">
                  Set default stock alerts and maximum discount thresholds
                </p>
              </div>
            </div>

            <Divider className="settings-divider" />

            <div className="settings-two-col-grid">
              <Controller
                name="lowStockThreshold"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Default Low Stock Threshold"
                    type="number"
                    fullWidth
                    inputProps={{ min: 0, step: 1 }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">units</InputAdornment>
                      ),
                    }}
                    error={Boolean(errors.lowStockThreshold)}
                    helperText={
                      errors.lowStockThreshold?.message ||
                      'Fallback reorder alert threshold for products'
                    }
                  />
                )}
              />

              <Controller
                name="maxDiscountPercent"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Maximum Discount Allowed"
                    type="number"
                    fullWidth
                    inputProps={{ min: 0, max: 100, step: 0.5 }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">%</InputAdornment>
                      ),
                    }}
                    error={Boolean(errors.maxDiscountPercent)}
                    helperText={
                      errors.maxDiscountPercent?.message ||
                      'Upper limit for POS order discounts (0 - 100%)'
                    }
                  />
                )}
              />
            </div>
          </section>
        </div>

        <div className="settings-footer-bar card">
          <span className="text-muted settings-footer-note">
            Changes take effect immediately across POS, invoices, and alerts.
          </span>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={saving}
            startIcon={
              saving ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Save size={18} />
              )
            }
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;

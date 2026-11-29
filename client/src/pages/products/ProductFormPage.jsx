import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  FormControl,
  FormHelperText,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import {
  ArrowLeft,
  ImagePlus,
  Package,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './ProductFormPage.css';

const productSchema = z.object({
  name: z
    .string()
    .min(1, 'Product name is required')
    .max(200, 'Product name cannot exceed 200 characters')
    .trim(),
  sku: z
    .string()
    .min(1, 'SKU is required')
    .trim(),
  description: z
    .string()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional()
    .or(z.literal('')),
  category: z.string().min(1, 'Category is required'),
  costPrice: z.coerce
    .number({ invalid_type_error: 'Cost price must be a valid number' })
    .min(0, 'Cost price cannot be negative'),
  sellingPrice: z.coerce
    .number({ invalid_type_error: 'Selling price must be a valid number' })
    .min(0.01, 'Selling price must be at least 0.01'),
  stockQuantity: z.coerce
    .number({ invalid_type_error: 'Stock quantity must be a valid number' })
    .min(0, 'Stock quantity cannot be negative')
    .optional(),
  reorderLevel: z.coerce
    .number({ invalid_type_error: 'Reorder level must be a valid number' })
    .min(0, 'Reorder level cannot be negative')
    .optional(),
});

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ProductFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [existingImage, setExistingImage] = useState('');

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      sku: '',
      description: '',
      category: '',
      costPrice: '',
      sellingPrice: '',
      stockQuantity: 0,
      reorderLevel: 10,
    },
  });

  useEffect(() => {
    const loadData = async () => {
      setInitialLoading(true);
      try {
        const catRes = await categoryService.getCategories({ limit: 100 });
        setCategories(catRes.data?.data?.categories || []);

        if (isEditMode) {
          const prodRes = await productService.getProduct(id);
          const product = prodRes.data?.data;
          if (product) {
            reset({
              name: product.name || '',
              sku: product.sku || '',
              description: product.description || '',
              category: product.category?._id || product.category || '',
              costPrice: product.costPrice ?? '',
              sellingPrice: product.sellingPrice ?? '',
              stockQuantity: product.stockQuantity ?? 0,
              reorderLevel: product.reorderLevel ?? 10,
            });
            if (product.image) {
              setExistingImage(product.image);
              setImagePreview(product.image);
            }
          }
        }
      } catch (error) {
        toast.error(error?.message || 'Failed to load product details.');
        if (isEditMode) {
          navigate('/products', { replace: true });
        }
      } finally {
        setInitialLoading(false);
      }
    };

    loadData();
  }, [id, isEditMode, navigate, reset]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Only jpeg, jpg, png, gif, or webp images are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('Image file size cannot exceed 5MB.');
      event.target.value = '';
      return;
    }

    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleClearSelectedImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(existingImage || '');
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        name: data.name.trim(),
        sku: data.sku.trim().toUpperCase(),
        description: data.description ? data.description.trim() : '',
        category: data.category,
        costPrice: Number(data.costPrice),
        sellingPrice: Number(data.sellingPrice),
        reorderLevel: data.reorderLevel !== undefined ? Number(data.reorderLevel) : 10,
      };

      if (!isEditMode) {
        payload.stockQuantity =
          data.stockQuantity !== undefined ? Number(data.stockQuantity) : 0;
      }

      if (imageFile) {
        payload.image = imageFile;
      }

      if (isEditMode) {
        await productService.updateProduct(id, payload);
        toast.success('Product updated successfully.');
      } else {
        await productService.createProduct(payload);
        toast.success('Product created successfully.');
      }

      navigate('/products');
    } catch (error) {
      toast.error(
        error?.message || `Failed to ${isEditMode ? 'update' : 'create'} product.`
      );
    }
  };

  if (initialLoading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Loading product form..." />
      </div>
    );
  }

  return (
    <div className="product-form-page page-container">
      <PageHeader
        title={isEditMode ? 'Edit Product' : 'Add New Product'}
        subtitle={
          isEditMode
            ? 'Update product pricing, category, and reorder settings.'
            : 'Fill in the product details to add it to your inventory.'
        }
        actions={
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowLeft size={17} />}
            onClick={() => navigate('/products')}
          >
            Back to Products
          </Button>
        }
      />

      <form className="product-form-layout" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="product-form-main card">
          <h3 className="product-form-section-title">Basic Information</h3>

          <div className="product-form-grid">
            <div className="product-form-field product-form-field--full">
              <TextField
                fullWidth
                required
                label="Product Name"
                placeholder="e.g., Wireless Ergonomic Mouse"
                disabled={isSubmitting}
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
                {...register('name')}
              />
            </div>

            <div className="product-form-field">
              <TextField
                fullWidth
                required
                label="SKU"
                placeholder="e.g., WEM-001"
                disabled={isSubmitting}
                error={Boolean(errors.sku)}
                helperText={errors.sku?.message || 'Automatically formatted to uppercase'}
                {...register('sku')}
              />
            </div>

            <div className="product-form-field">
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth required error={Boolean(errors.category)}>
                    <InputLabel id="product-category-label">Category</InputLabel>
                    <Select
                      {...field}
                      labelId="product-category-label"
                      label="Category"
                      disabled={isSubmitting}
                    >
                      <MenuItem value="">
                        <em>Select a category</em>
                      </MenuItem>
                      {categories.map((cat) => (
                        <MenuItem key={cat._id} value={cat._id}>
                          {cat.name}
                          {!cat.isActive ? ' (Inactive)' : ''}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.category && (
                      <FormHelperText>{errors.category.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </div>

            <div className="product-form-field product-form-field--full">
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                placeholder="Optional product description, specifications, or notes..."
                disabled={isSubmitting}
                error={Boolean(errors.description)}
                helperText={errors.description?.message}
                {...register('description')}
              />
            </div>
          </div>

          <h3 className="product-form-section-title product-form-section-title--spaced">
            Pricing &amp; Inventory
          </h3>

          <div className="product-form-grid">
            <div className="product-form-field">
              <TextField
                fullWidth
                required
                type="number"
                label="Cost Price"
                inputProps={{ step: '0.01', min: '0' }}
                disabled={isSubmitting}
                error={Boolean(errors.costPrice)}
                helperText={errors.costPrice?.message}
                InputProps={{
                  startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
                }}
                {...register('costPrice')}
              />
            </div>

            <div className="product-form-field">
              <TextField
                fullWidth
                required
                type="number"
                label="Selling Price"
                inputProps={{ step: '0.01', min: '0.01' }}
                disabled={isSubmitting}
                error={Boolean(errors.sellingPrice)}
                helperText={errors.sellingPrice?.message}
                InputProps={{
                  startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
                }}
                {...register('sellingPrice')}
              />
            </div>

            {!isEditMode && (
              <div className="product-form-field">
                <TextField
                  fullWidth
                  type="number"
                  label="Initial Stock Quantity"
                  inputProps={{ step: '1', min: '0' }}
                  disabled={isSubmitting}
                  error={Boolean(errors.stockQuantity)}
                  helperText={errors.stockQuantity?.message}
                  {...register('stockQuantity')}
                />
              </div>
            )}

            <div className="product-form-field">
              <TextField
                fullWidth
                type="number"
                label="Reorder Level"
                inputProps={{ step: '1', min: '0' }}
                disabled={isSubmitting}
                error={Boolean(errors.reorderLevel)}
                helperText={
                  errors.reorderLevel?.message ||
                  'Alert when stock reaches or falls below this level'
                }
                {...register('reorderLevel')}
              />
            </div>
          </div>

          <div className="product-form-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              disabled={isSubmitting}
              onClick={() => navigate('/products')}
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
                ? 'Update Product'
                : 'Save Product'}
            </Button>
          </div>
        </div>

        <aside className="product-form-sidebar card">
          <h3 className="product-form-section-title">Product Image</h3>
          <p className="product-image-hint">
            Upload a product photo (JPEG, PNG, GIF, or WebP, max 5MB).
          </p>

          <div className="product-image-preview-box">
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Product preview"
                className="product-image-preview"
              />
            ) : (
              <div className="product-image-empty">
                <Package size={40} strokeWidth={1.5} />
                <span>No image selected</span>
              </div>
            )}
          </div>

          <div className="product-image-controls">
            <Button
              component="label"
              variant="outlined"
              color="primary"
              fullWidth
              disabled={isSubmitting}
              startIcon={<ImagePlus size={18} />}
            >
              {imagePreview ? 'Change Image' : 'Upload Image'}
              <input
                type="file"
                hidden
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                onChange={handleImageChange}
              />
            </Button>

            {imageFile && (
              <Button
                type="button"
                variant="text"
                color="error"
                size="small"
                disabled={isSubmitting}
                startIcon={<Trash2 size={15} />}
                onClick={handleClearSelectedImage}
              >
                Discard Selected File
              </Button>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
};

export default ProductFormPage;

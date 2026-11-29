import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  Edit,
  Plus,
  Power,
  PowerOff,
  Save,
  Search,
  Tags,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import useDebounce from '../../hooks/useDebounce';
import categoryService from '../../services/categoryService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import './CategoryPage.css';

const categorySchema = z.object({
  name: z
    .string()
    .min(1, 'Category name is required')
    .max(100, 'Category name cannot exceed 100 characters')
    .trim(),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .or(z.literal('')),
});

const CategoryPage = () => {
  const { user } = useAuth();
  const canManage = ['admin', 'manager'].includes(user?.role);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [confirmState, setConfirmState] = useState({
    open: false,
    category: null,
    loading: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await categoryService.getCategories(params);
      const data = res.data?.data || {};
      setCategories(data.categories || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleOpenAddDialog = () => {
    setEditingCategory(null);
    reset({ name: '', description: '' });
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (category) => {
    setEditingCategory(category);
    reset({
      name: category.name || '',
      description: category.description || '',
    });
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (isSubmitting) return;
    setDialogOpen(false);
    setEditingCategory(null);
  };

  const onSubmitCategory = async (data) => {
    try {
      const payload = {
        name: data.name.trim(),
        description: data.description ? data.description.trim() : '',
      };

      if (editingCategory) {
        await categoryService.updateCategory(editingCategory._id, payload);
        toast.success('Category updated successfully.');
      } else {
        await categoryService.createCategory(payload);
        toast.success('Category created successfully.');
      }

      setDialogOpen(false);
      setEditingCategory(null);
      fetchCategories();
    } catch (error) {
      toast.error(
        error?.message ||
          `Failed to ${editingCategory ? 'update' : 'create'} category.`
      );
    }
  };

  const handleOpenToggleConfirm = (category) => {
    setConfirmState({
      open: true,
      category,
      loading: false,
    });
  };

  const handleCloseConfirm = () => {
    if (confirmState.loading) return;
    setConfirmState({ open: false, category: null, loading: false });
  };

  const handleConfirmToggleStatus = async () => {
    const target = confirmState.category;
    if (!target) return;

    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await categoryService.toggleStatus(target._id);
      const updated = res.data?.data;
      toast.success(
        res.data?.message ||
          `Category "${target.name}" ${target.isActive ? 'deactivated' : 'activated'} successfully.`
      );
      setCategories((prev) =>
        prev.map((item) =>
          item._id === target._id
            ? { ...item, isActive: updated?.isActive ?? !item.isActive }
            : item
        )
      );
      setConfirmState({ open: false, category: null, loading: false });
    } catch (error) {
      toast.error(error?.message || 'Failed to update category status.');
      setConfirmState((prev) => ({ ...prev, loading: false }));
    }
  };

  const columns = [
    {
      id: 'name',
      label: 'Category Name',
      minWidth: 180,
      render: (row) => (
        <div className="category-name-cell">
          <span className="category-icon-badge">
            <Tags size={15} />
          </span>
          <span className="category-name-text">{row.name}</span>
        </div>
      ),
    },
    {
      id: 'description',
      label: 'Description',
      minWidth: 240,
      render: (row) => (
        <span className="category-description-text">
          {row.description || 'No description provided'}
        </span>
      ),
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
              <div className="category-actions">
                <Tooltip title="Edit category">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handleOpenEditDialog(row)}
                    aria-label={`Edit ${row.name}`}
                  >
                    <Edit size={17} />
                  </IconButton>
                </Tooltip>
                <Tooltip
                  title={
                    row.isActive ? 'Deactivate category' : 'Activate category'
                  }
                >
                  <IconButton
                    size="small"
                    color={row.isActive ? 'error' : 'success'}
                    onClick={() => handleOpenToggleConfirm(row)}
                    aria-label={
                      row.isActive
                        ? `Deactivate ${row.name}`
                        : `Activate ${row.name}`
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
    <div className="category-page page-container">
      <PageHeader
        title="Categories"
        subtitle="Organize products into structured categories for faster lookup and reporting."
        actions={
          canManage && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<Plus size={18} />}
              onClick={handleOpenAddDialog}
            >
              Add Category
            </Button>
          )
        }
      />

      <div className="category-toolbar card">
        <div className="category-search-box">
          <TextField
            fullWidth
            size="small"
            placeholder="Search categories by name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} className="category-search-icon" />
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
      </div>

      <DataTable
        columns={columns}
        rows={categories}
        loading={loading}
        emptyMessage="No categories found"
        emptyDescription={
          searchInput
            ? 'No categories match your search query.'
            : 'Create your first category to classify products.'
        }
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />

      {/* Add / Edit Category Modal */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        aria-labelledby="category-dialog-title"
      >
        <form onSubmit={handleSubmit(onSubmitCategory)} noValidate>
          <DialogTitle id="category-dialog-title" className="category-dialog-title">
            {editingCategory ? 'Edit Category' : 'Add New Category'}
          </DialogTitle>

          <DialogContent dividers className="category-dialog-content">
            <div className="category-dialog-fields">
              <TextField
                fullWidth
                required
                autoFocus
                label="Category Name"
                placeholder="e.g., Electronics"
                disabled={isSubmitting}
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
                {...register('name')}
              />

              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                placeholder="Optional description of items in this category..."
                disabled={isSubmitting}
                error={Boolean(errors.description)}
                helperText={errors.description?.message}
                {...register('description')}
              />
            </div>
          </DialogContent>

          <DialogActions className="category-dialog-actions">
            <Button
              type="button"
              variant="outlined"
              color="secondary"
              onClick={handleCloseDialog}
              disabled={isSubmitting}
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
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Save size={16} />
                )
              }
            >
              {isSubmitting
                ? editingCategory
                  ? 'Updating...'
                  : 'Saving...'
                : editingCategory
                ? 'Update Category'
                : 'Save Category'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.category?.isActive
            ? 'Deactivate Category'
            : 'Activate Category'
        }
        message={
          confirmState.category?.isActive
            ? `Are you sure you want to deactivate "${confirmState.category?.name}"?`
            : `Are you sure you want to activate "${confirmState.category?.name}"?`
        }
        confirmText={confirmState.category?.isActive ? 'Deactivate' : 'Activate'}
        severity={confirmState.category?.isActive ? 'error' : 'warning'}
        loading={confirmState.loading}
        onConfirm={handleConfirmToggleStatus}
        onCancel={handleCloseConfirm}
      />
    </div>
  );
};

export default CategoryPage;

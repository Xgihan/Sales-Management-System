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
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { ArrowLeft, Eye, EyeOff, Save } from 'lucide-react';
import { toast } from 'react-toastify';
import userService from '../../services/userService';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './UserFormPage.css';

const createUserSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .trim(),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .trim(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'manager', 'sales_staff'], {
    errorMap: () => ({ message: 'Please select a valid role' }),
  }),
  phone: z.string().trim().optional().or(z.literal('')),
});

const editUserSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name cannot exceed 100 characters')
    .trim(),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .trim(),
  role: z.enum(['admin', 'manager', 'sales_staff'], {
    errorMap: () => ({ message: 'Please select a valid role' }),
  }),
  phone: z.string().trim().optional().or(z.literal('')),
});

const UserFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(isEditMode ? editUserSchema : createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'sales_staff',
      phone: '',
    },
  });

  useEffect(() => {
    if (!isEditMode) return;

    const loadUser = async () => {
      setInitialLoading(true);
      try {
        const res = await userService.getUser(id);
        const userData = res.data?.data;
        if (userData) {
          reset({
            name: userData.name || '',
            email: userData.email || '',
            role: userData.role || 'sales_staff',
            phone: userData.phone || '',
          });
        }
      } catch (error) {
        toast.error(error?.message || 'Failed to load user details.');
        navigate('/users', { replace: true });
      } finally {
        setInitialLoading(false);
      }
    };

    loadUser();
  }, [id, isEditMode, navigate, reset]);

  const onSubmit = async (data) => {
    try {
      const payload = {
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        role: data.role,
        phone: data.phone ? data.phone.trim() : '',
      };

      if (isEditMode) {
        await userService.updateUser(id, payload);
        toast.success('User updated successfully.');
      } else {
        payload.password = data.password;
        await userService.createUser(payload);
        toast.success('User created successfully.');
      }

      navigate('/users');
    } catch (error) {
      toast.error(
        error?.message || `Failed to ${isEditMode ? 'update' : 'create'} user.`
      );
    }
  };

  if (initialLoading) {
    return (
      <div className="page-container">
        <LoadingSpinner message="Loading user form..." />
      </div>
    );
  }

  return (
    <div className="user-form-page page-container">
      <PageHeader
        title={isEditMode ? 'Edit User' : 'Add New User'}
        subtitle={
          isEditMode
            ? 'Update account details, contact number, and role.'
            : 'Create a new staff or management account.'
        }
        actions={
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowLeft size={17} />}
            onClick={() => navigate('/users')}
          >
            Back to Users
          </Button>
        }
      />

      <form className="user-form-card card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <h3 className="user-form-section-title">Account Information</h3>

        <div className="user-form-grid">
          <div className="user-form-field">
            <TextField
              fullWidth
              required
              label="Full Name"
              placeholder="e.g., Alex Morgan"
              disabled={isSubmitting}
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />
          </div>

          <div className="user-form-field">
            <TextField
              fullWidth
              required
              type="email"
              label="Email Address"
              placeholder="e.g., alex@company.com"
              disabled={isSubmitting}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              {...register('email')}
            />
          </div>

          {!isEditMode && (
            <div className="user-form-field">
              <TextField
                fullWidth
                required
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder="Minimum 6 characters"
                disabled={isSubmitting}
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                {...register('password')}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        size="small"
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </div>
          )}

          <div className="user-form-field">
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth required error={Boolean(errors.role)}>
                  <InputLabel id="user-role-label">Role</InputLabel>
                  <Select
                    {...field}
                    labelId="user-role-label"
                    label="Role"
                    disabled={isSubmitting}
                  >
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="manager">Manager</MenuItem>
                    <MenuItem value="sales_staff">Sales Staff</MenuItem>
                  </Select>
                  {errors.role && (
                    <FormHelperText>{errors.role.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />
          </div>

          <div className="user-form-field">
            <TextField
              fullWidth
              label="Phone Number"
              placeholder="e.g., +1 (555) 234-5678"
              disabled={isSubmitting}
              error={Boolean(errors.phone)}
              helperText={errors.phone?.message}
              {...register('phone')}
            />
          </div>
        </div>

        <div className="user-form-actions">
          <Button
            type="button"
            variant="outlined"
            color="secondary"
            disabled={isSubmitting}
            onClick={() => navigate('/users')}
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
                : 'Creating...'
              : isEditMode
              ? 'Update User'
              : 'Create User'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UserFormPage;

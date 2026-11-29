import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';
import {
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import './LoginPage.css';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = async (data) => {
    try {
      await login(data.email.trim(), data.password);
      toast.success('Welcome back! Signed in successfully.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(error?.message || 'Invalid email or password. Please try again.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg-shape login-bg-shape--one" />
      <div className="login-bg-shape login-bg-shape--two" />

      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon">
            <ShoppingCart size={28} strokeWidth={2.2} />
          </div>
          <div className="login-brand-text">
            <h1 className="login-brand-title">Sales Pro</h1>
            <p className="login-brand-subtitle">Sales &amp; Inventory Management System</p>
          </div>
        </div>

        <div className="login-header">
          <h2 className="login-title">Sign in to your account</h2>
          <p className="login-subtitle">
            Enter your credentials to access the dashboard and manage operations.
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="login-field">
            <TextField
              fullWidth
              label="Email Address"
              type="email"
              placeholder="name@company.com"
              autoComplete="email"
              autoFocus
              disabled={isSubmitting}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              {...register('email')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Mail size={18} className="login-input-icon" />
                  </InputAdornment>
                ),
              }}
            />
          </div>

          <div className="login-field">
            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={isSubmitting}
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              {...register('password')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock size={18} className="login-input-icon" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      disabled={isSubmitting}
                      size="small"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </div>

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            disabled={isSubmitting}
            className="login-submit-btn"
            startIcon={
              isSubmitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <LogIn size={18} />
              )
            }
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="login-footer">
          <span>Protected by role-based access control</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

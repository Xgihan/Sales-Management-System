import { useState, useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Avatar,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';
import {
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  Save,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import authService from '../../services/authService';
import userService from '../../services/userService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import './ProfilePage.css';

const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Manager',
  sales_staff: 'Sales Staff',
};

const ROLE_CHIP_COLOR = {
  admin: 'primary',
  manager: 'info',
  sales_staff: 'default',
};

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters'),
  phone: z.string().trim().optional().or(z.literal('')),
});

const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfileForm,
    formState: { errors: profileErrors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const {
    control: passwordControl,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      resetProfileForm({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user, resetProfileForm]);

  const onSaveProfile = async (values) => {
    const userId = user?._id || user?.id;
    if (!userId) {
      toast.error('User session unavailable.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: values.name,
        phone: values.phone || '',
      };
      const res = await userService.updateUser(userId, payload);
      const updated = res.data?.data || payload;
      updateUser({
        name: updated.name ?? payload.name,
        phone: updated.phone ?? payload.phone,
      });
      toast.success('Profile updated successfully.');
    } catch (error) {
      toast.error(error?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (values) => {
    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      toast.success('Password changed successfully.');
    } catch (error) {
      toast.error(error?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page-container profile-page">
      <PageHeader
        title="My Profile"
        subtitle="View your account details, update personal info, and manage your password"
      />

      {/* Profile Info Summary Card */}
      <section className="card profile-summary-card">
        <div className="profile-summary-main">
          <Avatar className="profile-avatar">
            {getInitials(user?.name)}
          </Avatar>
          <div className="profile-identity">
            <div className="profile-name-row">
              <h3 className="profile-name">{user?.name || 'User'}</h3>
              <Chip
                label={ROLE_LABELS[user?.role] || user?.role || 'Staff'}
                size="small"
                color={ROLE_CHIP_COLOR[user?.role] || 'default'}
              />
              <StatusBadge
                status={user?.isActive === false ? 'inactive' : 'active'}
              />
            </div>

            <div className="profile-meta-list">
              <span className="profile-meta-item">
                <Mail size={15} />
                <span>{user?.email || '-'}</span>
              </span>
              <span className="profile-meta-item">
                <Phone size={15} />
                <span>{user?.phone || 'No phone number added'}</span>
              </span>
              <span className="profile-meta-item">
                <Shield size={15} />
                <span>Role: {ROLE_LABELS[user?.role] || user?.role || '-'}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Two Sections Side by Side on Desktop */}
      <div className="profile-sections-grid">
        {/* Edit Profile Form */}
        <section className="card profile-form-card">
          <div className="profile-card-header">
            <div className="profile-card-icon">
              <UserIcon size={20} />
            </div>
            <div>
              <h3 className="profile-card-title">Edit Profile</h3>
              <p className="profile-card-subtitle">
                Update your display name and contact phone number
              </p>
            </div>
          </div>

          <Divider className="profile-divider" />

          <form
            onSubmit={handleProfileSubmit(onSaveProfile)}
            className="profile-form"
            noValidate
          >
            <Controller
              name="name"
              control={profileControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Full Name"
                  required
                  fullWidth
                  error={Boolean(profileErrors.name)}
                  helperText={profileErrors.name?.message}
                />
              )}
            />

            <TextField
              label="Email Address"
              value={user?.email || ''}
              disabled
              fullWidth
              helperText="Email address cannot be changed here"
            />

            <Controller
              name="phone"
              control={profileControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Phone Number"
                  placeholder="+94 77 123 4567"
                  fullWidth
                  error={Boolean(profileErrors.phone)}
                  helperText={profileErrors.phone?.message}
                />
              )}
            />

            <div className="profile-form-actions">
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={savingProfile}
                startIcon={
                  savingProfile ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <Save size={17} />
                  )
                }
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="card profile-form-card">
          <div className="profile-card-header">
            <div className="profile-card-icon profile-card-icon--security">
              <KeyRound size={20} />
            </div>
            <div>
              <h3 className="profile-card-title">Change Password</h3>
              <p className="profile-card-subtitle">
                Keep your account secure with a strong password
              </p>
            </div>
          </div>

          <Divider className="profile-divider" />

          <form
            onSubmit={handlePasswordSubmit(onChangePassword)}
            className="profile-form"
            noValidate
          >
            <Controller
              name="currentPassword"
              control={passwordControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Current Password"
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  fullWidth
                  error={Boolean(passwordErrors.currentPassword)}
                  helperText={passwordErrors.currentPassword?.message}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={() =>
                            setShowCurrentPassword((prev) => !prev)
                          }
                          aria-label="Toggle current password visibility"
                        >
                          {showCurrentPassword ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              )}
            />

            <Controller
              name="newPassword"
              control={passwordControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="New Password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  fullWidth
                  error={Boolean(passwordErrors.newPassword)}
                  helperText={
                    passwordErrors.newPassword?.message ||
                    'Minimum 6 characters'
                  }
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label="Toggle new password visibility"
                        >
                          {showNewPassword ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              )}
            />

            <Controller
              name="confirmPassword"
              control={passwordControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  fullWidth
                  error={Boolean(passwordErrors.confirmPassword)}
                  helperText={passwordErrors.confirmPassword?.message}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                          aria-label="Toggle confirm password visibility"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              )}
            />

            <div className="profile-form-actions">
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={savingPassword}
                startIcon={
                  savingPassword ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <KeyRound size={17} />
                  )
                }
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default ProfilePage;

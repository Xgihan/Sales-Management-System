import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ roles }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          width: '100%',
        }}
      >
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(user?.role)) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          p: 3,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 4,
            maxWidth: 440,
            width: '100%',
            textAlign: 'center',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: 'error.light',
              color: 'error.main',
              mb: 2,
            }}
          >
            <ShieldAlert size={28} />
          </Box>
          <Typography variant="h5" gutterBottom>
            Access Denied
          </Typography>
          <Typography variant="body2" sx={{ mb: 3 }}>
            You do not have permission to view this page. Contact an administrator if you believe this is an error.
          </Typography>
          <Button component={Link} to="/dashboard" variant="contained" color="primary">
            Back to Dashboard
          </Button>
        </Paper>
      </Box>
    );
  }

  return <Outlet />;
};

export default PrivateRoute;

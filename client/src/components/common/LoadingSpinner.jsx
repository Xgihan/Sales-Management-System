import { Box, CircularProgress, Typography } from '@mui/material';

const LoadingSpinner = ({
  message,
  size = 40,
  fullPage = false,
  minHeight = '240px',
}) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        width: '100%',
        minHeight: fullPage ? '100vh' : minHeight,
        padding: 3,
      }}
    >
      <CircularProgress size={size} color="primary" />
      {message && (
        <Typography
          variant="body2"
          sx={{
            color: 'var(--text-secondary)',
            fontWeight: 500,
            textAlign: 'center',
          }}
        >
          {message}
        </Typography>
      )}
    </Box>
  );
};

export default LoadingSpinner;

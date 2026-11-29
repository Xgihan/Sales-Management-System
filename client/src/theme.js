import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#5135F5',
      dark: '#4528E8',
      light: '#684DFB',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#68738F',
      dark: '#4C5674',
      light: '#94A3B8',
    },
    success: {
      main: '#10B981',
      light: '#D1FAE5',
    },
    warning: {
      main: '#F59E0B',
      light: '#FEF3C7',
    },
    error: {
      main: '#EF4444',
      light: '#FEE2E2',
    },
    info: {
      main: '#3B82F6',
      light: '#DBEAFE',
    },
    background: {
      default: '#F5F6FF',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#111638',
      secondary: '#68738F',
    },
    divider: '#E8EAF5',
  },
  typography: {
    fontFamily: 'var(--font-family)',
    fontSize: 15,
    h1: { fontWeight: 700, fontSize: 'clamp(2rem, 1.8rem + 0.8vw, 2.5rem)', lineHeight: 1.2, letterSpacing: '-0.03em' },
    h2: { fontWeight: 700, fontSize: 'clamp(1.625rem, 1.48rem + 0.55vw, 2rem)', lineHeight: 1.25, letterSpacing: '-0.025em' },
    h3: { fontWeight: 650, fontSize: 'clamp(1.375rem, 1.28rem + 0.35vw, 1.625rem)', lineHeight: 1.3, letterSpacing: '-0.02em' },
    h4: { fontWeight: 650, fontSize: '1.25rem', lineHeight: 1.35, letterSpacing: '-0.015em' },
    h5: { fontWeight: 600, fontSize: '1.125rem', lineHeight: 1.4, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600, fontSize: '1rem', lineHeight: 1.45 },
    subtitle1: { fontWeight: 500, fontSize: '1rem', lineHeight: 1.55 },
    subtitle2: { fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.5 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { color: 'var(--sp-secondary-text)', fontSize: '0.875rem', lineHeight: 1.55 },
    caption: { fontSize: '0.75rem', lineHeight: 1.5 },
    button: { fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.45 },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 'var(--font-weight-semibold)',
          borderRadius: 'var(--radius-md)',
          padding: '0.55rem clamp(0.8rem, 0.7rem + 0.35vw, 1.25rem)',
          fontSize: 'inherit',
          transition: 'box-shadow 140ms ease, background-color 140ms ease',
        },
        containedPrimary: {
          background: 'var(--sp-gradient-primary)',
          boxShadow: 'none',
          '&:hover': {
            background: 'var(--sp-primary-dark)',
            boxShadow: 'var(--sp-shadow-button-hover)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 'var(--radius-lg)',
          background: 'var(--sp-surface)',
          boxShadow: 'var(--sp-shadow-panel)',
          border: '1px solid var(--sp-border)',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--font-size-sm)',
            backgroundColor: 'var(--sp-surface)',
            transition: 'background-color 180ms ease, box-shadow 180ms ease',
            '&:hover': {
              backgroundColor: 'var(--sp-surface-hover)',
            },
            '&.Mui-focused': {
              backgroundColor: 'var(--sp-surface)',
              boxShadow: 'var(--sp-shadow-focus)',
            },
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          background: 'var(--sp-table-header)',
          color: 'var(--sp-secondary-text)',
          fontSize: 'var(--font-size-xs)',
          textTransform: 'none',
          letterSpacing: '0.015em',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: 'var(--radius-pill)',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 'var(--sp-radius-dialog)',
          background: 'var(--sp-surface)',
          border: '1px solid var(--sp-border)',
          boxShadow: 'var(--sp-shadow-dialog)',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          border: '1px solid var(--sp-border)',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--sp-surface)',
          boxShadow: 'var(--sp-shadow-menu)',
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          borderRadius: 'var(--sp-radius-pagination)',
          '&.Mui-selected': {
            background: 'var(--sp-gradient-primary)',
            color: 'var(--sp-surface)',
            boxShadow: 'none',
          },
        },
      },
    },
  },
});

export default theme;

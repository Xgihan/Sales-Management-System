import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  IconButton,
  InputAdornment,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  Edit,
  Mail,
  Phone,
  Plus,
  Search,
  User,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import useDebounce from '../../hooks/useDebounce';
import customerService from '../../services/customerService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import './CustomerListPage.css';

const CustomerListPage = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await customerService.getCustomers(params);
      const data = res.data?.data || {};
      setCustomers(data.customers || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      toast.error(error?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const formatAddressSummary = (address) => {
    if (!address) return null;
    const parts = [address.city, address.state].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  const columns = [
    {
      id: 'name',
      label: 'Customer',
      minWidth: 200,
      render: (row) => {
        const locationText = formatAddressSummary(row.address);
        return (
          <div className="customer-name-cell">
            <span className="customer-avatar-badge">
              <User size={16} />
            </span>
            <div className="customer-name-meta">
              <span className="customer-name-text">{row.name}</span>
              {locationText && (
                <span className="customer-location-text">{locationText}</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: 'email',
      label: 'Email',
      minWidth: 200,
      render: (row) =>
        row.email ? (
          <span className="customer-contact-item">
            <Mail size={14} className="customer-contact-icon" />
            {row.email}
          </span>
        ) : (
          <span className="customer-empty-val">-</span>
        ),
    },
    {
      id: 'phone',
      label: 'Phone',
      minWidth: 140,
      render: (row) =>
        row.phone ? (
          <span className="customer-contact-item">
            <Phone size={14} className="customer-contact-icon" />
            {row.phone}
          </span>
        ) : (
          <span className="customer-empty-val">-</span>
        ),
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center',
      render: (row) => (
        <StatusBadge status={row.isActive !== false ? 'active' : 'inactive'} />
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="customer-actions"
          onClick={(e) => e.stopPropagation()}
        >
          <Tooltip title="Edit customer & view purchases">
            <IconButton
              size="small"
              color="primary"
              onClick={() => navigate(`/customers/${row._id}/edit`)}
              aria-label={`Edit ${row.name}`}
            >
              <Edit size={17} />
            </IconButton>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div className="customer-list-page page-container">
      <PageHeader
        title="Customers"
        subtitle="Manage customer profiles, contact details, and purchase history."
        actions={
          <Button
            variant="contained"
            color="primary"
            startIcon={<Plus size={18} />}
            onClick={() => navigate('/customers/new')}
          >
            Add Customer
          </Button>
        }
      />

      <div className="customer-toolbar card">
        <div className="customer-search-box">
          <TextField
            fullWidth
            size="small"
            placeholder="Search customers by name, email, or phone..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} className="customer-search-icon" />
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
        rows={customers}
        loading={loading}
        emptyMessage="No customers found"
        emptyDescription={
          searchInput
            ? 'No customers match your search criteria.'
            : 'Add your first customer to track orders and contact information.'
        }
        onRowClick={(row) => navigate(`/customers/${row._id}/edit`)}
        pagination={{
          page,
          totalPages,
          onPageChange: (newPage) => setPage(newPage),
        }}
      />
    </div>
  );
};

export default CustomerListPage;

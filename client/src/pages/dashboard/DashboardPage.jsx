import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  MenuItem,
  Select,
  Skeleton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CircleCheck,
  CreditCard,
  Crown,
  DollarSign,
  Gift,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShoppingCart,
  Users,
  X,
  XCircle,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'react-toastify';
import dashboardService from '../../services/dashboardService';
import saleService from '../../services/saleService';
import productService from '../../services/productService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import './DashboardPage.css';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatChartPeriodLabel = (item, period) => {
  const id = item?._id;
  if (!id) return item?.label || '-';

  if (period === 'monthly') {
    const monthName = MONTH_NAMES[(id.month || 1) - 1] || id.month;
    return `${monthName} ${id.year}`;
  }
  if (period === 'weekly') {
    return `W${id.week} ${id.year}`;
  }
  const monthName = MONTH_NAMES[(id.month || 1) - 1] || id.month;
  return `${monthName} ${id.day}`;
};

const DashboardPage = () => {
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [period, setPeriod] = useState('daily');
  const [chartType, setChartType] = useState('line');

  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);

  const [summary, setSummary] = useState({
    totalRevenue: 0,
    transactionCount: 0,
    productCount: 0,
    customerCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  });
  const [salesChartRaw, setSalesChartRaw] = useState([]);
  const [topProductsRaw, setTopProductsRaw] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);

  const dateParams = useMemo(() => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  }, [startDate, endDate]);

  const fetchDashboardData = useCallback(async () => {
    if (startDate && endDate && startDate > endDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }

    setLoading(true);
    setChartLoading(true);

    try {
      const [summaryRes, chartRes, topProductsRes, salesRes, lowStockRes] =
        await Promise.all([
          dashboardService.getSummary(dateParams),
          dashboardService.getSalesChart({ period, ...dateParams }),
          dashboardService.getTopProducts({ limit: 8, ...dateParams }),
          saleService.getSales({ page: 1, limit: 10, ...dateParams }),
          productService.getLowStock(),
        ]);

      setSummary(summaryRes.data?.data || {});
      setSalesChartRaw(chartRes.data?.data || []);
      setTopProductsRaw(topProductsRes.data?.data || []);
      setRecentSales(salesRes.data?.data?.sales || []);
      setLowStockProducts(lowStockRes.data?.data || []);
    } catch (error) {
      toast.error(error?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  }, [dateParams, period, startDate, endDate]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleClearDates = () => {
    setStartDate('');
    setEndDate('');
  };

  const salesChartData = useMemo(
    () =>
      salesChartRaw.map((item) => ({
        name: formatChartPeriodLabel(item, period),
        revenue: Number(item.netSales ?? item.totalSales ?? 0),
        grossSales: Number(item.totalSales ?? 0),
        orders: Number(item.count ?? 0),
      })),
    [salesChartRaw, period]
  );

  const topProductsData = useMemo(
    () =>
      topProductsRaw.map((item) => ({
        name:
          item.productName && item.productName.length > 16
            ? `${item.productName.slice(0, 16)}...`
            : item.productName || item.sku || 'Product',
        fullName: item.productName || 'Product',
        revenue: Number(item.totalRevenue ?? 0),
        quantity: Number(item.totalQuantity ?? 0),
      })),
    [topProductsRaw]
  );

  const statCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(summary.totalRevenue),
      icon: DollarSign,
      color: 'primary',
      trend: summary.revenueChange,
    },
    {
      label: 'Total Sales',
      value: Number(summary.transactionCount || 0).toLocaleString(),
      icon: ShoppingCart,
      color: 'blue',
      trend: summary.salesChange,
    },
    {
      label: 'Products',
      value: Number(summary.productCount || 0).toLocaleString(),
      icon: Package,
      color: 'blue',
      trend: summary.productChange,
    },
    {
      label: 'Customers',
      value: Number(summary.customerCount || 0).toLocaleString(),
      icon: Users,
      color: 'green',
      trend: summary.customerChange,
    },
    {
      label: 'Low Stock',
      value: Number(summary.lowStockCount || 0).toLocaleString(),
      icon: AlertTriangle,
      color: 'warning',
      trendLabel: Number(summary.lowStockCount || 0) === 0 ? 'All Good!' : 'Needs attention',
    },
    {
      label: 'Out of Stock',
      value: Number(summary.outOfStockCount || 0).toLocaleString(),
      icon: XCircle,
      color: 'red',
      trendLabel: Number(summary.outOfStockCount || 0) === 0 ? 'All Good!' : 'Needs attention',
    },
  ];

  const topProductColors = ['#08ad69', '#13ba78', '#20c582', '#2fc98a', '#45d295', '#57d99e', '#6ee0a9', '#7ce4b1'];

  return (
    <div className="dashboard-page page-container">
      <PageHeader
        title={
          <>
            <span className="dashboard-title-icon" aria-hidden="true">
              <LayoutDashboard size={23} strokeWidth={2} />
            </span>
            <span>Dashboard</span>
          </>
        }
        subtitle="Monitor sales performance, top products, and stock health at a glance."
        actions={
          <div className="dashboard-filters">
            <div className="dashboard-date-group">
              <Calendar size={16} className="dashboard-date-icon" />
              <TextField
                type="date"
                size="small"
                label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                className="dashboard-date-input"
              />
              <TextField
                type="date"
                size="small"
                label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                className="dashboard-date-input"
              />
              {(startDate || endDate) && (
                <Button
                  size="small"
                  variant="text"
                  color="secondary"
                  onClick={handleClearDates}
                  startIcon={<X size={15} />}
                >
                  Clear
                </Button>
              )}
            </div>

            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={fetchDashboardData}
              disabled={loading}
              startIcon={<RefreshCw size={15} />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Stat Cards */}
      <section className="dashboard-stats-grid" aria-label="Key metrics">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div key={`stat-skeleton-${idx}`} className="dashboard-stat-skeleton">
                <div className="dashboard-stat-skeleton-text">
                  <Skeleton variant="text" width="55%" height={20} />
                  <Skeleton variant="text" width="75%" height={36} />
                </div>
                <Skeleton variant="circular" width={48} height={48} />
              </div>
            ))
          : statCards.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <article
                  key={stat.label}
                  className={`dashboard-kpi-card dashboard-kpi-card--${stat.color} ${
                    index === 0 ? 'dashboard-kpi-card--featured' : ''
                  }`}
                >
                  <div className="dashboard-kpi-copy">
                    <div className="dashboard-kpi-label">
                      <span className="dashboard-kpi-icon"><Icon size={18} strokeWidth={2.2} /></span>
                      <span>{stat.label}</span>
                    </div>
                    <strong className="dashboard-kpi-value">{stat.value}</strong>
                    {stat.trendLabel ? (
                      <span className={`dashboard-kpi-footnote ${stat.color === 'warning' || stat.color === 'red' ? 'is-good' : ''}`}>
                        {stat.color === 'warning' || stat.color === 'red' ? <Check size={13} /> : null}
                        {stat.trendLabel}
                      </span>
                    ) : stat.trend !== undefined && stat.trend !== null ? (
                      <span className="dashboard-kpi-footnote">
                        <TrendingUp size={13} /> {stat.trend}% vs last period
                      </span>
                    ) : null}
                  </div>
                  {index === 1 && <div className="dashboard-kpi-bars" aria-hidden="true">{[17, 26, 34, 48, 62].map((height) => <i key={height} style={{ height }} />)}</div>}
                  {index === 2 && <span className="dashboard-kpi-illustration"><Package size={31} /></span>}
                  {index === 3 && <span className="dashboard-kpi-illustration"><Users size={31} /></span>}
                  {(index === 4 || index === 5) && <span className="dashboard-kpi-illustration"><Package size={31} /></span>}
                  {index === 0 && <span className="dashboard-kpi-sparkline" aria-hidden="true" />}
                </article>
              );
            })}
      </section>

      {/* Charts Section */}
      <section className="dashboard-charts-grid" aria-label="Sales analytics">
        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div className="dashboard-card-heading">
              <span className="dashboard-card-heading-icon is-purple"><TrendingUp size={17} /></span>
              <div className="dashboard-card-heading-copy">
                <h3 className="dashboard-card-title">Revenue Trend</h3>
                <p className="dashboard-card-subtitle">Net sales revenue over selected period</p>
              </div>
            </div>

            <div className="dashboard-chart-controls">
              <Select
                size="small"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                aria-label="Chart period"
              >
                <MenuItem value="daily">Daily</MenuItem>
                <MenuItem value="weekly">Weekly</MenuItem>
                <MenuItem value="monthly">Monthly</MenuItem>
              </Select>

              <ToggleButtonGroup
                size="small"
                value={chartType}
                exclusive
                onChange={(_, val) => val && setChartType(val)}
                aria-label="Chart type"
              >
                <ToggleButton value="line">Line</ToggleButton>
                <ToggleButton value="bar">Bar</ToggleButton>
              </ToggleButtonGroup>
            </div>
          </div>

          <div className="dashboard-chart-body">
            {chartLoading ? (
              <Skeleton variant="rectangular" width="100%" height={230} sx={{ borderRadius: 2 }} />
            ) : salesChartData.length === 0 ? (
              <EmptyState
                title="No sales data yet"
                description="No completed sales were found for the selected date range."
              />
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                {chartType === 'line' ? (
                  <AreaChart data={salesChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revenueArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5135F5" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#5135F5" stopOpacity={0.015} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="2 3" stroke="#E8EAF5" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#68738F' }} />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#68738F' }}
                      tickFormatter={formatCurrency}
                    />
                    <Tooltip
                      formatter={(value) => [formatCurrency(value), 'Revenue']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E8EAF5',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.08)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#5135F5"
                      strokeWidth={2.5}
                      fill="url(#revenueArea)"
                      dot={{ r: 3.5, fill: '#5135F5', stroke: '#fff', strokeWidth: 2 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={salesChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="2 3" stroke="#E8EAF5" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#68738F' }} />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#68738F' }}
                      tickFormatter={formatCurrency}
                    />
                    <Tooltip
                      formatter={(value) => [formatCurrency(value), 'Revenue']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E8EAF5',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.08)',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#5135F5" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <div className="dashboard-card-heading">
              <span className="dashboard-card-heading-icon is-green"><Package size={17} /></span>
              <div className="dashboard-card-heading-copy">
                <h3 className="dashboard-card-title">Top Selling Products</h3>
                <p className="dashboard-card-subtitle">Highest revenue generating items</p>
              </div>
            </div>
            <Crown size={20} className="dashboard-chart-crown" aria-hidden="true" />
          </div>

          <div className="dashboard-chart-body">
            {chartLoading ? (
              <Skeleton variant="rectangular" width="100%" height={230} sx={{ borderRadius: 2 }} />
            ) : topProductsData.length === 0 ? (
              <EmptyState
                title="No product sales yet"
                description="Top product rankings will appear once sales are recorded."
              />
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={topProductsData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="2 3" stroke="#E8EAF5" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9, fill: '#68738F' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#68738F' }}
                    tickFormatter={formatCurrency}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'revenue' ? formatCurrency(value) : value,
                      name === 'revenue' ? 'Revenue' : 'Qty Sold',
                    ]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E8EAF5',
                      boxShadow: '0 4px 6px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Bar dataKey="revenue" radius={[5, 5, 0, 0]} maxBarSize={28}>
                    {topProductsData.map((item, index) => (
                      <Cell key={`${item.name}-${index}`} fill={topProductColors[index % topProductColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Section: Recent Transactions & Low Stock Alerts */}
      <section className="dashboard-bottom-grid">
        <div className="dashboard-transactions-section">
          <div className="dashboard-section-header">
            <div className="dashboard-card-heading">
              <span className="dashboard-card-heading-icon is-purple"><ShoppingCart size={17} /></span>
              <div className="dashboard-card-heading-copy">
                <h3 className="dashboard-card-title">Recent Transactions</h3>
                <p className="dashboard-card-subtitle">Latest 10 sales transactions</p>
              </div>
            </div>
            <Button
              size="small"
              variant="text"
              color="primary"
              endIcon={<ArrowRight size={15} />}
              onClick={() => navigate('/sales')}
            >
              View All
            </Button>
          </div>

          <div className="dashboard-transaction-list">
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <div className="dashboard-transaction-row is-loading" key={`transaction-skeleton-${index}`}>
                    <Skeleton variant="circular" width={28} height={28} />
                    <Skeleton variant="text" width="30%" />
                    <Skeleton variant="text" width="20%" />
                    <Skeleton variant="text" width="18%" />
                    <Skeleton variant="rounded" width={58} height={20} />
                  </div>
                ))
              : recentSales.length > 0
                ? recentSales.map((sale) => (
                    <button
                      type="button"
                      className="dashboard-transaction-row"
                      key={sale._id}
                      onClick={() => navigate(`/sales/${sale._id}`)}
                    >
                      <span className="dashboard-transaction-icon"><CreditCard size={16} /></span>
                      <strong className="dashboard-transaction-customer">{sale.customer?.name || 'Walk-in Customer'}</strong>
                      <span className="dashboard-transaction-amount">{formatCurrency(sale.totalAmount)}</span>
                      <span className="dashboard-transaction-date">{formatDate(sale.createdAt)}</span>
                      <span className={`dashboard-transaction-status ${String(sale.saleStatus || '').toLowerCase() === 'completed' ? 'is-completed' : ''}`}>
                        <StatusBadge status={sale.saleStatus} />
                      </span>
                    </button>
                  ))
                : <EmptyState title="No recent transactions" description="Completed sales will appear here." />}
          </div>
        </div>

        <div className="dashboard-card dashboard-alerts-card">
          <div className="dashboard-card-header">
            <div className="dashboard-card-heading">
              <span className="dashboard-card-heading-icon is-warning"><AlertTriangle size={17} /></span>
              <div className="dashboard-card-heading-copy">
                <h3 className="dashboard-card-title">Low Stock Alerts</h3>
                <p className="dashboard-card-subtitle">Products at or below reorder level</p>
              </div>
            </div>
            <Button
              size="small"
              variant="text"
              color="primary"
              endIcon={<ArrowRight size={15} />}
              onClick={() => navigate('/inventory')}
            >
              View All
            </Button>
          </div>

          {loading ? (
            <div className="dashboard-alerts-skeleton">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={`alert-skeleton-${idx}`} className="dashboard-alert-skeleton-row">
                  <Skeleton variant="text" width="60%" height={22} />
                  <Skeleton variant="rounded" width={76} height={24} />
                </div>
              ))}
            </div>
          ) : lowStockProducts.length === 0 ? (
            <div className="dashboard-stock-empty">
              <div className="dashboard-stock-illustration" aria-hidden="true">
                <Gift size={43} strokeWidth={1.5} />
                <span><CircleCheck size={18} fill="currentColor" /></span>
              </div>
              <strong>All stock levels healthy</strong>
              <p>No products are currently below their reorder level.</p>
              <span className="dashboard-stock-check"><Check size={17} /></span>
            </div>
          ) : (
            <ul className="dashboard-alerts-list">
              {lowStockProducts.map((product) => {
                const isOut = Number(product.stockQuantity) === 0;
                return (
                  <li
                    key={product._id}
                    className="dashboard-alert-item"
                    onClick={() => navigate(`/products/${product._id}/edit`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        navigate(`/products/${product._id}/edit`);
                      }
                    }}
                  >
                    <div className="dashboard-alert-info">
                      <span className="dashboard-alert-name">{product.name}</span>
                      <span className="dashboard-alert-meta">
                        SKU: {product.sku} • Reorder at: {product.reorderLevel}
                      </span>
                    </div>
                    <div className="dashboard-alert-status">
                      <span className={`dashboard-alert-qty ${isOut ? 'is-out' : 'is-low'}`}>
                        {product.stockQuantity} left
                      </span>
                      <StatusBadge
                        status={isOut ? 'out_of_stock' : 'low_stock'}
                        label={isOut ? 'Out of Stock' : 'Low Stock'}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;

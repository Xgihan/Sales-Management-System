import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  DollarSign,
  Download,
  Package,
  Percent,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { saveAs } from 'file-saver';
import { toast } from 'react-toastify';
import reportService from '../../services/reportService';
import { formatCurrency } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import './ReportsPage.css';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PIE_COLORS = ['#10B981', '#F59E0B', '#EF4444'];

const formatPeriodLabel = (id, groupBy) => {
  if (!id) return '-';
  if (groupBy === 'monthly') {
    const monthName = MONTH_NAMES[(id.month || 1) - 1] || id.month;
    return `${monthName} ${id.year}`;
  }
  if (groupBy === 'weekly') {
    return `W${id.week} ${id.year}`;
  }
  const monthName = MONTH_NAMES[(id.month || 1) - 1] || id.month;
  return `${monthName} ${id.day}, ${id.year}`;
};

const escapeCsv = (value) => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const downloadCsv = (headers, rows, filename) => {
  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  saveAs(blob, filename);
};

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState(0);

  // Sales Report state
  const [salesStartDate, setSalesStartDate] = useState('');
  const [salesEndDate, setSalesEndDate] = useState('');
  const [groupBy, setGroupBy] = useState('daily');
  const [salesReport, setSalesReport] = useState({ report: [], summary: {} });
  const [salesLoading, setSalesLoading] = useState(true);

  // Inventory Report state
  const [inventoryReport, setInventoryReport] = useState({
    products: [],
    summary: {},
  });
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Profit Report state
  const [profitStartDate, setProfitStartDate] = useState('');
  const [profitEndDate, setProfitEndDate] = useState('');
  const [profitReport, setProfitReport] = useState({ report: [], summary: {} });
  const [profitLoading, setProfitLoading] = useState(false);

  const fetchSalesReport = useCallback(async () => {
    if (salesStartDate && salesEndDate && salesStartDate > salesEndDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }
    setSalesLoading(true);
    try {
      const params = { groupBy };
      if (salesStartDate) params.startDate = salesStartDate;
      if (salesEndDate) params.endDate = salesEndDate;
      const res = await reportService.getSalesReport(params);
      setSalesReport(res.data?.data || { report: [], summary: {} });
    } catch (error) {
      toast.error(error?.message || 'Failed to load sales report.');
    } finally {
      setSalesLoading(false);
    }
  }, [groupBy, salesStartDate, salesEndDate]);

  const fetchInventoryReport = useCallback(async () => {
    setInventoryLoading(true);
    try {
      const res = await reportService.getInventoryReport();
      setInventoryReport(res.data?.data || { products: [], summary: {} });
    } catch (error) {
      toast.error(error?.message || 'Failed to load inventory report.');
    } finally {
      setInventoryLoading(false);
    }
  }, []);

  const fetchProfitReport = useCallback(async () => {
    if (profitStartDate && profitEndDate && profitStartDate > profitEndDate) {
      toast.warning('Start date cannot be after end date.');
      return;
    }
    setProfitLoading(true);
    try {
      const params = {};
      if (profitStartDate) params.startDate = profitStartDate;
      if (profitEndDate) params.endDate = profitEndDate;
      const res = await reportService.getProfitReport(params);
      setProfitReport(res.data?.data || { report: [], summary: {} });
    } catch (error) {
      toast.error(error?.message || 'Failed to load profit report.');
    } finally {
      setProfitLoading(false);
    }
  }, [profitStartDate, profitEndDate]);

  useEffect(() => {
    if (activeTab === 0) fetchSalesReport();
    if (activeTab === 1) fetchInventoryReport();
    if (activeTab === 2) fetchProfitReport();
  }, [activeTab, fetchSalesReport, fetchInventoryReport, fetchProfitReport]);

  const salesChartData = useMemo(
    () =>
      (salesReport.report || []).map((item) => ({
        period: formatPeriodLabel(item._id, groupBy),
        totalSales: Number(item.totalSales ?? 0),
        netRevenue: Number(item.netRevenue ?? 0),
        transactions: Number(item.transactionCount ?? 0),
        totalDiscount: Number(item.totalDiscount ?? 0),
        totalTax: Number(item.totalTax ?? 0),
        totalRefunded: Number(item.totalRefunded ?? 0),
        averageOrderValue: Number(item.averageOrderValue ?? 0),
      })),
    [salesReport.report, groupBy]
  );

  const inventoryPieData = useMemo(() => {
    const s = inventoryReport.summary || {};
    return [
      { name: 'In Stock', value: Number(s.inStock || 0) },
      { name: 'Low Stock', value: Number(s.lowStock || 0) },
      { name: 'Out of Stock', value: Number(s.outOfStock || 0) },
    ].filter((entry) => entry.value > 0);
  }, [inventoryReport.summary]);

  const profitChartData = useMemo(
    () =>
      (profitReport.report || []).map((item) => {
        const monthName =
          MONTH_NAMES[(item._id?.month || 1) - 1] || item._id?.month || '';
        return {
          period: `${monthName} ${item._id?.year || ''}`.trim(),
          revenue: Number(item.totalRevenue ?? 0),
          cost: Number(item.totalCost ?? 0),
          grossProfit: Number(item.grossProfit ?? 0),
          profitMargin: Number(item.profitMargin ?? 0),
          totalQuantity: Number(item.totalQuantity ?? 0),
        };
      }),
    [profitReport.report]
  );

  // CSV Exports
  const handleExportSalesCsv = () => {
    if (salesChartData.length === 0) {
      toast.info('No sales report data to export.');
      return;
    }
    const headers = [
      'Period',
      'Transactions',
      'Gross Sales',
      'Discount',
      'Tax',
      'Refunded',
      'Net Revenue',
      'Avg Order Value',
    ];
    const rows = salesChartData.map((r) => [
      r.period,
      r.transactions,
      r.totalSales.toFixed(2),
      r.totalDiscount.toFixed(2),
      r.totalTax.toFixed(2),
      r.totalRefunded.toFixed(2),
      r.netRevenue.toFixed(2),
      r.averageOrderValue.toFixed(2),
    ]);
    downloadCsv(headers, rows, `sales-report-${groupBy}.csv`);
    toast.success('Sales report exported to CSV.');
  };

  const handleExportInventoryCsv = () => {
    const rowsData = inventoryReport.products || [];
    if (rowsData.length === 0) {
      toast.info('No inventory report data to export.');
      return;
    }
    const headers = [
      'Product Name',
      'SKU',
      'Category',
      'Stock Quantity',
      'Reorder Level',
      'Cost Price',
      'Selling Price',
      'Stock Value',
      'Retail Value',
      'Status',
    ];
    const rows = rowsData.map((p) => [
      p.name,
      p.sku,
      p.category,
      p.stockQuantity,
      p.reorderLevel,
      Number(p.costPrice || 0).toFixed(2),
      Number(p.sellingPrice || 0).toFixed(2),
      Number(p.stockValue || 0).toFixed(2),
      Number(p.retailValue || 0).toFixed(2),
      p.status,
    ]);
    downloadCsv(headers, rows, 'inventory-report.csv');
    toast.success('Inventory report exported to CSV.');
  };

  const handleExportProfitCsv = () => {
    if (profitChartData.length === 0) {
      toast.info('No profit report data to export.');
      return;
    }
    const headers = [
      'Period',
      'Units Sold',
      'Total Revenue',
      'Total Cost',
      'Gross Profit',
      'Profit Margin (%)',
    ];
    const rows = profitChartData.map((r) => [
      r.period,
      r.totalQuantity,
      r.revenue.toFixed(2),
      r.cost.toFixed(2),
      r.grossProfit.toFixed(2),
      r.profitMargin.toFixed(2),
    ]);
    downloadCsv(headers, rows, 'profit-report.csv');
    toast.success('Profit report exported to CSV.');
  };

  const salesColumns = [
    { id: 'period', label: 'Period' },
    { id: 'transactions', label: 'Transactions', align: 'center' },
    {
      id: 'totalSales',
      label: 'Gross Sales',
      align: 'right',
      render: (r) => formatCurrency(r.totalSales),
    },
    {
      id: 'totalDiscount',
      label: 'Discount',
      align: 'right',
      render: (r) => formatCurrency(r.totalDiscount),
    },
    {
      id: 'totalTax',
      label: 'Tax',
      align: 'right',
      render: (r) => formatCurrency(r.totalTax),
    },
    {
      id: 'totalRefunded',
      label: 'Refunded',
      align: 'right',
      render: (r) => formatCurrency(r.totalRefunded),
    },
    {
      id: 'netRevenue',
      label: 'Net Revenue',
      align: 'right',
      render: (r) => <strong>{formatCurrency(r.netRevenue)}</strong>,
    },
    {
      id: 'averageOrderValue',
      label: 'Avg Order',
      align: 'right',
      render: (r) => formatCurrency(r.averageOrderValue),
    },
  ];

  const inventoryColumns = [
    {
      id: 'name',
      label: 'Product',
      minWidth: 180,
      render: (r) => <span className="reports-bold-cell">{r.name}</span>,
    },
    {
      id: 'sku',
      label: 'SKU',
      render: (r) => <span className="reports-sku">{r.sku}</span>,
    },
    { id: 'category', label: 'Category' },
    {
      id: 'stockQuantity',
      label: 'Stock',
      align: 'center',
      render: (r) => {
        const cls =
          r.status === 'Out of Stock'
            ? 'is-out'
            : r.status === 'Low Stock'
            ? 'is-low'
            : 'is-ok';
        return <span className={`reports-stock-pill ${cls}`}>{r.stockQuantity}</span>;
      },
    },
    { id: 'reorderLevel', label: 'Reorder Level', align: 'center' },
    {
      id: 'stockValue',
      label: 'Stock Value',
      align: 'right',
      render: (r) => formatCurrency(r.stockValue),
    },
    {
      id: 'retailValue',
      label: 'Retail Value',
      align: 'right',
      render: (r) => formatCurrency(r.retailValue),
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center',
      render: (r) => {
        const statusKey =
          r.status === 'Out of Stock'
            ? 'out_of_stock'
            : r.status === 'Low Stock'
            ? 'low_stock'
            : 'in_stock';
        return <StatusBadge status={statusKey} label={r.status} />;
      },
    },
  ];

  const profitColumns = [
    { id: 'period', label: 'Month' },
    { id: 'totalQuantity', label: 'Units Sold', align: 'center' },
    {
      id: 'revenue',
      label: 'Revenue',
      align: 'right',
      render: (r) => formatCurrency(r.revenue),
    },
    {
      id: 'cost',
      label: 'Cost',
      align: 'right',
      render: (r) => formatCurrency(r.cost),
    },
    {
      id: 'grossProfit',
      label: 'Gross Profit',
      align: 'right',
      render: (r) => (
        <strong className={r.grossProfit >= 0 ? 'text-success' : 'text-error'}>
          {formatCurrency(r.grossProfit)}
        </strong>
      ),
    },
    {
      id: 'profitMargin',
      label: 'Profit Margin',
      align: 'right',
      render: (r) => `${Number(r.profitMargin || 0).toFixed(2)}%`,
    },
  ];

  return (
    <div className="reports-page page-container">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Analyze sales performance, inventory valuation, and profitability with CSV export."
      />

      <Box className="reports-tabs-wrapper card">
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          aria-label="Report categories"
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="Sales Report" />
          <Tab label="Inventory Report" />
          <Tab label="Profit Report" />
        </Tabs>
      </Box>

      {/* TAB 0: SALES REPORT */}
      {activeTab === 0 && (
        <div className="reports-tab-panel">
          <div className="reports-toolbar card">
            <div className="reports-filters-group">
              <Calendar size={16} className="reports-filter-icon" />
              <TextField
                type="date"
                size="small"
                label="Start Date"
                value={salesStartDate}
                onChange={(e) => setSalesStartDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                type="date"
                size="small"
                label="End Date"
                value={salesEndDate}
                onChange={(e) => setSalesEndDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <FormControl size="small" className="reports-groupby-select">
                <InputLabel id="sales-groupby-label">Group By</InputLabel>
                <Select
                  labelId="sales-groupby-label"
                  label="Group By"
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                >
                  <MenuItem value="daily">Daily</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                </Select>
              </FormControl>
            </div>

            <div className="reports-actions-group">
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<RefreshCw size={15} />}
                onClick={fetchSalesReport}
                disabled={salesLoading}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<Download size={15} />}
                onClick={handleExportSalesCsv}
                disabled={salesLoading}
              >
                Export CSV
              </Button>
            </div>
          </div>

          <div className="reports-stats-grid">
            <StatCard
              label="Gross Sales"
              value={formatCurrency(salesReport.summary?.totalSales)}
              icon={DollarSign}
              color="primary"
            />
            <StatCard
              label="Net Revenue"
              value={formatCurrency(salesReport.summary?.netRevenue)}
              icon={TrendingUp}
              color="success"
            />
            <StatCard
              label="Transactions"
              value={Number(salesReport.summary?.transactionCount || 0).toLocaleString()}
              icon={ShoppingCart}
              color="info"
            />
            <StatCard
              label="Avg Order Value"
              value={formatCurrency(salesReport.summary?.averageOrderValue)}
              icon={BarChart3}
              color="warning"
            />
          </div>

          <div className="reports-chart-card card">
            <h3 className="reports-section-title">Sales Revenue by Period</h3>
            {salesLoading ? (
              <Skeleton variant="rectangular" width="100%" height={320} sx={{ borderRadius: 2 }} />
            ) : salesChartData.length === 0 ? (
              <EmptyState
                title="No sales data"
                description="No transactions matched your selected date range."
              />
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={salesChartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF5" />
                  <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#68738F' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#68738F' }} tickFormatter={formatCurrency} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend />
                  <Bar dataKey="totalSales" name="Gross Sales" fill="#9B8CFF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="netRevenue" name="Net Revenue" fill="#5135F5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <DataTable
            columns={salesColumns}
            rows={salesChartData}
            loading={salesLoading}
            rowKey="period"
            emptyMessage="No sales breakdown available"
          />
        </div>
      )}

      {/* TAB 1: INVENTORY REPORT */}
      {activeTab === 1 && (
        <div className="reports-tab-panel">
          <div className="reports-toolbar card">
            <div className="reports-filters-group">
              <span className="reports-toolbar-label">
                Live valuation &amp; stock distribution across all active products
              </span>
            </div>
            <div className="reports-actions-group">
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<RefreshCw size={15} />}
                onClick={fetchInventoryReport}
                disabled={inventoryLoading}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<Download size={15} />}
                onClick={handleExportInventoryCsv}
                disabled={inventoryLoading}
              >
                Export CSV
              </Button>
            </div>
          </div>

          <div className="reports-stats-grid reports-stats-grid--five">
            <StatCard
              label="Total Products"
              value={Number(inventoryReport.summary?.totalProducts || 0)}
              icon={Package}
              color="primary"
            />
            <StatCard
              label="In Stock"
              value={Number(inventoryReport.summary?.inStock || 0)}
              icon={Package}
              color="success"
            />
            <StatCard
              label="Low Stock"
              value={Number(inventoryReport.summary?.lowStock || 0)}
              icon={AlertTriangle}
              color="warning"
            />
            <StatCard
              label="Out of Stock"
              value={Number(inventoryReport.summary?.outOfStock || 0)}
              icon={XCircle}
              color="error"
            />
            <StatCard
              label="Stock Valuation"
              value={formatCurrency(inventoryReport.summary?.totalStockValue)}
              icon={DollarSign}
              color="info"
            />
          </div>

          <div className="reports-chart-card card">
            <h3 className="reports-section-title">Stock Status Distribution</h3>
            {inventoryLoading ? (
              <Skeleton variant="rectangular" width="100%" height={300} sx={{ borderRadius: 2 }} />
            ) : inventoryPieData.length === 0 ? (
              <EmptyState
                title="No inventory data"
                description="Add active products to view stock distribution."
              />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={inventoryPieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={105}
                    innerRadius={55}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {inventoryPieData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === 'In Stock'
                            ? PIE_COLORS[0]
                            : entry.name === 'Low Stock'
                            ? PIE_COLORS[1]
                            : PIE_COLORS[2] || PIE_COLORS[idx % PIE_COLORS.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <DataTable
            columns={inventoryColumns}
            rows={inventoryReport.products || []}
            loading={inventoryLoading}
            emptyMessage="No products in inventory"
          />
        </div>
      )}

      {/* TAB 2: PROFIT REPORT */}
      {activeTab === 2 && (
        <div className="reports-tab-panel">
          <div className="reports-toolbar card">
            <div className="reports-filters-group">
              <Calendar size={16} className="reports-filter-icon" />
              <TextField
                type="date"
                size="small"
                label="Start Date"
                value={profitStartDate}
                onChange={(e) => setProfitStartDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                type="date"
                size="small"
                label="End Date"
                value={profitEndDate}
                onChange={(e) => setProfitEndDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </div>

            <div className="reports-actions-group">
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<RefreshCw size={15} />}
                onClick={fetchProfitReport}
                disabled={profitLoading}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<Download size={15} />}
                onClick={handleExportProfitCsv}
                disabled={profitLoading}
              >
                Export CSV
              </Button>
            </div>
          </div>

          <div className="reports-stats-grid">
            <StatCard
              label="Total Revenue"
              value={formatCurrency(profitReport.summary?.totalRevenue)}
              icon={DollarSign}
              color="primary"
            />
            <StatCard
              label="Total Cost"
              value={formatCurrency(profitReport.summary?.totalCost)}
              icon={ShoppingCart}
              color="warning"
            />
            <StatCard
              label="Gross Profit"
              value={formatCurrency(profitReport.summary?.grossProfit)}
              icon={TrendingUp}
              color="success"
            />
            <StatCard
              label="Profit Margin"
              value={`${Number(profitReport.summary?.profitMargin || 0).toFixed(2)}%`}
              icon={Percent}
              color="info"
            />
          </div>

          <div className="reports-chart-card card">
            <h3 className="reports-section-title">Revenue vs Cost &amp; Gross Profit</h3>
            {profitLoading ? (
              <Skeleton variant="rectangular" width="100%" height={320} sx={{ borderRadius: 2 }} />
            ) : profitChartData.length === 0 ? (
              <EmptyState
                title="No profit data"
                description="Completed sales in this range will appear here."
              />
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={profitChartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF5" />
                  <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#68738F' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#68738F' }} tickFormatter={formatCurrency} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend />
                  <Bar dataKey="revenue" name="Revenue" fill="#5135F5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="cost" name="Cost" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="grossProfit" name="Gross Profit" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <DataTable
            columns={profitColumns}
            rows={profitChartData}
            loading={profitLoading}
            rowKey="period"
            emptyMessage="No profit breakdown available"
          />
        </div>
      )}
    </div>
  );
};

export default ReportsPage;

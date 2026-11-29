const Sale = require('../models/Sale');
const Product = require('../models/Product');
const { SALE_STATUS } = require('../constants');

/**
 * Generate a detailed sales report.
 */
const getSalesReport = async (filters = {}) => {
  const matchFilter = {};

  // Date range
  if (filters.startDate || filters.endDate) {
    matchFilter.createdAt = {};
    if (filters.startDate) matchFilter.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      matchFilter.createdAt.$lte = end;
    }
  }

  // Sale status filter
  if (filters.saleStatus) {
    matchFilter.saleStatus = filters.saleStatus;
  }

  // Payment method filter
  if (filters.paymentMethod) {
    matchFilter.paymentMethod = filters.paymentMethod;
  }

  // Determine grouping
  const groupBy = filters.groupBy || 'daily';
  let groupId;
  switch (groupBy) {
    case 'weekly':
      groupId = { year: { $isoWeekYear: '$createdAt' }, week: { $isoWeek: '$createdAt' } };
      break;
    case 'monthly':
      groupId = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } };
      break;
    case 'daily':
    default:
      groupId = {
        year: { $year: '$createdAt' },
        month: { $month: '$createdAt' },
        day: { $dayOfMonth: '$createdAt' },
      };
      break;
  }

  const report = await Sale.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: groupId,
        totalSales: { $sum: '$totalAmount' },
        totalDiscount: { $sum: '$discount' },
        totalTax: { $sum: '$taxAmount' },
        totalRefunded: { $sum: '$refundedAmount' },
        netRevenue: { $sum: { $subtract: ['$totalAmount', '$refundedAmount'] } },
        transactionCount: { $sum: 1 },
        averageOrderValue: { $avg: '$totalAmount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.week': 1, '_id.day': 1 } },
  ]);

  // Summary totals
  const [summary] = await Sale.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$totalAmount' },
        totalDiscount: { $sum: '$discount' },
        totalTax: { $sum: '$taxAmount' },
        totalRefunded: { $sum: '$refundedAmount' },
        netRevenue: { $sum: { $subtract: ['$totalAmount', '$refundedAmount'] } },
        transactionCount: { $sum: 1 },
        averageOrderValue: { $avg: '$totalAmount' },
      },
    },
  ]);

  return {
    report,
    summary: summary || {
      totalSales: 0,
      totalDiscount: 0,
      totalTax: 0,
      totalRefunded: 0,
      netRevenue: 0,
      transactionCount: 0,
      averageOrderValue: 0,
    },
  };
};

/**
 * Get inventory report with stock status for all products.
 */
const getInventoryReport = async () => {
  const products = await Product.find({ isActive: true })
    .populate('category', 'name')
    .sort({ stockQuantity: 1 });

  const report = products.map((product) => ({
    _id: product._id,
    name: product.name,
    sku: product.sku,
    category: product.category?.name || 'N/A',
    costPrice: product.costPrice,
    sellingPrice: product.sellingPrice,
    stockQuantity: product.stockQuantity,
    reorderLevel: product.reorderLevel,
    stockValue: parseFloat((product.costPrice * product.stockQuantity).toFixed(2)),
    retailValue: parseFloat((product.sellingPrice * product.stockQuantity).toFixed(2)),
    status:
      product.stockQuantity === 0
        ? 'Out of Stock'
        : product.stockQuantity <= product.reorderLevel
          ? 'Low Stock'
          : 'In Stock',
  }));

  // Summary
  const totalStockValue = report.reduce((sum, p) => sum + p.stockValue, 0);
  const totalRetailValue = report.reduce((sum, p) => sum + p.retailValue, 0);
  const outOfStock = report.filter((p) => p.status === 'Out of Stock').length;
  const lowStock = report.filter((p) => p.status === 'Low Stock').length;
  const inStock = report.filter((p) => p.status === 'In Stock').length;

  return {
    products: report,
    summary: {
      totalProducts: report.length,
      inStock,
      lowStock,
      outOfStock,
      totalStockValue: parseFloat(totalStockValue.toFixed(2)),
      totalRetailValue: parseFloat(totalRetailValue.toFixed(2)),
    },
  };
};

/**
 * Get profit report with revenue vs cost analysis.
 */
const getProfitReport = async (filters = {}) => {
  const matchFilter = {
    saleStatus: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.PARTIALLY_REFUNDED] },
  };

  if (filters.startDate || filters.endDate) {
    matchFilter.createdAt = {};
    if (filters.startDate) matchFilter.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      matchFilter.createdAt.$lte = end;
    }
  }

  // Aggregate profit data
  const profitData = await Sale.aggregate([
    { $match: matchFilter },
    { $unwind: '$items' },
    {
      $group: {
        _id: {
          sale: '$_id',
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        saleRevenue: { $sum: '$items.lineTotal' },
        totalCost: { $sum: { $multiply: ['$items.costPrice', '$items.quantity'] } },
        totalQuantity: { $sum: '$items.quantity' },
        saleDiscount: { $first: '$discount' },
      },
    },
    {
      $group: {
        _id: {
          year: '$_id.year',
          month: '$_id.month',
        },
        totalRevenue: { $sum: { $subtract: ['$saleRevenue', '$saleDiscount'] } },
        totalCost: { $sum: '$totalCost' },
        totalQuantity: { $sum: '$totalQuantity' },
      },
    },
    {
      $addFields: {
        grossProfit: { $subtract: ['$totalRevenue', '$totalCost'] },
        profitMargin: {
          $cond: [
            { $gt: ['$totalRevenue', 0] },
            {
              $multiply: [
                { $divide: [{ $subtract: ['$totalRevenue', '$totalCost'] }, '$totalRevenue'] },
                100,
              ],
            },
            0,
          ],
        },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  // Overall summary
  const [summary] = await Sale.aggregate([
    { $match: matchFilter },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$_id',
        saleRevenue: { $sum: '$items.lineTotal' },
        totalCost: { $sum: { $multiply: ['$items.costPrice', '$items.quantity'] } },
        saleDiscount: { $first: '$discount' },
      },
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: { $subtract: ['$saleRevenue', '$saleDiscount'] } },
        totalCost: { $sum: '$totalCost' },
      },
    },
  ]);

  const totalRevenue = summary ? summary.totalRevenue : 0;
  const totalCost = summary ? summary.totalCost : 0;
  const grossProfit = totalRevenue - totalCost;

  return {
    report: profitData,
    summary: {
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      totalCost: parseFloat(totalCost.toFixed(2)),
      grossProfit: parseFloat(grossProfit.toFixed(2)),
      profitMargin: totalRevenue > 0
        ? parseFloat(((grossProfit / totalRevenue) * 100).toFixed(2))
        : 0,
    },
  };
};

module.exports = {
  getSalesReport,
  getInventoryReport,
  getProfitReport,
};

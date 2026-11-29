const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const User = require('../models/User');
const { SALE_STATUS } = require('../constants');

/**
 * Get dashboard summary with key metrics.
 */
const getSummary = async (dateRange = {}) => {
  const dateFilter = {};
  if (dateRange.startDate) {
    dateFilter.$gte = new Date(dateRange.startDate);
  }
  if (dateRange.endDate) {
    const endDate = new Date(dateRange.endDate);
    endDate.setHours(23, 59, 59, 999);
    dateFilter.$lte = endDate;
  }

  const salesMatch = { saleStatus: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.PARTIALLY_REFUNDED] } };
  if (Object.keys(dateFilter).length > 0) {
    salesMatch.createdAt = dateFilter;
  }

  // Revenue and transaction aggregation
  const [revenueAgg] = await Sale.aggregate([
    { $match: salesMatch },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: { $subtract: ['$totalAmount', '$refundedAmount'] } },
        transactionCount: { $sum: 1 },
        grossSales: { $sum: '$totalAmount' },
      },
    },
  ]);

  // Gross profit calculation: (selling price - cost price) * quantity for all completed sale items
  const [profitAgg] = await Sale.aggregate([
    { $match: salesMatch },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$_id',
        totalCost: { $sum: { $multiply: ['$items.costPrice', '$items.quantity'] } },
        totalSelling: { $sum: '$items.lineTotal' },
        discount: { $first: '$discount' },
      },
    },
    {
      $group: {
        _id: null,
        totalCost: { $sum: '$totalCost' },
        totalSelling: { $sum: '$totalSelling' },
        totalDiscount: { $sum: '$discount' },
      },
    },
  ]);

  const [productCount, customerCount, activeUsers, lowStockCount, outOfStockCount] =
    await Promise.all([
      Product.countDocuments({ isActive: true }),
      Customer.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: true }),
      Product.countDocuments({
        isActive: true,
        $expr: {
          $and: [
            { $lte: ['$stockQuantity', '$reorderLevel'] },
            { $gt: ['$stockQuantity', 0] },
          ],
        },
      }),
      Product.countDocuments({ isActive: true, stockQuantity: 0 }),
    ]);

  return {
    totalRevenue: revenueAgg ? parseFloat(revenueAgg.totalRevenue.toFixed(2)) : 0,
    transactionCount: revenueAgg ? revenueAgg.transactionCount : 0,
    productCount,
    customerCount,
    activeUsers,
    lowStockCount,
    outOfStockCount,
    grossProfit: profitAgg
      ? parseFloat((profitAgg.totalSelling - profitAgg.totalDiscount - profitAgg.totalCost).toFixed(2))
      : 0,
  };
};

/**
 * Get sales data aggregated for chart display.
 */
const getSalesChart = async (period = 'daily', dateRange = {}) => {
  const matchFilter = {
    saleStatus: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.PARTIALLY_REFUNDED] },
  };

  if (dateRange.startDate || dateRange.endDate) {
    matchFilter.createdAt = {};
    if (dateRange.startDate) matchFilter.createdAt.$gte = new Date(dateRange.startDate);
    if (dateRange.endDate) {
      const end = new Date(dateRange.endDate);
      end.setHours(23, 59, 59, 999);
      matchFilter.createdAt.$lte = end;
    }
  }

  let groupId;
  switch (period) {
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

  const data = await Sale.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: groupId,
        totalSales: { $sum: '$totalAmount' },
        netSales: { $sum: { $subtract: ['$totalAmount', '$refundedAmount'] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.week': 1, '_id.day': 1 } },
  ]);

  return data;
};

/**
 * Get top selling products by quantity and revenue.
 */
const getTopProducts = async (limit = 10, dateRange = {}) => {
  const matchFilter = {
    saleStatus: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.PARTIALLY_REFUNDED] },
  };

  if (dateRange.startDate || dateRange.endDate) {
    matchFilter.createdAt = {};
    if (dateRange.startDate) matchFilter.createdAt.$gte = new Date(dateRange.startDate);
    if (dateRange.endDate) {
      const end = new Date(dateRange.endDate);
      end.setHours(23, 59, 59, 999);
      matchFilter.createdAt.$lte = end;
    }
  }

  const topProducts = await Sale.aggregate([
    { $match: matchFilter },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        sku: { $first: '$items.sku' },
        totalQuantity: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.lineTotal' },
      },
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: parseInt(limit, 10) },
  ]);

  return topProducts;
};

module.exports = {
  getSummary,
  getSalesChart,
  getTopProducts,
};

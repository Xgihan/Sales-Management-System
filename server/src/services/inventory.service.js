const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');
const { STOCK_MOVEMENT_TYPES, NOTIFICATION_TYPES, USER_ROLES } = require('../constants');

/**
 * Get inventory (products with stock info), paginated.
 */
const getInventory = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = { isActive: true };

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { sku: { $regex: query.search, $options: 'i' } },
    ];
  }

  if (query.category) {
    filter.category = query.category;
  }

  // Filter low stock
  if (query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stockQuantity', '$reorderLevel'] };
  }

  // Filter out of stock
  if (query.outOfStock === 'true') {
    filter.stockQuantity = 0;
  }

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort({ stockQuantity: 1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, pagination: getMeta(totalItems) };
};

/**
 * Add stock to a product.
 */
const stockIn = async (productId, quantity, reason, userId) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const previousQuantity = product.stockQuantity;
  product.stockQuantity += quantity;
  await product.save();

  // Record stock movement
  await StockMovement.create({
    product: product._id,
    movementType: STOCK_MOVEMENT_TYPES.STOCK_IN,
    quantity,
    previousQuantity,
    newQuantity: product.stockQuantity,
    reason: reason || 'Stock replenishment',
    createdBy: userId,
  });

  return product;
};

/**
 * Adjust stock (can be negative but not below 0).
 */
const adjustStock = async (productId, quantity, reason, userId) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const previousQuantity = product.stockQuantity;
  const newQuantity = previousQuantity + quantity;

  if (newQuantity < 0) {
    throw new ApiError(400, `Cannot adjust stock below 0. Current stock: ${previousQuantity}, adjustment: ${quantity}.`);
  }

  product.stockQuantity = newQuantity;
  await product.save();

  // Record stock movement
  await StockMovement.create({
    product: product._id,
    movementType: STOCK_MOVEMENT_TYPES.MANUAL_ADJUSTMENT,
    quantity,
    previousQuantity,
    newQuantity: product.stockQuantity,
    reason,
    createdBy: userId,
  });

  // Check for low stock notification
  if (product.stockQuantity <= product.reorderLevel) {
    const notificationType = product.stockQuantity === 0
      ? NOTIFICATION_TYPES.OUT_OF_STOCK
      : NOTIFICATION_TYPES.LOW_STOCK;

    await Notification.create({
      title: product.stockQuantity === 0 ? 'Out of Stock' : 'Low Stock Alert',
      message: `${product.name} (${product.sku}) has ${product.stockQuantity} units remaining.`,
      type: notificationType,
      recipientRole: [USER_ROLES.ADMIN, USER_ROLES.MANAGER],
      relatedId: product._id,
    });
  }

  return product;
};

/**
 * Get paginated stock movement history with filters.
 */
const getStockMovements = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  if (query.product) {
    filter.product = query.product;
  }

  if (query.movementType) {
    filter.movementType = query.movementType;
  }

  // Date range filter
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      filter.createdAt.$lte = new Date(query.endDate);
    }
  }

  const [movements, totalItems] = await Promise.all([
    StockMovement.find(filter)
      .populate('product', 'name sku')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockMovement.countDocuments(filter),
  ]);

  return { movements, pagination: getMeta(totalItems) };
};

module.exports = {
  getInventory,
  stockIn,
  adjustStock,
  getStockMovements,
};

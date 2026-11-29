const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');

/**
 * Get paginated list of products with search and filter.
 */
const getProducts = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  // Search by name or SKU
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { sku: { $regex: query.search, $options: 'i' } },
    ];
  }

  // Filter by category
  if (query.category) {
    filter.category = query.category;
  }

  // Filter by active status
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  // Filter by low stock
  if (query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stockQuantity', '$reorderLevel'] };
  }

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, pagination: getMeta(totalItems) };
};

/**
 * Get a single product by ID with category populated.
 */
const getProductById = async (id) => {
  const product = await Product.findById(id).populate('category', 'name');
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  return product;
};

/**
 * Create a new product.
 */
const createProduct = async (data) => {
  // Check for duplicate SKU
  const existingProduct = await Product.findOne({ sku: data.sku });
  if (existingProduct) {
    throw new ApiError(409, `A product with SKU "${data.sku}" already exists.`);
  }

  const product = await Product.create(data);
  return product.populate('category', 'name');
};

/**
 * Update a product.
 */
const updateProduct = async (id, data) => {
  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  // If updating SKU, check for duplicates
  if (data.sku && data.sku !== product.sku) {
    const existingProduct = await Product.findOne({ sku: data.sku });
    if (existingProduct) {
      throw new ApiError(409, `A product with SKU "${data.sku}" already exists.`);
    }
  }

  Object.assign(product, data);
  await product.save();

  return product.populate('category', 'name');
};

/**
 * Toggle product active status.
 */
const toggleProductStatus = async (id) => {
  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  product.isActive = !product.isActive;
  await product.save();

  return product;
};

/**
 * Get products where stock is at or below reorder level.
 */
const getLowStockProducts = async () => {
  const products = await Product.find({
    isActive: true,
    $expr: { $lte: ['$stockQuantity', '$reorderLevel'] },
  })
    .populate('category', 'name')
    .sort({ stockQuantity: 1 });

  return products;
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleProductStatus,
  getLowStockProducts,
};

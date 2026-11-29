const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');

/**
 * Get paginated list of categories with search.
 */
const getCategories = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  // Search by name
  if (query.search) {
    filter.name = { $regex: query.search, $options: 'i' };
  }

  // Filter by active status
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  const [categories, totalItems] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Category.countDocuments(filter),
  ]);

  return { categories, pagination: getMeta(totalItems) };
};

/**
 * Create a new category.
 */
const createCategory = async (data) => {
  const existingCategory = await Category.findOne({
    name: { $regex: new RegExp(`^${data.name}$`, 'i') },
  });
  if (existingCategory) {
    throw new ApiError(409, `Category "${data.name}" already exists.`);
  }

  const category = await Category.create(data);
  return category;
};

/**
 * Update a category.
 */
const updateCategory = async (id, data) => {
  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  // Check for duplicate name if name is being changed
  if (data.name && data.name.toLowerCase() !== category.name.toLowerCase()) {
    const existingCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${data.name}$`, 'i') },
    });
    if (existingCategory) {
      throw new ApiError(409, `Category "${data.name}" already exists.`);
    }
  }

  Object.assign(category, data);
  await category.save();

  return category;
};

/**
 * Toggle category active status.
 */
const toggleCategoryStatus = async (id) => {
  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  category.isActive = !category.isActive;
  await category.save();

  return category;
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
};

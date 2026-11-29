const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');

/**
 * Get paginated list of users with search and filter.
 */
const getUsers = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  // Search by name or email
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
    ];
  }

  // Filter by role
  if (query.role) {
    filter.role = query.role;
  }

  // Filter by active status
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  const [users, totalItems] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return { users, pagination: getMeta(totalItems) };
};

/**
 * Get a single user by ID.
 */
const getUserById = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
};

/**
 * Create a new user.
 */
const createUser = async (data) => {
  // Check for duplicate email
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const user = await User.create(data);
  return user;
};

/**
 * Update a user (never updates password through this method).
 */
const updateUser = async (id, data) => {
  // Remove password if someone tries to pass it
  delete data.password;

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // If updating email, check for duplicates
  if (data.email && data.email !== user.email) {
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new ApiError(409, 'A user with this email already exists.');
    }
  }

  Object.assign(user, data);
  await user.save();

  return user;
};

/**
 * Toggle user active status.
 */
const toggleUserStatus = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.isActive = !user.isActive;
  await user.save();

  return user;
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  toggleUserStatus,
};

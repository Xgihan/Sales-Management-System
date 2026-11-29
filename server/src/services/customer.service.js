const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');

/**
 * Get paginated list of customers with search.
 */
const getCustomers = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  // Search by name, email, or phone
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { phone: { $regex: query.search, $options: 'i' } },
    ];
  }

  // Filter by active status
  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  const [customers, totalItems] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Customer.countDocuments(filter),
  ]);

  return { customers, pagination: getMeta(totalItems) };
};

/**
 * Get a single customer by ID.
 */
const getCustomerById = async (id) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }
  return customer;
};

/**
 * Create a new customer.
 */
const createCustomer = async (data) => {
  const customer = await Customer.create(data);
  return customer;
};

/**
 * Update a customer.
 */
const updateCustomer = async (id, data) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  Object.assign(customer, data);
  await customer.save();

  return customer;
};

/**
 * Get purchase history for a customer.
 */
const getCustomerPurchases = async (customerId, query) => {
  const { page, limit, skip, getMeta } = paginate(query);

  // Verify customer exists
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }

  const filter = { customer: customerId };

  const [sales, totalItems] = await Promise.all([
    Sale.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Sale.countDocuments(filter),
  ]);

  return { sales, pagination: getMeta(totalItems) };
};

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  getCustomerPurchases,
};

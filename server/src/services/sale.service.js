const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const Notification = require('../models/Notification');
const Settings = require('../models/Settings');
const ApiError = require('../utils/ApiError');
const paginate = require('../utils/pagination');
const generateInvoiceNumber = require('../utils/generateInvoiceNumber');
const auditLogService = require('./auditLog.service');
const {
  SALE_STATUS,
  PAYMENT_STATUS,
  STOCK_MOVEMENT_TYPES,
  NOTIFICATION_TYPES,
  USER_ROLES,
  AUDIT_MODULES,
} = require('../constants');

/**
 * Create a new sale with transaction support.
 */
const createSale = async (data, userId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Get settings for tax calculation
    const settings = await Settings.findOne().session(session);
    if (!settings) {
      throw new ApiError(500, 'System settings not found. Please run seed first.');
    }

    const saleItems = [];
    let subtotal = 0;

    // Validate all products, check stock, and build sale items
    for (const item of data.items) {
      const product = await Product.findById(item.product).session(session);

      if (!product) {
        throw new ApiError(404, `Product with ID ${item.product} not found.`);
      }
      if (!product.isActive) {
        throw new ApiError(400, `Product "${product.name}" is inactive and cannot be sold.`);
      }
      if (product.stockQuantity < item.quantity) {
        throw new ApiError(400, `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}, Requested: ${item.quantity}.`);
      }

      // Calculate line-level discount amount
      const itemDiscount = item.discount || 0;
      const lineTotal = parseFloat(((product.sellingPrice * item.quantity) - itemDiscount).toFixed(2));

      if (lineTotal < 0) {
        throw new ApiError(400, `Line discount for "${product.name}" exceeds line total.`);
      }

      // Snapshot product details into the sale item
      saleItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.sellingPrice,
        costPrice: product.costPrice,
        quantity: item.quantity,
        discount: itemDiscount,
        lineTotal,
      });

      subtotal += lineTotal;
    }

    // Apply overall discount
    const overallDiscount = data.discount || 0;
    if (overallDiscount > subtotal) {
      throw new ApiError(400, 'Overall discount cannot exceed subtotal.');
    }

    // Validate discount percentage against settings max
    const discountPercent = subtotal > 0 ? (overallDiscount / subtotal) * 100 : 0;
    if (discountPercent > settings.maxDiscountPercent) {
      throw new ApiError(400, `Discount cannot exceed ${settings.maxDiscountPercent}% of subtotal.`);
    }

    const afterDiscount = parseFloat((subtotal - overallDiscount).toFixed(2));

    // Tax calculation
    const taxRate = settings.taxEnabled ? settings.taxRate : 0;
    const taxAmount = parseFloat(((afterDiscount * taxRate) / 100).toFixed(2));
    const totalAmount = parseFloat((afterDiscount + taxAmount).toFixed(2));

    // Generate invoice number atomically
    const invoiceNumber = await generateInvoiceNumber();

    // Create sale document
    const [sale] = await Sale.create(
      [
        {
          invoiceNumber,
          customer: data.customer || null,
          items: saleItems,
          subtotal: parseFloat(subtotal.toFixed(2)),
          discount: overallDiscount,
          taxRate,
          taxAmount,
          totalAmount,
          paymentMethod: data.paymentMethod,
          paymentStatus: PAYMENT_STATUS.PAID,
          saleStatus: SALE_STATUS.COMPLETED,
          notes: data.notes,
          createdBy: userId,
        },
      ],
      { session }
    );

    // Deduct stock and create movement records
    for (const item of saleItems) {
      const product = await Product.findById(item.product).session(session);
      const previousQuantity = product.stockQuantity;
      product.stockQuantity -= item.quantity;
      await product.save({ session });

      await StockMovement.create(
        [
          {
            product: product._id,
            movementType: STOCK_MOVEMENT_TYPES.SALE_DEDUCTION,
            quantity: -item.quantity,
            previousQuantity,
            newQuantity: product.stockQuantity,
            reason: `Sale ${invoiceNumber}`,
            referenceId: sale._id,
            createdBy: userId,
          },
        ],
        { session }
      );

      // Create notification if product goes low-stock or out-of-stock
      if (product.stockQuantity <= product.reorderLevel) {
        const isOutOfStock = product.stockQuantity === 0;
        await Notification.create(
          [
            {
              title: isOutOfStock ? 'Out of Stock' : 'Low Stock Alert',
              message: `${product.name} (${product.sku}) has ${product.stockQuantity} units remaining after sale ${invoiceNumber}.`,
              type: isOutOfStock ? NOTIFICATION_TYPES.OUT_OF_STOCK : NOTIFICATION_TYPES.LOW_STOCK,
              recipientRole: [USER_ROLES.ADMIN, USER_ROLES.MANAGER],
              relatedId: product._id,
            },
          ],
          { session }
        );
      }
    }

    // Commit transaction
    await session.commitTransaction();

    // Audit log (outside transaction since sale is committed)
    await auditLogService.createLog({
      user: userId,
      action: 'CREATE',
      module: AUDIT_MODULES.SALE,
      description: `Sale ${invoiceNumber} created. Total: ${totalAmount}`,
      recordId: sale._id,
    });

    // Populate and return the sale
    const populatedSale = await Sale.findById(sale._id)
      .populate('customer', 'name email phone')
      .populate('createdBy', 'name email');

    return populatedSale;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Get paginated list of sales with filters.
 */
const getSales = async (query) => {
  const { page, limit, skip, getMeta } = paginate(query);
  const filter = {};

  // Filter by date range
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const endDate = new Date(query.endDate);
      endDate.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endDate;
    }
  }

  // Filter by status
  if (query.saleStatus) {
    filter.saleStatus = query.saleStatus;
  }

  // Filter by payment method
  if (query.paymentMethod) {
    filter.paymentMethod = query.paymentMethod;
  }

  // Search by invoice number
  if (query.search) {
    filter.invoiceNumber = { $regex: query.search, $options: 'i' };
  }

  // Filter by customer
  if (query.customer) {
    filter.customer = query.customer;
  }

  const [sales, totalItems] = await Promise.all([
    Sale.find(filter)
      .populate('customer', 'name email phone')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Sale.countDocuments(filter),
  ]);

  return { sales, pagination: getMeta(totalItems) };
};

/**
 * Get a single sale by ID with full details.
 */
const getSaleById = async (id) => {
  const sale = await Sale.findById(id)
    .populate('customer', 'name email phone address')
    .populate('createdBy', 'name email');

  if (!sale) {
    throw new ApiError(404, 'Sale not found.');
  }

  return sale;
};

/**
 * Cancel a sale with transaction support.
 */
const cancelSale = async (id, reason, userId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const sale = await Sale.findById(id).session(session);

    if (!sale) {
      throw new ApiError(404, 'Sale not found.');
    }

    if (sale.saleStatus !== SALE_STATUS.COMPLETED) {
      throw new ApiError(400, `Cannot cancel a sale with status "${sale.saleStatus}".`);
    }

    // Update sale status
    sale.saleStatus = SALE_STATUS.CANCELLED;
    sale.paymentStatus = PAYMENT_STATUS.REFUNDED;
    sale.refundedAmount = sale.totalAmount;
    sale.notes = sale.notes
      ? `${sale.notes}\nCancellation reason: ${reason}`
      : `Cancellation reason: ${reason}`;
    await sale.save({ session });

    // Restore stock for each item
    for (const item of sale.items) {
      const product = await Product.findById(item.product).session(session);
      if (product) {
        const previousQuantity = product.stockQuantity;
        product.stockQuantity += item.quantity;
        await product.save({ session });

        await StockMovement.create(
          [
            {
              product: product._id,
              movementType: STOCK_MOVEMENT_TYPES.SALE_CANCELLATION,
              quantity: item.quantity,
              previousQuantity,
              newQuantity: product.stockQuantity,
              reason: `Sale ${sale.invoiceNumber} cancelled: ${reason}`,
              referenceId: sale._id,
              createdBy: userId,
            },
          ],
          { session }
        );
      }
    }

    await session.commitTransaction();

    // Audit log
    await auditLogService.createLog({
      user: userId,
      action: 'CANCEL',
      module: AUDIT_MODULES.SALE,
      description: `Sale ${sale.invoiceNumber} cancelled. Reason: ${reason}`,
      recordId: sale._id,
    });

    return sale;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Get invoice details for a sale.
 */
const getInvoice = async (id) => {
  const sale = await Sale.findById(id)
    .populate('customer', 'name email phone address')
    .populate('createdBy', 'name email');

  if (!sale) {
    throw new ApiError(404, 'Sale not found.');
  }

  // Also fetch business settings for invoice header
  const settings = await Settings.findOne();

  return {
    sale,
    business: settings
      ? {
          businessName: settings.businessName,
          businessAddress: settings.businessAddress,
          businessPhone: settings.businessPhone,
          businessEmail: settings.businessEmail,
          logo: settings.logo,
          currency: settings.currency,
        }
      : null,
  };
};

module.exports = {
  createSale,
  getSales,
  getSaleById,
  cancelSale,
  getInvoice,
};

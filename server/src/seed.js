const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Customer = require('./models/Customer');
const Sale = require('./models/Sale');
const Settings = require('./models/Settings');
const StockMovement = require('./models/StockMovement');
const {
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  SALE_STATUS,
  STOCK_MOVEMENT_TYPES,
} = require('./constants');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sales_management';

const legacyProductSkus = [
  'ELEC-001', 'ELEC-002', 'ELEC-003', 'ELEC-004', 'ELEC-005',
  'CLTH-001', 'CLTH-002', 'CLTH-003',
  'FOOD-001', 'FOOD-002', 'FOOD-003',
  'ACCS-001', 'ACCS-002', 'ACCS-003',
  'HOME-001', 'HOME-002', 'HOME-003',
];
const legacyCustomerEmails = [
  'nuwan@email.com',
  'sanduni@email.com',
  'kasun@email.com',
  'dilini@email.com',
  'tharanga@email.com',
  'amaya@email.com',
  'roshan@email.com',
  'ishani@email.com',
];
const legacyCategoryNames = [
  'Electronics',
  'Clothing',
  'Food & Beverages',
  'Accessories',
  'Home & Garden',
];

const cleanLegacySampleData = async () => {
  let removedProducts = 0;
  let removedCustomers = 0;
  let removedCategories = 0;
  const legacyProducts = await Product.find({ sku: { $in: legacyProductSkus } }).select('_id');

  for (const product of legacyProducts) {
    const referencedBySale = await Sale.exists({ 'items.product': product._id });
    const hasInventoryHistory = await StockMovement.exists({ product: product._id });
    if (referencedBySale || hasInventoryHistory) continue;

    await Product.deleteOne({ _id: product._id });
    removedProducts += 1;
  }

  const legacyCustomers = await Customer.find({ email: { $in: legacyCustomerEmails } }).select('_id');
  for (const customer of legacyCustomers) {
    const referencedBySale = await Sale.exists({ customer: customer._id });
    if (referencedBySale) continue;

    await Customer.deleteOne({ _id: customer._id });
    removedCustomers += 1;
  }

  const legacyCategories = await Category.find({ name: { $in: legacyCategoryNames } });
  for (const category of legacyCategories) {
    const stillInUse = await Product.exists({ category: category._id });
    if (stillInUse) continue;

    await Category.deleteOne({ _id: category._id });
    removedCategories += 1;
  }

  return { removedProducts, removedCustomers, removedCategories };
};

const ensureSampleUser = async (data) => {
  const user = await User.findOne({ email: data.email });
  return user || User.create(data);
};

const ensureSampleCategory = async (data) => {
  const category = await Category.findOne({ name: data.name });
  return category || Category.create(data);
};

const ensureSampleProduct = async (data, seededBy) => {
  const product = await Product.findOne({ sku: data.sku }) || await Product.create(data);
  const openingMovement = await StockMovement.exists({
    product: product._id,
    movementType: STOCK_MOVEMENT_TYPES.STOCK_IN,
    reason: 'Sample opening stock',
  });
  if (openingMovement) return product;

  await StockMovement.create({
    product: product._id,
    movementType: STOCK_MOVEMENT_TYPES.STOCK_IN,
    quantity: product.stockQuantity,
    previousQuantity: 0,
    newQuantity: product.stockQuantity,
    reason: 'Sample opening stock',
    createdBy: seededBy,
  });
  return product;
};

const ensureSampleCustomer = async (data) => {
  const customer = await Customer.findOne({ email: data.email });
  return customer || Customer.create(data);
};

const ensureSampleSale = async (data) => {
  const sale = await Sale.findOne({ invoiceNumber: data.invoiceNumber });
  return sale || Sale.create(data);
};

const seed = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.');

    const cleanup = await cleanLegacySampleData();
    console.log(
      `Removed legacy sample records: ${cleanup.removedProducts} products, ` +
      `${cleanup.removedCustomers} customers, ${cleanup.removedCategories} categories.`
    );

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({
        businessName: 'Sales Pro Management',
        businessAddress: '123 Business Street, Colombo 03, Sri Lanka',
        businessPhone: '+94 11 234 5678',
        businessEmail: 'info@salespro.lk',
        currency: 'LKR',
        taxEnabled: true,
        taxRate: 8,
        invoicePrefix: 'INV',
        nextInvoiceNumber: 1,
        lowStockThreshold: 10,
        maxDiscountPercent: 50,
      });
    } else if (settings.currency !== 'LKR') {
      settings.currency = 'LKR';
      await settings.save();
    }

    const admin = await ensureSampleUser({
      name: 'System Admin',
      email: 'admin@salesms.com',
      password: 'Admin@123',
      role: 'admin',
      phone: '+94 77 123 4567',
      isActive: true,
    });
    await ensureSampleUser({
      name: 'Store Manager',
      email: 'manager@salesms.com',
      password: 'Manager@123',
      role: 'manager',
      phone: '+94 77 234 5678',
      isActive: true,
    });
    const salesStaff = await ensureSampleUser({
      name: 'Sales Associate',
      email: 'sales@salesms.com',
      password: 'Sales@123',
      role: 'sales_staff',
      phone: '+94 77 345 6789',
      isActive: true,
    });

    const categoryData = [
      { name: 'Rice & Grains', description: 'Rice, flour, and other grain products' },
      { name: 'Pantry Staples', description: 'Everyday cooking and pantry essentials' },
      { name: 'Spices & Condiments', description: 'Sri Lankan spices, seasonings, and condiments' },
      { name: 'Snacks & Beverages', description: 'Tea, biscuits, and convenient snacks' },
    ];
    const categories = {};
    for (const data of categoryData) {
      categories[data.name] = await ensureSampleCategory({ ...data, isActive: true });
    }

    const productData = [
      { name: 'Samba Rice 1kg', sku: 'GROC-LK-001', category: 'Rice & Grains', costPrice: 330, sellingPrice: 390, stockQuantity: 90, reorderLevel: 20 },
      { name: 'Nadu Rice 1kg', sku: 'GROC-LK-002', category: 'Rice & Grains', costPrice: 300, sellingPrice: 360, stockQuantity: 110, reorderLevel: 25 },
      { name: 'Red Raw Rice 1kg', sku: 'GROC-LK-003', category: 'Rice & Grains', costPrice: 310, sellingPrice: 370, stockQuantity: 75, reorderLevel: 20 },
      { name: 'White Raw Rice 1kg', sku: 'GROC-LK-004', category: 'Rice & Grains', costPrice: 290, sellingPrice: 350, stockQuantity: 80, reorderLevel: 20 },
      { name: 'Wheat Flour 1kg', sku: 'GROC-LK-005', category: 'Rice & Grains', costPrice: 230, sellingPrice: 280, stockQuantity: 65, reorderLevel: 15 },
      { name: 'Red Lentils (Dhal) 1kg', sku: 'GROC-LK-006', category: 'Pantry Staples', costPrice: 450, sellingPrice: 520, stockQuantity: 60, reorderLevel: 15 },
      { name: 'White Sugar 1kg', sku: 'GROC-LK-007', category: 'Pantry Staples', costPrice: 270, sellingPrice: 320, stockQuantity: 100, reorderLevel: 25 },
      { name: 'Iodized Table Salt 1kg', sku: 'GROC-LK-008', category: 'Pantry Staples', costPrice: 110, sellingPrice: 150, stockQuantity: 85, reorderLevel: 20 },
      { name: 'Coconut Oil 1L', sku: 'GROC-LK-009', category: 'Pantry Staples', costPrice: 1050, sellingPrice: 1250, stockQuantity: 35, reorderLevel: 10 },
      { name: 'Coconut Milk 400ml', sku: 'GROC-LK-010', category: 'Pantry Staples', costPrice: 270, sellingPrice: 340, stockQuantity: 55, reorderLevel: 12 },
      { name: 'Chickpeas 500g', sku: 'GROC-LK-011', category: 'Pantry Staples', costPrice: 520, sellingPrice: 620, stockQuantity: 40, reorderLevel: 10 },
      { name: 'Ceylon Cinnamon Sticks 50g', sku: 'GROC-LK-012', category: 'Spices & Condiments', costPrice: 360, sellingPrice: 450, stockQuantity: 28, reorderLevel: 8 },
      { name: 'Roasted Curry Powder 100g', sku: 'GROC-LK-013', category: 'Spices & Condiments', costPrice: 190, sellingPrice: 250, stockQuantity: 45, reorderLevel: 10 },
      { name: 'Chilli Powder 100g', sku: 'GROC-LK-014', category: 'Spices & Condiments', costPrice: 220, sellingPrice: 290, stockQuantity: 38, reorderLevel: 10 },
      { name: 'Turmeric Powder 100g', sku: 'GROC-LK-015', category: 'Spices & Condiments', costPrice: 180, sellingPrice: 240, stockQuantity: 32, reorderLevel: 8 },
      { name: 'Ceylon Black Tea 100g', sku: 'GROC-LK-016', category: 'Snacks & Beverages', costPrice: 390, sellingPrice: 480, stockQuantity: 50, reorderLevel: 12 },
      { name: 'Cream Cracker Biscuits 200g', sku: 'GROC-LK-017', category: 'Snacks & Beverages', costPrice: 220, sellingPrice: 300, stockQuantity: 70, reorderLevel: 15 },
      { name: 'Instant Noodles 400g', sku: 'GROC-LK-018', category: 'Snacks & Beverages', costPrice: 210, sellingPrice: 280, stockQuantity: 55, reorderLevel: 12 },
      { name: 'Canned Mackerel 425g', sku: 'GROC-LK-019', category: 'Pantry Staples', costPrice: 690, sellingPrice: 820, stockQuantity: 24, reorderLevel: 8 },
      { name: 'Dried Sprats 200g', sku: 'GROC-LK-020', category: 'Pantry Staples', costPrice: 540, sellingPrice: 680, stockQuantity: 18, reorderLevel: 6 },
    ];
    const products = {};
    for (const data of productData) {
      const { category, ...product } = data;
      products[product.sku] = await ensureSampleProduct({
        ...product,
        description: `Sri Lankan grocery sample product: ${product.name}`,
        category: categories[category]._id,
        isActive: true,
      }, admin._id);
    }

    const customerData = [
      { name: 'Nuwan Perera', email: 'nuwan.perera@example.lk', phone: '+94 71 111 2222', city: 'Colombo', street: '45 Galle Road', zipCode: '00300' },
      { name: 'Sanduni Fernando', email: 'sanduni.fernando@example.lk', phone: '+94 71 333 4444', city: 'Kandy', street: '12 Kandy Road', zipCode: '20000' },
      { name: 'Kasun Silva', email: 'kasun.silva@example.lk', phone: '+94 71 555 6666', city: 'Galle', street: '78 Main Street', zipCode: '80000' },
      { name: 'Dilini Jayawardena', email: 'dilini.jayawardena@example.lk', phone: '+94 71 777 8888', city: 'Negombo', street: '23 Temple Road', zipCode: '11500' },
      { name: 'Tharanga Mendis', email: 'tharanga.mendis@example.lk', phone: '+94 71 999 0000', city: 'Nuwara Eliya', street: '56 Lake View', zipCode: '22200' },
      { name: 'Amaya Rajapaksa', email: 'amaya.rajapaksa@example.lk', phone: '+94 76 111 3333', city: 'Matara', street: '89 Beach Road', zipCode: '81000' },
      { name: 'Roshan Wijesinghe', email: 'roshan.wijesinghe@example.lk', phone: '+94 76 444 5555', city: 'Ratnapura', street: '34 Hill Street', zipCode: '70000' },
      { name: 'Ishani De Silva', email: 'ishani.desilva@example.lk', phone: '+94 76 666 7777', city: 'Kurunegala', street: '67 Park Avenue', zipCode: '60000' },
    ];
    const customers = [];
    for (const data of customerData) {
      const { city, street, zipCode, ...customer } = data;
      customers.push(await ensureSampleCustomer({
        ...customer,
        address: { street, city, state: 'Sri Lanka', zipCode },
        isActive: true,
      }));
    }

    const sampleSales = [
      {
        invoiceNumber: 'SAMPLE-LK-0001',
        customer: customers[0]._id,
        paymentMethod: PAYMENT_METHODS.CASH,
        items: [['GROC-LK-001', 2], ['GROC-LK-006', 1], ['GROC-LK-016', 1], ['GROC-LK-017', 2]],
      },
      {
        invoiceNumber: 'SAMPLE-LK-0002',
        customer: customers[1]._id,
        paymentMethod: PAYMENT_METHODS.CARD,
        items: [['GROC-LK-009', 1], ['GROC-LK-010', 2], ['GROC-LK-019', 1]],
      },
      {
        invoiceNumber: 'SAMPLE-LK-0003',
        customer: customers[2]._id,
        paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
        items: [['GROC-LK-005', 1], ['GROC-LK-011', 1], ['GROC-LK-018', 2], ['GROC-LK-007', 1]],
      },
      {
        invoiceNumber: 'SAMPLE-LK-0004',
        customer: customers[3]._id,
        paymentMethod: PAYMENT_METHODS.CASH,
        items: [['GROC-LK-003', 2], ['GROC-LK-012', 1], ['GROC-LK-013', 2], ['GROC-LK-014', 1], ['GROC-LK-015', 1]],
      },
    ];

    for (const [index, sampleSale] of sampleSales.entries()) {
      const items = sampleSale.items.map(([sku, quantity]) => {
        const product = products[sku];
        const lineTotal = Number((product.sellingPrice * quantity).toFixed(2));
        return {
          product: product._id,
          productName: product.name,
          sku: product.sku,
          unitPrice: product.sellingPrice,
          costPrice: product.costPrice,
          quantity,
          discount: 0,
          lineTotal,
        };
      });
      const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
      const taxRate = settings.taxEnabled ? settings.taxRate : 0;
      const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
      const createdAt = new Date(Date.now() - ((index + 1) * 24 * 60 * 60 * 1000));

      await ensureSampleSale({
        invoiceNumber: sampleSale.invoiceNumber,
        customer: sampleSale.customer,
        items,
        subtotal,
        discount: 0,
        taxRate,
        taxAmount,
        totalAmount: Number((subtotal + taxAmount).toFixed(2)),
        paymentMethod: sampleSale.paymentMethod,
        paymentStatus: PAYMENT_STATUS.PAID,
        saleStatus: SALE_STATUS.COMPLETED,
        createdBy: salesStaff._id,
        notes: 'Sample sales history',
        createdAt,
        updatedAt: createdAt,
      });
    }

    console.log('Sample data is ready.');
    console.log('Created or retained: 3 users, 4 categories, 20 grocery products, 8 customers, and 4 sample sales.');
    console.log('Existing user accounts and non-currency system settings were preserved.');
    console.log('Sample logins (created only when missing): admin@salesms.com / Admin@123, manager@salesms.com / Manager@123, sales@salesms.com / Sales@123');
  } catch (error) {
    console.error('Seed Error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();

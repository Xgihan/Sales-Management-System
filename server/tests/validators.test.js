const test = require('node:test');
const assert = require('node:assert/strict');
const { createProductSchema, updateProductSchema } = require('../src/validators/product.validator');
const { stockInSchema, adjustStockSchema } = require('../src/validators/inventory.validator');
const { createSaleSchema } = require('../src/validators/sale.validator');

test('Product & Inventory Validators', async (t) => {
  await t.test('createProductSchema validates SKU and positive prices', () => {
    const validProduct = {
      name: 'Test Product',
      sku: 'TEST-001',
      category: '507f1f77bcf86cd799439011',
      costPrice: 50,
      sellingPrice: 100,
      stockQuantity: 20,
      reorderLevel: 5,
    };
    const parsed = createProductSchema.parse(validProduct);
    assert.equal(parsed.sku, 'TEST-001');
    assert.equal(parsed.sellingPrice, 100);
  });

  await t.test('createProductSchema fails on non-positive selling price', () => {
    const invalidProduct = {
      name: 'Bad Product',
      sku: 'TEST-002',
      category: '507f1f77bcf86cd799439011',
      costPrice: 50,
      sellingPrice: 0,
    };
    assert.throws(() => createProductSchema.parse(invalidProduct));
  });

  await t.test('product schemas coerce numeric multipart form values', () => {
    const formDataProduct = {
      name: 'Form Data Product',
      sku: 'FORM-001',
      category: '507f1f77bcf86cd799439011',
      costPrice: '50',
      sellingPrice: '100',
      stockQuantity: '20',
      reorderLevel: '5',
    };
    const createdProduct = createProductSchema.parse(formDataProduct);
    assert.equal(createdProduct.costPrice, 50);
    assert.equal(createdProduct.sellingPrice, 100);
    assert.equal(createdProduct.stockQuantity, 20);
    assert.equal(createdProduct.reorderLevel, 5);

    const updatedProduct = updateProductSchema.parse({
      costPrice: '75',
      sellingPrice: '125',
      reorderLevel: '8',
    });
    assert.equal(updatedProduct.costPrice, 75);
    assert.equal(updatedProduct.sellingPrice, 125);
    assert.equal(updatedProduct.reorderLevel, 8);
  });

  await t.test('stockInSchema validates positive integer quantity', () => {
    const valid = { productId: '507f1f77bcf86cd799439011', quantity: 25, reason: 'Restock' };
    const parsed = stockInSchema.parse(valid);
    assert.equal(parsed.quantity, 25);

    assert.throws(() => stockInSchema.parse({ productId: '123', quantity: -5 }));
  });

  await t.test('adjustStockSchema requires a reason', () => {
    const withoutReason = { productId: '507f1f77bcf86cd799439011', quantity: -2 };
    assert.throws(() => adjustStockSchema.parse(withoutReason));
  });

  await t.test('createSaleSchema requires at least one item and valid payment method', () => {
    const validSale = {
      items: [{ product: '507f1f77bcf86cd799439011', quantity: 2 }],
      paymentMethod: 'cash',
    };
    const parsed = createSaleSchema.parse(validSale);
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.paymentMethod, 'cash');

    // Fails with empty items
    assert.throws(() => createSaleSchema.parse({ items: [], paymentMethod: 'cash' }));

    // Fails with invalid payment method
    assert.throws(() =>
      createSaleSchema.parse({
        items: [{ product: '507f1f77bcf86cd799439011', quantity: 1 }],
        paymentMethod: 'crypto',
      })
    );
  });
});

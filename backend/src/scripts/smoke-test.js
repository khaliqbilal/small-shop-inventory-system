process.env.JWT_SECRET = process.env.JWT_SECRET || 'smoke-test-secret';

const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');

async function request(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function run() {
  const mongo = await MongoMemoryServer.create();
  let server;
  try {
    await mongoose.connect(mongo.getUri('small_shop_inventory_test'));
    await User.create({ name: 'Shop Admin', email: 'admin@shop.local', password: 'admin123' });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    const health = await request(baseUrl, '/health');
    assert.equal(health.status, 200);

    const login = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@shop.local', password: 'admin123' }),
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    const auth = { Authorization: `Bearer ${login.data.token}` };

    const category = await request(baseUrl, '/categories', {
      method: 'POST', headers: auth, body: JSON.stringify({ name: 'Groceries' }),
    });
    assert.equal(category.status, 201);

    const supplier = await request(baseUrl, '/suppliers', {
      method: 'POST', headers: auth, body: JSON.stringify({ name: 'Test Supplier' }),
    });
    assert.equal(supplier.status, 201);

    const product = await request(baseUrl, '/products', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        name: 'Sugar 1kg', sku: 'TEST-SUGAR', category: category.data._id,
        supplier: supplier.data._id, purchasePrice: 150, sellingPrice: 175,
        quantity: 3, reorderLevel: 5, unit: 'pack',
      }),
    });
    assert.equal(product.status, 201);

    const purchase = await request(baseUrl, '/purchases', {
      method: 'POST', headers: auth,
      body: JSON.stringify({ product: product.data._id, supplier: supplier.data._id, quantity: 7, costPrice: 150 }),
    });
    assert.equal(purchase.status, 201);
    assert.equal(purchase.data.product.quantity, 10);

    const sale = await request(baseUrl, '/sales', {
      method: 'POST', headers: auth,
      body: JSON.stringify({ product: product.data._id, quantity: 4 }),
    });
    assert.equal(sale.status, 201);
    assert.equal(sale.data.totalAmount, 700);
    assert.equal(sale.data.product.quantity, 6);

    const tooMuch = await request(baseUrl, '/sales', {
      method: 'POST', headers: auth,
      body: JSON.stringify({ product: product.data._id, quantity: 99 }),
    });
    assert.equal(tooMuch.status, 400);
    assert.match(tooMuch.data.message, /Not enough stock/);

    const search = await request(baseUrl, '/products?search=sugar', { headers: auth });
    assert.equal(search.status, 200);
    assert.equal(search.data.length, 1);

    const dashboard = await request(baseUrl, '/dashboard', { headers: auth });
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.data.productCount, 1);
    assert.equal(dashboard.data.stockValue, 900);

    const lowStock = await request(baseUrl, '/reports/low-stock', { headers: auth });
    assert.equal(lowStock.status, 200);
    assert.equal(lowStock.data.length, 0);

    console.log('Smoke test passed: login, category, supplier, product, purchase, sale, stock validation, search, dashboard, low-stock report.');
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
}

run().catch((error) => {
  console.error('Smoke test failed:', error);
  process.exit(1);
});

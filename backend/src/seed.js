require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Supplier = require('./models/Supplier');
const Product = require('./models/Product');
const Purchase = require('./models/Purchase');
const Sale = require('./models/Sale');

async function seed() {
  await connectDB();

  // Clear old demo data so the seed can be run again safely.
  await Promise.all([
    Sale.deleteMany({}),
    Purchase.deleteMany({}),
    Product.deleteMany({}),
    Supplier.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  await User.create({
    name: 'Shop Admin',
    email: 'admin@shop.local',
    password: 'admin123',
    role: 'admin',
  });

  const categories = await Category.insertMany([
    { name: 'Groceries', description: 'Daily food and kitchen items' },
    { name: 'Drinks', description: 'Cold drinks, juices and water' },
    { name: 'Snacks', description: 'Biscuits, chips and sweets' },
    { name: 'Household', description: 'Cleaning and home-use items' },
  ]);
  const categoryByName = Object.fromEntries(categories.map((item) => [item.name, item]));

  const suppliers = await Supplier.insertMany([
    { name: 'Vehari Wholesale Traders', phone: '0300-0000001', email: 'orders@vehari-traders.example', address: 'Main Bazaar, Vehari' },
    { name: 'Multan Food Distributors', phone: '0300-0000002', email: 'sales@multan-food.example', address: 'Industrial Estate, Multan' },
    { name: 'Punjab General Supplies', phone: '0300-0000003', email: 'info@punjab-supplies.example', address: 'Lahore Road, Punjab' },
  ]);
  const supplierByName = Object.fromEntries(suppliers.map((item) => [item.name, item]));

  const products = await Product.insertMany([
    { name: 'Basmati Rice 5kg', sku: 'GRO-RICE-5KG', category: categoryByName.Groceries._id, supplier: supplierByName['Vehari Wholesale Traders']._id, purchasePrice: 1450, sellingPrice: 1650, quantity: 24, reorderLevel: 6, unit: 'bag' },
    { name: 'Cooking Oil 1L', sku: 'GRO-OIL-1L', category: categoryByName.Groceries._id, supplier: supplierByName['Multan Food Distributors']._id, purchasePrice: 520, sellingPrice: 590, quantity: 8, reorderLevel: 10, unit: 'bottle' },
    { name: 'Sugar 1kg', sku: 'GRO-SUGAR-1KG', category: categoryByName.Groceries._id, supplier: supplierByName['Vehari Wholesale Traders']._id, purchasePrice: 150, sellingPrice: 175, quantity: 45, reorderLevel: 12, unit: 'pack' },
    { name: 'Tea Pack 190g', sku: 'GRO-TEA-190G', category: categoryByName.Groceries._id, supplier: supplierByName['Multan Food Distributors']._id, purchasePrice: 430, sellingPrice: 495, quantity: 18, reorderLevel: 6, unit: 'pack' },
    { name: 'Cola Drink 1.5L', sku: 'DRK-COLA-15L', category: categoryByName.Drinks._id, supplier: supplierByName['Punjab General Supplies']._id, purchasePrice: 145, sellingPrice: 180, quantity: 36, reorderLevel: 12, unit: 'bottle' },
    { name: 'Mineral Water 1.5L', sku: 'DRK-WATER-15L', category: categoryByName.Drinks._id, supplier: supplierByName['Punjab General Supplies']._id, purchasePrice: 70, sellingPrice: 100, quantity: 5, reorderLevel: 12, unit: 'bottle' },
    { name: 'Potato Chips', sku: 'SNK-CHIPS-01', category: categoryByName.Snacks._id, supplier: supplierByName['Multan Food Distributors']._id, purchasePrice: 45, sellingPrice: 60, quantity: 60, reorderLevel: 15, unit: 'pack' },
    { name: 'Chocolate Biscuits', sku: 'SNK-BISC-01', category: categoryByName.Snacks._id, supplier: supplierByName['Vehari Wholesale Traders']._id, purchasePrice: 80, sellingPrice: 100, quantity: 4, reorderLevel: 10, unit: 'pack' },
    { name: 'Dishwashing Liquid', sku: 'HOU-DISH-01', category: categoryByName.Household._id, supplier: supplierByName['Punjab General Supplies']._id, purchasePrice: 210, sellingPrice: 260, quantity: 16, reorderLevel: 5, unit: 'bottle' },
    { name: 'Laundry Detergent 1kg', sku: 'HOU-DET-1KG', category: categoryByName.Household._id, supplier: supplierByName['Punjab General Supplies']._id, purchasePrice: 390, sellingPrice: 450, quantity: 12, reorderLevel: 5, unit: 'pack' },
  ]);
  const productBySku = Object.fromEntries(products.map((item) => [item.sku, item]));

  await Purchase.insertMany([
    { product: productBySku['GRO-RICE-5KG']._id, supplier: supplierByName['Vehari Wholesale Traders']._id, quantity: 10, costPrice: 1450, totalAmount: 14500, note: 'Weekly grocery stock' },
    { product: productBySku['DRK-COLA-15L']._id, supplier: supplierByName['Punjab General Supplies']._id, quantity: 24, costPrice: 145, totalAmount: 3480, note: 'Drinks restock' },
  ]);

  await Sale.insertMany([
    { product: productBySku['GRO-SUGAR-1KG']._id, quantity: 2, salePrice: 175, totalAmount: 350, customerName: 'Walk-in customer' },
    { product: productBySku['SNK-CHIPS-01']._id, quantity: 3, salePrice: 60, totalAmount: 180, customerName: 'Walk-in customer' },
    { product: productBySku['DRK-COLA-15L']._id, quantity: 1, salePrice: 180, totalAmount: 180, customerName: 'Walk-in customer' },
  ]);

  console.log('Seed complete.');
  console.log('Demo login: admin@shop.local / admin123');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

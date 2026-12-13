const express = require('express');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const sales = await Sale.find().populate('product', 'name sku').sort({ createdAt: -1 });
    res.json(sales);
  } catch (error) { next(error); }
});

// POST /api/sales — stock-out. Sale is blocked when stock is not enough.
router.post('/', async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!req.body.product || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Product and a whole quantity above zero are required.' });
    }

    const product = await Product.findById(req.body.product);
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const salePrice = req.body.salePrice === undefined || req.body.salePrice === ''
      ? product.sellingPrice
      : Number(req.body.salePrice);
    if (!(salePrice >= 0)) {
      return res.status(400).json({ message: 'Sale price must be zero or more.' });
    }

    // One atomic update checks stock and decreases quantity together.
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: product._id, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { returnDocument: 'after' }
    );
    if (!updatedProduct) {
      return res.status(400).json({
        message: `Not enough stock. Only ${product.quantity} ${product.unit} available.`,
      });
    }

    try {
      const sale = await Sale.create({
        product: product._id,
        quantity,
        salePrice,
        totalAmount: quantity * salePrice,
        customerName: req.body.customerName || 'Walk-in customer',
      });
      const saved = await Sale.findById(sale._id).populate('product', 'name sku quantity');
      return res.status(201).json(saved);
    } catch (error) {
      // Put stock back if the sale record could not be saved.
      await Product.findByIdAndUpdate(product._id, { $inc: { quantity } });
      throw error;
    }
  } catch (error) { return next(error); }
});

module.exports = router;

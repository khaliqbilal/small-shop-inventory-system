const express = require('express');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const purchases = await Purchase.find()
      .populate('product', 'name sku')
      .populate('supplier', 'name')
      .sort({ createdAt: -1 });
    res.json(purchases);
  } catch (error) { next(error); }
});

// POST /api/purchases — stock-in. Product quantity increases automatically.
router.post('/', async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    const costPrice = Number(req.body.costPrice);
    if (!req.body.product || !req.body.supplier || !Number.isInteger(quantity) || quantity < 1 || !(costPrice >= 0)) {
      return res.status(400).json({ message: 'Product, supplier, a whole quantity above zero, and cost price are required.' });
    }

    const [product, supplier] = await Promise.all([
      Product.findById(req.body.product),
      Supplier.findById(req.body.supplier),
    ]);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });

    const purchase = await Purchase.create({
      product: product._id,
      supplier: supplier._id,
      quantity,
      costPrice,
      totalAmount: quantity * costPrice,
      note: req.body.note || '',
    });

    product.quantity += quantity;
    product.purchasePrice = costPrice;
    product.supplier = supplier._id;
    await product.save();

    const saved = await Purchase.findById(purchase._id)
      .populate('product', 'name sku quantity')
      .populate('supplier', 'name');
    return res.status(201).json(saved);
  } catch (error) { return next(error); }
});

module.exports = router;

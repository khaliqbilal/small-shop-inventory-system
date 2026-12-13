const express = require('express');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/reports/low-stock
router.get('/low-stock', async (req, res, next) => {
  try {
    const products = await Product.find({ $expr: { $lte: ['$quantity', '$reorderLevel'] } })
      .populate('category', 'name')
      .populate('supplier', 'name phone')
      .sort({ quantity: 1, name: 1 });
    res.json(products);
  } catch (error) { next(error); }
});

module.exports = router;

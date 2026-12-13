const express = require('express');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// A product is low stock when quantity is equal to or below reorderLevel.
const lowStockFilter = { $expr: { $lte: ['$quantity', '$reorderLevel'] } };

router.get('/', async (req, res, next) => {
  try {
    const [productCount, lowStockCount, stockValueResult, salesResult, recentSales, recentPurchases] =
      await Promise.all([
        Product.countDocuments(),
        Product.countDocuments(lowStockFilter),
        Product.aggregate([
          { $group: { _id: null, total: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } } } },
        ]),
        Sale.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }]),
        Sale.find().populate('product', 'name sku').sort({ createdAt: -1 }).limit(5),
        Purchase.find().populate('product', 'name sku').populate('supplier', 'name').sort({ createdAt: -1 }).limit(5),
      ]);

    res.json({
      productCount,
      lowStockCount,
      stockValue: stockValueResult[0]?.total || 0,
      totalSalesAmount: salesResult[0]?.total || 0,
      salesCount: salesResult[0]?.count || 0,
      recentSales,
      recentPurchases,
    });
  } catch (error) { next(error); }
});

module.exports = router;

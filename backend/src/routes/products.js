const express = require('express');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

function productData(body) {
  return {
    name: body.name,
    sku: body.sku,
    category: body.category,
    supplier: body.supplier || null,
    purchasePrice: Number(body.purchasePrice),
    sellingPrice: Number(body.sellingPrice),
    quantity: Number(body.quantity || 0),
    reorderLevel: Number(body.reorderLevel ?? 5),
    unit: body.unit || 'piece',
  };
}

// GET /api/products?search=rice&category=<categoryId>
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.search) {
      const search = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: search }, { sku: search }];
    }
    if (req.query.category) filter.category = req.query.category;

    const products = await Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name phone')
      .sort({ name: 1 });
    res.json(products);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const product = await Product.create(productData(req.body));
    const saved = await Product.findById(product._id).populate('category', 'name').populate('supplier', 'name phone');
    res.status(201).json(saved);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, productData(req.body), {
      returnDocument: 'after',
      runValidators: true,
    }).populate('category', 'name').populate('supplier', 'name phone');
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    return res.json(product);
  } catch (error) { return next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    return res.json({ message: 'Product deleted.' });
  } catch (error) { return next(error); }
});

module.exports = router;

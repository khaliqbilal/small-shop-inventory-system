const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    res.json(await Category.find().sort({ name: 1 }));
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const category = await Category.create({ name: req.body.name, description: req.body.description });
    res.status(201).json(category);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name, description: req.body.description },
      { returnDocument: 'after', runValidators: true }
    );
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    return res.json(category);
  } catch (error) { return next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const usedByProducts = await Product.exists({ category: req.params.id });
    if (usedByProducts) {
      return res.status(400).json({ message: 'This category is used by a product, so it cannot be deleted.' });
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    return res.json({ message: 'Category deleted.' });
  } catch (error) { return next(error); }
});

module.exports = router;

const express = require('express');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

function supplierData(body) {
  return { name: body.name, phone: body.phone, email: body.email, address: body.address };
}

router.get('/', async (req, res, next) => {
  try {
    res.json(await Supplier.find().sort({ name: 1 }));
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    res.status(201).json(await Supplier.create(supplierData(req.body)));
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, supplierData(req.body), {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });
    return res.json(supplier);
  } catch (error) { return next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const used = (await Product.exists({ supplier: req.params.id })) ||
      (await Purchase.exists({ supplier: req.params.id }));
    if (used) {
      return res.status(400).json({ message: 'This supplier is used in products or purchases, so it cannot be deleted.' });
    }
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });
    return res.json({ message: 'Supplier deleted.' });
  } catch (error) { return next(error); }
});

module.exports = router;

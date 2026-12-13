const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    salePrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    customerName: { type: String, trim: true, default: 'Walk-in customer' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sale', saleSchema);

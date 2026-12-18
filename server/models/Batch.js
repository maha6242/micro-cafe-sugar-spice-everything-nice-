const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    bakedQty: {
      type: Number,
      required: true,
      min: 1
    },
    wasteQty: {
      type: Number,
      default: 0,
      min: 0
    },
    rawCostSnapshot: {
      type: Number,
      required: true,
      min: 0
    },
    packagingCostSnapshot: {
      type: Number,
      default: 0,
      min: 0
    },
    miscOverhead: {
      type: Number,
      default: 0,
      min: 0
    },
    unitCostBase: {
      type: Number,
      required: true,
      min: 0
    },
    unitCostEffective: {
      type: Number,
      required: true,
      min: 0
    },
    sessionDate: {
      type: Date,
      default: Date.now
    },
    note: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Batch', batchSchema);
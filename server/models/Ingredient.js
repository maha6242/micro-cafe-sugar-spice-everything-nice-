const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    unit: {
      type: String,
      enum: ['g', 'ml', 'pcs'],
      default: 'g'
    },
    packQty: {
      type: Number,
      required: true,
      min: 0.01
    },
    packPrice: {
      type: Number,
      required: true,
      min: 0
    },
    stockQty: {
      type: Number,
      default: 0,
      min: 0
    },
    lowStockThreshold: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ingredient', ingredientSchema);
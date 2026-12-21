const mongoose = require('mongoose');

const recipeItemSchema = new mongoose.Schema(
  {
    ingredient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ingredient',
      required: true
    },
    qtyPerBatch: {
      type: Number,
      required: true,
      min: 0.01
    }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      default: 'Dessert',
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0
    },
    packagingPerPiece: {
      type: Number,
      default: 0,
      min: 0
    },
    defaultBatchYield: {
      type: Number,
      default: 1,
      min: 1
    },
    wastePct: {
      type: Number,
      default: 0,
      min: 0,
      max: 99
    },
    prepTimeMins: {
      type: Number,
      default: 10,
      min: 1
    },
    availableStock: {
      type: Number,
      default: 0,
      min: 0
    },
    imageUrl: {
      type: String,
      default: ''
    },
    allergens: {
      type: [String],
      default: []
    },
    recipe: {
      type: [recipeItemSchema],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
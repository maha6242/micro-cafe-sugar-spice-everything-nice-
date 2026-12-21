const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    qty: {
      type: Number,
      required: true,
      min: 1
    },
    prepTimeMins: {
      type: Number,
      default: 10
    },
    unitPriceSnapshot: {
      type: Number,
      required: true,
      min: 0
    },
    unitCostSnapshot: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    items: {
      type: [orderItemSchema],
      required: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    preferredWindow: {
      type: String,
      default: '',
      trim: true
    },
    pickupTime: {
      type: String,
      default: '',
      trim: true
    },
    estimatedMinutes: {
      type: Number,
      default: 0,
      min: 0
    },
    acceptedAt: {
      type: Date,
      default: null
    },
    pickupDeadline: {
      type: Date,
      default: null
    },
    delayReason: {
      type: String,
      default: '',
      trim: true
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer'],
      default: 'cash'
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_verification', 'paid', 'rejected'],
      default: 'unpaid'
    },
    receiptPublicId: {
      type: String,
      default: ''
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'completed', 'cancelled'],
      default: 'pending'
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
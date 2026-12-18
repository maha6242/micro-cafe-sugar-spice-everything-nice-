const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    isOpen: {
      type: Boolean,
      default: false
    },
    statusNote: {
      type: String,
      default: ''
    },
    nextOpenAt: {
      type: String,
      default: ''
    },
    bankName: {
      type: String,
      default: ''
    },
    accountTitle: {
      type: String,
      default: ''
    },
    accountNumber: {
      type: String,
      default: ''
    },
    whatsappNumber: {
      type: String,
      default: ''
    },
    whatsappChannelUrl: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
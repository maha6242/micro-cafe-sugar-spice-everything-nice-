const express = require('express');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;
const Order = require('../models/Order');
const Settings = require('../models/Settings');
const requireAdmin = require('../middleware/auth');

const router = express.Router();

const hasCloudinaryConfig = () => {
  const name = process.env.CLOUDINARY_CLOUD_NAME || '';
  const key = process.env.CLOUDINARY_API_KEY || '';
  const secret = process.env.CLOUDINARY_API_SECRET || '';
  if (!name || !key || !secret) return false;
  if (name.startsWith('your_') || key.startsWith('your_') || secret.startsWith('your_')) return false;
  return true;
};

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
};

router.post('/receipts/sign', async (req, res) => {
  try {
    const settings = await Settings.findOne().lean();
    if (!settings || !settings.isOpen) {
      return res.status(403).json({ message: 'Cafe is currently closed' });
    }

    if (!hasCloudinaryConfig()) {
      return res.status(503).json({ message: 'Receipt upload service is not configured yet' });
    }

    const timestamp = Math.round(Date.now() / 1000);
    const folder = 'cafe_receipts';
    const paramsToSign = {
      timestamp,
      folder,
      type: 'authenticated'
    };

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET
    );

    return res.json({
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      timestamp,
      folder,
      type: 'authenticated',
      signature
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to prepare receipt upload' });
  }
});

router.get('/admin/orders/:id/receipt', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order id' });
    }

    if (!hasCloudinaryConfig()) {
      return res.status(503).json({ message: 'Receipt upload service is not configured yet' });
    }

    const order = await Order.findById(req.params.id).select('receiptPublicId').lean();
    if (!order || !order.receiptPublicId) {
      return res.status(404).json({ message: 'Receipt not found' });
    }

    configureCloudinary();

    const url = cloudinary.url(order.receiptPublicId, {
      resource_type: 'image',
      type: 'authenticated',
      sign_url: true,
      secure: true
    });

    return res.json({ url });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to generate receipt link' });
  }
});

module.exports = router;
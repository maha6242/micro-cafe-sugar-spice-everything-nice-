const express = require('express');
const mongoose = require('mongoose');
const Settings = require('../models/Settings');
const Product = require('../models/Product');
const Post = require('../models/Post');

const router = express.Router();

router.get('/settings', async (req, res) => {
  try {
    const settings = await Settings.findOne().lean();
    if (!settings) {
      return res.json({
        isOpen: false,
        statusNote: '',
        nextOpenAt: '',
        bankName: '',
        accountTitle: '',
        accountNumber: '',
        whatsappNumber: '',
        whatsappChannelUrl: ''
      });
    }
    return res.json({
      isOpen: settings.isOpen,
      statusNote: settings.statusNote,
      nextOpenAt: settings.nextOpenAt,
      bankName: settings.bankName,
      accountTitle: settings.accountTitle,
      accountNumber: settings.accountNumber,
      whatsappNumber: settings.whatsappNumber,
      whatsappChannelUrl: settings.whatsappChannelUrl
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load cafe status' });
  }
});

router.get('/menu', async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.inStock === 'true') {
      filter.availableStock = { $gt: 0 };
    }
    const products = await Product.find(filter)
      .select('-recipe -packagingPerPiece -defaultBatchYield -wastePct')
      .sort({ category: 1, name: 1 });
    return res.json(products);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load menu' });
  }
});

router.get('/menu/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    const product = await Product.findOne({ _id: req.params.id, isActive: true })
      .select('-recipe -packagingPerPiece -defaultBatchYield -wastePct');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json(product);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load product' });
  }
});

router.get('/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ publishedAt: -1 });
    return res.json(posts);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load blog posts' });
  }
});

router.get('/posts/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug).toLowerCase().trim();
    const post = await Post.findOne({ slug });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    return res.json(post);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load blog post' });
  }
});

module.exports = router;
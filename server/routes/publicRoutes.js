const express = require('express');
const Settings = require('../models/Settings');
const Product = require('../models/Product');
const Post = require('../models/Post');
const Order = require('../models/Order');

const router = express.Router();

const COOLDOWN_MINS = 5;

const calcOrderItemsPrepMins = (items = []) => {
  let total = 0;
  for (const item of items) {
    const base = Number(item.prepTimeMins) > 0 ? Number(item.prepTimeMins) : 10;
    const qty = Number(item.qty) > 1 ? Number(item.qty) : 1;
    total += base + (qty - 1) * 2;
  }
  return total;
};

const computeQueueWaitMins = async () => {
  const activeOrders = await Order.find({
    orderStatus: { $in: ['pending', 'preparing'] }
  }).lean();

  const now = Date.now();
  let maxPreparingRemaining = 0;
  let pendingMins = 0;

  for (const ord of activeOrders) {
    if (ord.orderStatus === 'preparing' && ord.pickupDeadline) {
      const rem = Math.ceil((new Date(ord.pickupDeadline).getTime() - now) / 60000);
      if (rem > maxPreparingRemaining) maxPreparingRemaining = rem;
    } else if (ord.orderStatus === 'pending') {
      pendingMins += calcOrderItemsPrepMins(ord.items) + COOLDOWN_MINS;
    }
  }

  let queueWaitMins = pendingMins;
  if (maxPreparingRemaining > 0) {
    queueWaitMins += maxPreparingRemaining + COOLDOWN_MINS;
  }

  return {
    queueWaitMins,
    activeOrderCount: activeOrders.length,
    cooldownMins: COOLDOWN_MINS
  };
};

router.get('/settings', async (req, res) => {
  try {
    const [settings, queue] = await Promise.all([
      Settings.findOne().lean(),
      computeQueueWaitMins()
    ]);

    if (!settings) {
      return res.json({
        isOpen: false,
        statusNote: '',
        nextOpenAt: '',
        bankName: '',
        accountTitle: '',
        accountNumber: '',
        whatsappNumber: '',
        whatsappChannelUrl: '',
        ...queue
      });
    }

    return res.json({
      isOpen: settings.isOpen,
      statusNote: settings.statusNote || '',
      nextOpenAt: settings.nextOpenAt || '',
      bankName: settings.bankName || '',
      accountTitle: settings.accountTitle || '',
      accountNumber: settings.accountNumber || '',
      whatsappNumber: settings.whatsappNumber || '',
      whatsappChannelUrl: settings.whatsappChannelUrl || '',
      ...queue
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load settings' });
  }
});

router.get('/menu', async (req, res) => {
  try {
    const products = await Product.find({ isActive: true })
      .select('name category description sellingPrice availableStock imageUrl allergens prepTimeMins')
      .sort({ category: 1, name: 1 })
      .lean();

    const formatted = products.map((p) => ({
      ...p,
      prepTimeMins: Number(p.prepTimeMins) > 0 ? Number(p.prepTimeMins) : 10
    }));

    return res.json(formatted);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load menu' });
  }
});

router.get('/posts', async (req, res) => {
  try {
    const posts = await Post.find({ isPublished: { $ne: false } })
      .sort({ createdAt: -1 })
      .lean();
    return res.json(posts);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load posts' });
  }
});

module.exports = router;
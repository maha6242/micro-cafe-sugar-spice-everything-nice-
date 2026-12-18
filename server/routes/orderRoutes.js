const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const Batch = require('../models/Batch');
const requireAdmin = require('../middleware/auth');

const router = express.Router();

const round2 = (num) => Number(Number(num || 0).toFixed(2));

const makeOrderCode = () => {
  return `SS${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

const calculateFallbackUnitCost = (product) => {
  let rawBatchCost = 0;
  for (const item of product.recipe || []) {
    const ing = item.ingredient;
    if (!ing || !(ing.packQty > 0)) continue;
    rawBatchCost += (ing.packPrice / ing.packQty) * item.qtyPerBatch;
  }
  const batchYield = product.defaultBatchYield > 0 ? product.defaultBatchYield : 1;
  const baseCost = (rawBatchCost / batchYield) + (product.packagingPerPiece || 0);
  const wasteFactor = 1 - ((product.wastePct || 0) / 100);
  return wasteFactor > 0 ? baseCost / wasteFactor : baseCost;
};

const rollbackStock = async (reserved) => {
  for (const entry of reserved) {
    await Product.findByIdAndUpdate(entry.productId, {
      $inc: { availableStock: entry.qty }
    });
  }
};

router.post('/orders', async (req, res) => {
  const reserved = [];
  try {
    const settings = await Settings.findOne().lean();
    if (!settings || !settings.isOpen) {
      return res.status(403).json({ message: 'Cafe is currently closed' });
    }

    const data = req.body ?? {};
    const customerName = typeof data.customerName === 'string' ? data.customerName.trim() : '';
    const customerPhone = typeof data.customerPhone === 'string' ? data.customerPhone.trim() : '';
    const roomNo = typeof data.roomNo === 'string' ? data.roomNo.trim() : '';
    const paymentMethod = data.paymentMethod === 'bank' ? 'bank' : 'cash';
    const preferredPickup = typeof data.preferredPickup === 'string' ? data.preferredPickup.trim() : '';
    const notes = typeof data.notes === 'string' ? data.notes.trim() : '';
    const receiptPublicId = typeof data.receiptPublicId === 'string' ? data.receiptPublicId.trim() : '';

    if (!customerName || !customerPhone) {
      return res.status(400).json({ message: 'Name and phone number are required' });
    }

    if (!Array.isArray(data.items) || data.items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item' });
    }

    const mergedMap = new Map();
    for (const item of data.items) {
      const productId = item?.product;
      const qty = Number(item?.qty);
      if (!mongoose.isValidObjectId(productId) || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: 'Invalid product or quantity in order' });
      }
      const key = String(productId);
      mergedMap.set(key, (mergedMap.get(key) || 0) + qty);
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const [productId, qty] of mergedMap.entries()) {
      const product = await Product.findOneAndUpdate(
        { _id: productId, isActive: true, availableStock: { $gte: qty } },
        { $inc: { availableStock: -qty } },
        { new: true }
      ).populate('recipe.ingredient');

      if (!product) {
        await rollbackStock(reserved);
        return res.status(409).json({ message: 'Not enough stock for one or more items' });
      }

      reserved.push({ productId: product._id, qty });

      const latestBatch = await Batch.findOne({ product: product._id })
        .sort({ sessionDate: -1, createdAt: -1 })
        .lean();

      const unitCost = latestBatch
        ? latestBatch.unitCostEffective
        : calculateFallbackUnitCost(product);

      orderItems.push({
        product: product._id,
        name: product.name,
        qty,
        unitPriceSnapshot: round2(product.sellingPrice),
        unitCostSnapshot: round2(unitCost)
      });

      totalAmount += product.sellingPrice * qty;
    }

    let orderCode = makeOrderCode();
    let exists = await Order.exists({ orderCode });
    while (exists) {
      orderCode = makeOrderCode();
      exists = await Order.exists({ orderCode });
    }

    const order = await Order.create({
      orderCode,
      customerName,
      customerPhone,
      roomNo,
      items: orderItems,
      totalAmount: round2(totalAmount),
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'pending',
      receiptPublicId,
      preferredPickup,
      notes
    });

    const phoneDigits = (settings.whatsappNumber || '').replace(/\D/g, '');
    const message = `Hi, I placed order ${order.orderCode} for Rs ${order.totalAmount}. Name: ${order.customerName}`;
    const whatsappUrl = phoneDigits
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`
      : '';

    return res.status(201).json({
      order: {
        orderCode: order.orderCode,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        preferredPickup: order.preferredPickup,
        items: order.items,
        createdAt: order.createdAt
      },
      whatsappUrl
    });
  } catch (error) {
    if (reserved.length > 0) {
      await rollbackStock(reserved);
    }
    return res.status(500).json({ message: 'Failed to place order' });
  }
});

router.get('/orders/track/:orderCode', async (req, res) => {
  try {
    const orderCode = String(req.params.orderCode).toUpperCase().trim();
    const order = await Order.findOne({ orderCode })
      .select('orderCode orderStatus paymentStatus paymentMethod totalAmount preferredPickup confirmedPickupAt items createdAt')
      .lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    return res.json(order);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to track order' });
  }
});

router.get('/admin/orders', requireAdmin, async (req, res) => {
  try {
    const filter = {};
    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      filter.orderStatus = req.query.status.trim();
    }
    if (typeof req.query.paymentStatus === 'string' && req.query.paymentStatus.trim()) {
      filter.paymentStatus = req.query.paymentStatus.trim();
    }
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load orders' });
  }
});

router.patch('/admin/orders/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order id' });
    }

    const data = req.body ?? {};
    const updates = {};

    const validPayment = ['pending', 'paid', 'rejected'];
    const validOrder = ['pending', 'confirmed', 'ready', 'completed', 'cancelled'];

    if (data.paymentStatus !== undefined) {
      if (!validPayment.includes(data.paymentStatus)) {
        return res.status(400).json({ message: 'Invalid payment status' });
      }
      updates.paymentStatus = data.paymentStatus;
    }

    if (data.orderStatus !== undefined) {
      if (!validOrder.includes(data.orderStatus)) {
        return res.status(400).json({ message: 'Invalid order status' });
      }
      updates.orderStatus = data.orderStatus;
    }

    if (updates.paymentStatus === 'rejected' && updates.orderStatus === undefined) {
      updates.orderStatus = 'cancelled';
    }

    if (typeof data.confirmedPickupAt === 'string') {
      updates.confirmedPickupAt = data.confirmedPickupAt.trim();
    }

    if (typeof data.notes === 'string') {
      updates.notes = data.notes.trim();
    }

    const existing = await Order.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (existing.orderStatus === 'cancelled' && updates.orderStatus && updates.orderStatus !== 'cancelled') {
      return res.status(400).json({ message: 'Cancelled orders cannot be reopened' });
    }

    if (updates.orderStatus === 'cancelled' && existing.orderStatus !== 'cancelled') {
      const cancelled = await Order.findOneAndUpdate(
        { _id: req.params.id, orderStatus: { $ne: 'cancelled' } },
        updates,
        { new: true, runValidators: true }
      );

      if (!cancelled) {
        return res.status(409).json({ message: 'Order was already cancelled' });
      }

      for (const item of cancelled.items || []) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { availableStock: item.qty }
        });
      }

      return res.json(cancelled);
    }

    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update order' });
  }
});

module.exports = router;
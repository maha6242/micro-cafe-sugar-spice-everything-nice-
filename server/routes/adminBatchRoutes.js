const express = require('express');
const mongoose = require('mongoose');
const requireAdmin = require('../middleware/auth');
const Product = require('../models/Product');
const Ingredient = require('../models/Ingredient');
const Batch = require('../models/Batch');
const Order = require('../models/Order');

const router = express.Router();
router.use(requireAdmin);

const round2 = (num) => Number(Number(num || 0).toFixed(2));

router.get('/batches', async (req, res) => {
  try {
    const batches = await Batch.find()
      .populate('product', 'name category sellingPrice')
      .sort({ sessionDate: -1, createdAt: -1 })
      .lean();
    return res.json(batches);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load batches' });
  }
});

router.post('/batches', async (req, res) => {
  try {
    const data = req.body ?? {};
    const productId = data.product;
    const bakedQty = Number(data.bakedQty);
    const wasteQty = data.wasteQty !== undefined ? Number(data.wasteQty) : 0;
    const miscOverhead = data.miscOverhead !== undefined ? Number(data.miscOverhead) : 0;
    const note = typeof data.note === 'string' ? data.note.trim() : '';

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'Valid product is required' });
    }
    if (!(bakedQty >= 1) || !(wasteQty >= 0) || wasteQty > bakedQty || !(miscOverhead >= 0)) {
      return res.status(400).json({ message: 'Invalid batch quantities or overhead' });
    }

    const product = await Product.findById(productId).populate('recipe.ingredient');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const yieldBase = product.defaultBatchYield > 0 ? product.defaultBatchYield : 1;
    const scale = bakedQty / yieldBase;

    let rawCost = 0;
    const deductions = {};

    for (const item of product.recipe || []) {
      const ing = item.ingredient;
      if (!ing || !ing.packQty) continue;
      const usedQty = item.qtyPerBatch * scale;
      rawCost += (ing.packPrice / ing.packQty) * usedQty;
      const id = String(ing._id);
      deductions[id] = (deductions[id] || 0) + usedQty;
    }

    for (const [id, usedQty] of Object.entries(deductions)) {
      const ing = await Ingredient.findById(id);
      if (ing) {
        ing.stockQty = Math.max(0, round2(ing.stockQty - usedQty));
        await ing.save();
      }
    }

    const packagingCost = (product.packagingPerPiece || 0) * bakedQty;
    const sellableQty = bakedQty - wasteQty;
    const totalBaseCost = rawCost + packagingCost;
    const totalBatchCost = totalBaseCost + miscOverhead;
    const unitCostBase = totalBaseCost / bakedQty;
    const unitCostEffective = sellableQty > 0 ? totalBatchCost / sellableQty : totalBatchCost;

    const sessionDate = data.sessionDate && !Number.isNaN(Date.parse(data.sessionDate))
      ? new Date(data.sessionDate)
      : new Date();

    const batch = await Batch.create({
      product: product._id,
      bakedQty,
      wasteQty,
      rawCostSnapshot: round2(rawCost),
      packagingCostSnapshot: round2(packagingCost),
      miscOverhead: round2(miscOverhead),
      unitCostBase: round2(unitCostBase),
      unitCostEffective: round2(unitCostEffective),
      sessionDate,
      note
    });

    const updatedProduct = await Product.findByIdAndUpdate(
      product._id,
      { $inc: { availableStock: sellableQty } },
      { new: true }
    ).select('name availableStock');

    await batch.populate('product', 'name category sellingPrice');

    return res.status(201).json({
      batch,
      updatedProduct
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to log batch' });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const orderDateFilter = {};
    const batchDateFilter = {};
    const dateRange = {};

    if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) {
      dateRange.$gte = new Date(req.query.from);
    }
    if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) {
      const end = new Date(req.query.to);
      end.setHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    if (Object.keys(dateRange).length > 0) {
      orderDateFilter.createdAt = dateRange;
      batchDateFilter.sessionDate = dateRange;
    }

    const [orders, batches, ingredients] = await Promise.all([
      Order.find(orderDateFilter).lean(),
      Batch.find(batchDateFilter).lean(),
      Ingredient.find().lean()
    ]);

    let revenue = 0;
    let cogs = 0;
    let pendingPaymentTotal = 0;
    let paidOrderCount = 0;
    let pendingOrderCount = 0;
    let completedOrderCount = 0;

    for (const order of orders) {
      if (order.orderStatus === 'cancelled') continue;

      if (order.orderStatus === 'completed') {
        completedOrderCount += 1;
      } else {
        pendingOrderCount += 1;
      }

      if (order.paymentStatus === 'paid') {
        paidOrderCount += 1;
        revenue += order.totalAmount || 0;
        for (const item of order.items || []) {
          cogs += (item.unitCostSnapshot || 0) * (item.qty || 0);
        }
      } else {
        pendingPaymentTotal += order.totalAmount || 0;
      }
    }

    let batchSpend = 0;
    let overheadTotal = 0;
    let wasteCost = 0;

    for (const batch of batches) {
      batchSpend += (batch.rawCostSnapshot || 0) + (batch.packagingCostSnapshot || 0) + (batch.miscOverhead || 0);
      overheadTotal += batch.miscOverhead || 0;
      wasteCost += (batch.wasteQty || 0) * (batch.unitCostBase || 0);
    }

    const lowStockCount = ingredients.filter(
      (ing) => ing.lowStockThreshold > 0 && ing.stockQty <= ing.lowStockThreshold
    ).length;

    return res.json({
      revenue: round2(revenue),
      cogs: round2(cogs),
      profitOnSold: round2(revenue - cogs),
      batchSpend: round2(batchSpend),
      overheadTotal: round2(overheadTotal),
      wasteCost: round2(wasteCost),
      cashBalance: round2(revenue - batchSpend),
      pendingPaymentTotal: round2(pendingPaymentTotal),
      paidOrderCount,
      pendingOrderCount,
      completedOrderCount,
      lowStockCount
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load summary' });
  }
});

module.exports = router;
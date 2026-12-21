const express = require('express');
const mongoose = require('mongoose');
const requireAdmin = require('../middleware/auth');
const Settings = require('../models/Settings');
const Ingredient = require('../models/Ingredient');
const Product = require('../models/Product');

const router = express.Router();
router.use(requireAdmin);

const round2 = (num) => Number(Number(num || 0).toFixed(2));

const computeProductCosting = (product) => {
  let rawBatchCost = 0;
  for (const item of product.recipe || []) {
    const ing = item.ingredient;
    if (!ing || !(ing.packQty > 0)) continue;
    rawBatchCost += (ing.packPrice / ing.packQty) * item.qtyPerBatch;
  }
  const batchYield = product.defaultBatchYield > 0 ? product.defaultBatchYield : 1;
  const baseUnitCost = rawBatchCost / batchYield + (product.packagingPerPiece || 0);
  const wasteFactor = 1 - (product.wastePct || 0) / 100;
  const unitCostEffective = wasteFactor > 0 ? baseUnitCost / wasteFactor : baseUnitCost;
  const sellingPrice = product.sellingPrice || 0;
  const marginPct =
    sellingPrice > 0 ? ((sellingPrice - unitCostEffective) / sellingPrice) * 100 : 0;

  return {
    rawBatchCost: round2(rawBatchCost),
    unitCostBase: round2(baseUnitCost),
    unitCostEffective: round2(unitCostEffective),
    marginPct: round2(marginPct)
  };
};

router.get('/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne().lean();
    if (!settings) {
      settings = await Settings.create({ isOpen: false });
    }
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load settings' });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const data = req.body ?? {};
    const updates = {};

    if (typeof data.isOpen === 'boolean') updates.isOpen = data.isOpen;
    if (typeof data.statusNote === 'string') updates.statusNote = data.statusNote.trim();
    if (typeof data.nextOpenAt === 'string') updates.nextOpenAt = data.nextOpenAt.trim();
    if (typeof data.bankName === 'string') updates.bankName = data.bankName.trim();
    if (typeof data.accountTitle === 'string') updates.accountTitle = data.accountTitle.trim();
    if (typeof data.accountNumber === 'string') updates.accountNumber = data.accountNumber.trim();
    if (typeof data.whatsappNumber === 'string') updates.whatsappNumber = data.whatsappNumber.trim();
    if (typeof data.whatsappChannelUrl === 'string') {
      updates.whatsappChannelUrl = data.whatsappChannelUrl.trim();
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(updates);
    } else {
      Object.assign(settings, updates);
      await settings.save();
    }

    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update settings' });
  }
});

router.get('/ingredients', async (req, res) => {
  try {
    const ingredients = await Ingredient.find().sort({ name: 1 }).lean();
    const formatted = ingredients.map((ing) => ({
      ...ing,
      unitCost: ing.packQty > 0 ? round2(ing.packPrice / ing.packQty) : 0,
      isLowStock: ing.lowStockThreshold > 0 && ing.stockQty <= ing.lowStockThreshold
    }));
    return res.json(formatted);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load ingredients' });
  }
});

router.post('/ingredients', async (req, res) => {
  try {
    const data = req.body ?? {};
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const unit = ['g', 'ml', 'pcs'].includes(data.unit) ? data.unit : 'g';
    const packQty = Number(data.packQty);
    const packPrice = Number(data.packPrice);
    const stockQty = data.stockQty !== undefined ? Number(data.stockQty) : packQty;
    const lowStockThreshold =
      data.lowStockThreshold !== undefined ? Number(data.lowStockThreshold) : 0;

    if (!name || !(packQty > 0) || !(packPrice >= 0)) {
      return res.status(400).json({ message: 'Valid name, quantity, and price are required' });
    }

    const created = await Ingredient.create({
      name,
      unit,
      packQty,
      packPrice,
      stockQty: stockQty >= 0 ? stockQty : 0,
      lowStockThreshold: lowStockThreshold >= 0 ? lowStockThreshold : 0
    });

    return res.status(201).json(created);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to add ingredient' });
  }
});

router.put('/ingredients/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid ingredient id' });
    }
    const data = req.body ?? {};
    const updates = {};

    if (typeof data.name === 'string' && data.name.trim()) updates.name = data.name.trim();
    if (['g', 'ml', 'pcs'].includes(data.unit)) updates.unit = data.unit;
    if (data.packQty !== undefined && Number(data.packQty) > 0) {
      updates.packQty = Number(data.packQty);
    }
    if (data.packPrice !== undefined && Number(data.packPrice) >= 0) {
      updates.packPrice = Number(data.packPrice);
    }
    if (data.stockQty !== undefined && Number(data.stockQty) >= 0) {
      updates.stockQty = Number(data.stockQty);
    }
    if (data.lowStockThreshold !== undefined && Number(data.lowStockThreshold) >= 0) {
      updates.lowStockThreshold = Number(data.lowStockThreshold);
    }

    const updated = await Ingredient.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update ingredient' });
  }
});

router.delete('/ingredients/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid ingredient id' });
    }
    const inUse = await Product.exists({ 'recipe.ingredient': req.params.id });
    if (inUse) {
      return res.status(400).json({ message: 'Ingredient is used in a menu recipe' });
    }
    const deleted = await Ingredient.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }
    return res.json({ message: 'Ingredient deleted' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete ingredient' });
  }
});

router.get('/products', async (req, res) => {
  try {
    const products = await Product.find()
      .populate('recipe.ingredient')
      .sort({ createdAt: -1 })
      .lean();

    const formatted = products.map((prod) => ({
      ...prod,
      prepTimeMins: Number(prod.prepTimeMins) > 0 ? Number(prod.prepTimeMins) : 10,
      costing: computeProductCosting(prod)
    }));

    return res.json(formatted);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load products' });
  }
});

router.post('/products', async (req, res) => {
  try {
    const data = req.body ?? {};
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const sellingPrice = Number(data.sellingPrice);
    const defaultBatchYield = Number(data.defaultBatchYield || 1);
    const prepTimeMins = Number(data.prepTimeMins || 10);

    if (!name || !(sellingPrice >= 0) || !(defaultBatchYield >= 1)) {
      return res.status(400).json({ message: 'Valid name, price, and batch yield are required' });
    }

    const recipe = Array.isArray(data.recipe)
      ? data.recipe
          .filter((r) => mongoose.isValidObjectId(r.ingredient) && Number(r.qtyPerBatch) > 0)
          .map((r) => ({ ingredient: r.ingredient, qtyPerBatch: Number(r.qtyPerBatch) }))
      : [];

    const created = await Product.create({
      name,
      category: typeof data.category === 'string' && data.category.trim() ? data.category.trim() : 'Dessert',
      description: typeof data.description === 'string' ? data.description.trim() : '',
      sellingPrice,
      packagingPerPiece: Number(data.packagingPerPiece || 0),
      defaultBatchYield,
      wastePct: Number(data.wastePct || 0),
      prepTimeMins: prepTimeMins >= 1 ? Math.round(prepTimeMins) : 10,
      availableStock: Number(data.availableStock || 0),
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
      allergens: Array.isArray(data.allergens) ? data.allergens : [],
      recipe,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true
    });

    return res.status(201).json(created);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create product' });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product id' });
    }

    const data = req.body ?? {};
    const updates = {};

    if (typeof data.name === 'string' && data.name.trim()) updates.name = data.name.trim();
    if (typeof data.category === 'string' && data.category.trim()) {
      updates.category = data.category.trim();
    }
    if (typeof data.description === 'string') updates.description = data.description.trim();
    if (data.sellingPrice !== undefined && Number(data.sellingPrice) >= 0) {
      updates.sellingPrice = Number(data.sellingPrice);
    }
    if (data.packagingPerPiece !== undefined && Number(data.packagingPerPiece) >= 0) {
      updates.packagingPerPiece = Number(data.packagingPerPiece);
    }
    if (data.defaultBatchYield !== undefined && Number(data.defaultBatchYield) >= 1) {
      updates.defaultBatchYield = Number(data.defaultBatchYield);
    }
    if (data.wastePct !== undefined && Number(data.wastePct) >= 0) {
      updates.wastePct = Number(data.wastePct);
    }
    if (data.prepTimeMins !== undefined && Number(data.prepTimeMins) >= 1) {
      updates.prepTimeMins = Math.round(Number(data.prepTimeMins));
    }
    if (data.availableStock !== undefined && Number(data.availableStock) >= 0) {
      updates.availableStock = Number(data.availableStock);
    }
    if (typeof data.imageUrl === 'string') updates.imageUrl = data.imageUrl;
    if (Array.isArray(data.allergens)) updates.allergens = data.allergens;
    if (typeof data.isActive === 'boolean') updates.isActive = data.isActive;
    if (Array.isArray(data.recipe)) {
      updates.recipe = data.recipe
        .filter((r) => mongoose.isValidObjectId(r.ingredient) && Number(r.qtyPerBatch) > 0)
        .map((r) => ({ ingredient: r.ingredient, qtyPerBatch: Number(r.qtyPerBatch) }));
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update product' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product id' });
    }
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.json({ message: 'Product hidden from menu', product: updated });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to hide product' });
  }
});

module.exports = router;
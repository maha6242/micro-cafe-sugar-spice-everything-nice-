const express = require('express');
const mongoose = require('mongoose');
const requireAdmin = require('../middleware/auth');
const Settings = require('../models/Settings');
const Ingredient = require('../models/Ingredient');
const Product = require('../models/Product');

const router = express.Router();
router.use(requireAdmin);

const round2 = (num) => Number(Number(num || 0).toFixed(2));

const calculateProductCost = (product) => {
  let rawBatchCost = 0;

  for (const item of product.recipe || []) {
    const ing = item.ingredient;
    if (!ing || !ing.packQty) continue;
    rawBatchCost += (ing.packPrice / ing.packQty) * item.qtyPerBatch;
  }

  const batchYield = product.defaultBatchYield > 0 ? product.defaultBatchYield : 1;
  const rawPerPiece = rawBatchCost / batchYield;
  const packaging = product.packagingPerPiece || 0;
  const unitCostBase = rawPerPiece + packaging;
  const wasteFactor = 1 - ((product.wastePct || 0) / 100);
  const unitCostEffective = wasteFactor > 0 ? unitCostBase / wasteFactor : unitCostBase;
  const unitProfit = product.sellingPrice - unitCostEffective;
  const marginPct = product.sellingPrice > 0 ? (unitProfit / product.sellingPrice) * 100 : 0;

  return {
    rawBatchCost: round2(rawBatchCost),
    rawPerPiece: round2(rawPerPiece),
    unitCostBase: round2(unitCostBase),
    unitCostEffective: round2(unitCostEffective),
    unitProfit: round2(unitProfit),
    marginPct: round2(marginPct)
  };
};

const sanitizeRecipe = (recipe) => {
  if (!Array.isArray(recipe)) return [];
  const clean = [];
  for (const item of recipe) {
    const qty = Number(item?.qtyPerBatch);
    if (mongoose.isValidObjectId(item?.ingredient) && qty > 0) {
      clean.push({ ingredient: item.ingredient, qtyPerBatch: qty });
    }
  }
  return clean;
};

router.get('/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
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
    if (typeof data.whatsappChannelUrl === 'string') updates.whatsappChannelUrl = data.whatsappChannelUrl.trim();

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
    const list = ingredients.map((ing) => ({
      ...ing,
      unitCost: round2(ing.packPrice / ing.packQty),
      isLowStock: ing.lowStockThreshold > 0 && ing.stockQty <= ing.lowStockThreshold
    }));
    return res.json(list);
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
    const stockQty = data.stockQty !== undefined ? Number(data.stockQty) : 0;
    const lowStockThreshold = data.lowStockThreshold !== undefined ? Number(data.lowStockThreshold) : 0;

    if (!name || !(packQty > 0) || !(packPrice >= 0)) {
      return res.status(400).json({ message: 'Valid name, packQty, and packPrice are required' });
    }

    const ingredient = await Ingredient.create({
      name,
      unit,
      packQty,
      packPrice,
      stockQty: stockQty >= 0 ? stockQty : 0,
      lowStockThreshold: lowStockThreshold >= 0 ? lowStockThreshold : 0
    });

    return res.status(201).json(ingredient);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create ingredient' });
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
    if (data.packQty !== undefined) updates.packQty = Number(data.packQty);
    if (data.packPrice !== undefined) updates.packPrice = Number(data.packPrice);
    if (data.stockQty !== undefined) updates.stockQty = Number(data.stockQty);
    if (data.lowStockThreshold !== undefined) updates.lowStockThreshold = Number(data.lowStockThreshold);

    const ingredient = await Ingredient.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!ingredient) {
      return res.status(404).json({ message: 'Ingredient not found' });
    }

    return res.json(ingredient);
  } catch (error) {
    return res.status(400).json({ message: 'Failed to update ingredient' });
  }
});

router.delete('/ingredients/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid ingredient id' });
    }

    const usedInProduct = await Product.exists({ 'recipe.ingredient': req.params.id });
    if (usedInProduct) {
      return res.status(400).json({ message: 'Remove this ingredient from product recipes first' });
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
      .sort({ category: 1, name: 1 })
      .lean();

    const list = products.map((product) => ({
      ...product,
      costing: calculateProductCost(product)
    }));

    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load products' });
  }
});

router.post('/products', async (req, res) => {
  try {
    const data = req.body ?? {};
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const sellingPrice = Number(data.sellingPrice);
    const defaultBatchYield = Number(data.defaultBatchYield);

    if (!name || !(sellingPrice >= 0) || !(defaultBatchYield >= 1)) {
      return res.status(400).json({ message: 'Valid name, sellingPrice, and defaultBatchYield are required' });
    }

    const product = await Product.create({
      name,
      category: typeof data.category === 'string' && data.category.trim() ? data.category.trim() : 'Dessert',
      description: typeof data.description === 'string' ? data.description.trim() : '',
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl.trim() : '',
      sellingPrice,
      packagingPerPiece: data.packagingPerPiece !== undefined ? Math.max(0, Number(data.packagingPerPiece) || 0) : 0,
      defaultBatchYield,
      wastePct: data.wastePct !== undefined ? Math.min(99, Math.max(0, Number(data.wastePct) || 0)) : 0,
      availableStock: data.availableStock !== undefined ? Math.max(0, Number(data.availableStock) || 0) : 0,
      allergens: Array.isArray(data.allergens) ? data.allergens.map((a) => String(a).trim()).filter(Boolean) : [],
      recipe: sanitizeRecipe(data.recipe),
      isActive: typeof data.isActive === 'boolean' ? data.isActive : true
    });

    await product.populate('recipe.ingredient');
    return res.status(201).json({
      ...product.toObject(),
      costing: calculateProductCost(product)
    });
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
    if (typeof data.category === 'string' && data.category.trim()) updates.category = data.category.trim();
    if (typeof data.description === 'string') updates.description = data.description.trim();
    if (typeof data.imageUrl === 'string') updates.imageUrl = data.imageUrl.trim();
    if (data.sellingPrice !== undefined) updates.sellingPrice = Number(data.sellingPrice);
    if (data.packagingPerPiece !== undefined) updates.packagingPerPiece = Number(data.packagingPerPiece);
    if (data.defaultBatchYield !== undefined) updates.defaultBatchYield = Number(data.defaultBatchYield);
    if (data.wastePct !== undefined) updates.wastePct = Number(data.wastePct);
    if (data.availableStock !== undefined) updates.availableStock = Number(data.availableStock);
    if (Array.isArray(data.allergens)) {
      updates.allergens = data.allergens.map((a) => String(a).trim()).filter(Boolean);
    }
    if (data.recipe !== undefined) updates.recipe = sanitizeRecipe(data.recipe);
    if (typeof data.isActive === 'boolean') updates.isActive = data.isActive;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('recipe.ingredient');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json({
      ...product.toObject(),
      costing: calculateProductCost(product)
    });
  } catch (error) {
    return res.status(400).json({ message: 'Failed to update product' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product id' });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json({ message: 'Product hidden from menu', product });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to remove product' });
  }
});

module.exports = router;
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Settings = require('./models/Settings');
const Admin = require('./models/Admin');
const Ingredient = require('./models/Ingredient');
const Product = require('./models/Product');
const Batch = require('./models/Batch');
const Post = require('./models/Post');

const round2 = (num) => Number(Number(num || 0).toFixed(2));

const ingredientSeed = [
  { name: 'All Purpose Flour', unit: 'g', packQty: 1000, packPrice: 220, stockQty: 2000, lowStockThreshold: 400 },
  { name: 'Sugar', unit: 'g', packQty: 1000, packPrice: 180, stockQty: 1500, lowStockThreshold: 300 },
  { name: 'Butter', unit: 'g', packQty: 200, packPrice: 450, stockQty: 600, lowStockThreshold: 150 },
  { name: 'Cocoa Powder', unit: 'g', packQty: 250, packPrice: 550, stockQty: 400, lowStockThreshold: 100 },
  { name: 'Dark Chocolate', unit: 'g', packQty: 500, packPrice: 1100, stockQty: 800, lowStockThreshold: 200 },
  { name: 'Milk', unit: 'ml', packQty: 1000, packPrice: 320, stockQty: 2000, lowStockThreshold: 500 },
  { name: 'Eggs', unit: 'pcs', packQty: 12, packPrice: 360, stockQty: 24, lowStockThreshold: 6 }
];

const postSeed = [
  {
    title: 'Welcome to Sugar Spice and Everything Nice',
    slug: 'welcome-to-sugar-spice',
    bodyMarkdown: 'We bake fresh batches at home and bring limited trays to the hostel on open nights. Check the live status banner before placing an order and pick your preferred slot.',
    tags: ['updates', 'hostel']
  },
  {
    title: 'Ingredients and Allergen Notes',
    slug: 'ingredients-and-allergen-notes',
    bodyMarkdown: 'All brownies and cookies use wheat flour, dairy butter, eggs, and dark chocolate. Our hot chocolate and cold coffee mixes contain dairy. Let us know in order notes if you have questions.',
    tags: ['ingredients', 'allergens']
  }
];

const runSeed = async () => {
  await connectDB();

  const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD inside server .env first');
    await mongoose.connection.close();
    process.exit(1);
  }

  const existingSettings = await Settings.findOne();
  if (!existingSettings) {
    await Settings.create({
      isOpen: true,
      statusNote: 'Fresh batch available tonight until stock runs out',
      nextOpenAt: 'Tonight 8 PM',
      bankName: 'Nayapay or SadaPay',
      accountTitle: 'Sugar Spice Hostel Cafe',
      accountNumber: '03000000000',
      whatsappNumber: '923000000000',
      whatsappChannelUrl: ''
    });
  }

  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await Admin.create({
      email: adminEmail,
      passwordHash,
      role: 'admin'
    });
  }

  const ingMap = {};
  for (const data of ingredientSeed) {
    let ing = await Ingredient.findOne({ name: data.name });
    if (!ing) {
      ing = await Ingredient.create(data);
    }
    ingMap[ing.name] = ing;
  }

  const productSeed = [
    {
      name: 'Fudge Brownie Slice',
      category: 'Brownies',
      description: 'Rich baked chocolate fudge brownie slice brought fresh to the hostel.',
      sellingPrice: 350,
      packagingPerPiece: 25,
      defaultBatchYield: 9,
      wastePct: 5,
      availableStock: 9,
      allergens: ['Gluten', 'Dairy', 'Eggs'],
      recipe: [
        { ingredient: ingMap['All Purpose Flour']._id, qtyPerBatch: 150 },
        { ingredient: ingMap['Sugar']._id, qtyPerBatch: 200 },
        { ingredient: ingMap['Butter']._id, qtyPerBatch: 150 },
        { ingredient: ingMap['Cocoa Powder']._id, qtyPerBatch: 60 },
        { ingredient: ingMap['Dark Chocolate']._id, qtyPerBatch: 150 },
        { ingredient: ingMap['Eggs']._id, qtyPerBatch: 3 }
      ]
    },
    {
      name: 'Chocolate Chip Cookie',
      category: 'Cookies',
      description: 'Soft center cookie packed with dark chocolate chunks.',
      sellingPrice: 250,
      packagingPerPiece: 20,
      defaultBatchYield: 10,
      wastePct: 0,
      availableStock: 10,
      allergens: ['Gluten', 'Dairy', 'Eggs'],
      recipe: [
        { ingredient: ingMap['All Purpose Flour']._id, qtyPerBatch: 250 },
        { ingredient: ingMap['Sugar']._id, qtyPerBatch: 150 },
        { ingredient: ingMap['Butter']._id, qtyPerBatch: 120 },
        { ingredient: ingMap['Dark Chocolate']._id, qtyPerBatch: 150 },
        { ingredient: ingMap['Eggs']._id, qtyPerBatch: 1 }
      ]
    },
    {
      name: 'Classic Hot Chocolate',
      category: 'Drinks',
      description: 'Pre made cocoa and dark chocolate mix warmed fresh when you order.',
      sellingPrice: 300,
      packagingPerPiece: 30,
      defaultBatchYield: 6,
      wastePct: 0,
      availableStock: 6,
      allergens: ['Dairy'],
      recipe: [
        { ingredient: ingMap['Cocoa Powder']._id, qtyPerBatch: 60 },
        { ingredient: ingMap['Sugar']._id, qtyPerBatch: 80 },
        { ingredient: ingMap['Dark Chocolate']._id, qtyPerBatch: 100 },
        { ingredient: ingMap['Milk']._id, qtyPerBatch: 1000 }
      ]
    },
    {
      name: 'Iced Chocolate Milk Coffee',
      category: 'Drinks',
      description: 'Chilled chocolate milk coffee mix prepared per order.',
      sellingPrice: 280,
      packagingPerPiece: 30,
      defaultBatchYield: 6,
      wastePct: 0,
      availableStock: 6,
      allergens: ['Dairy'],
      recipe: [
        { ingredient: ingMap['Sugar']._id, qtyPerBatch: 90 },
        { ingredient: ingMap['Dark Chocolate']._id, qtyPerBatch: 40 },
        { ingredient: ingMap['Milk']._id, qtyPerBatch: 1000 }
      ]
    }
  ];

  const createdProducts = [];
  for (const data of productSeed) {
    let product = await Product.findOne({ name: data.name });
    if (!product) {
      product = await Product.create(data);
    }
    createdProducts.push(product);
  }

  const batchCount = await Batch.countDocuments();
  if (batchCount === 0) {
    for (const product of createdProducts) {
      const populated = await Product.findById(product._id).populate('recipe.ingredient');
      let rawCost = 0;
      for (const item of populated.recipe) {
        if (item.ingredient && item.ingredient.packQty > 0) {
          rawCost += (item.ingredient.packPrice / item.ingredient.packQty) * item.qtyPerBatch;
        }
      }
      const bakedQty = populated.defaultBatchYield;
      const packagingCost = (populated.packagingPerPiece || 0) * bakedQty;
      const unitCostBase = (rawCost + packagingCost) / bakedQty;

      await Batch.create({
        product: populated._id,
        bakedQty,
        wasteQty: 0,
        rawCostSnapshot: round2(rawCost),
        packagingCostSnapshot: round2(packagingCost),
        miscOverhead: 0,
        unitCostBase: round2(unitCostBase),
        unitCostEffective: round2(unitCostBase),
        note: 'Initial starter batch'
      });
    }
  }

  for (const data of postSeed) {
    const existingPost = await Post.findOne({ slug: data.slug });
    if (!existingPost) {
      await Post.create(data);
    }
  }

  console.log('Database seed finished');
  await mongoose.connection.close();
};

runSeed().catch(async (error) => {
  console.log('Database seed failed', error.message);
  await mongoose.connection.close();
  process.exit(1);
});
const express = require('express');
const mongoose = require('mongoose');
const requireAdmin = require('../middleware/auth');
const Post = require('../models/Post');

const router = express.Router();
router.use(requireAdmin);

const VALID_CATEGORIES = ["What's New", 'Hi!', 'About Me'];

router.get('/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).lean();
    return res.json(posts);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load letters' });
  }
});

router.post('/posts', async (req, res) => {
  try {
    const data = req.body ?? {};
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    const content = typeof data.content === 'string' ? data.content.trim() : '';
    const category = VALID_CATEGORIES.includes(data.category) ? data.category : "What's New";
    const images = Array.isArray(data.images)
      ? data.images.filter((img) => typeof img === 'string' && img.trim()).slice(0, 3)
      : [];

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and letter text are required' });
    }

    const post = await Post.create({
      title,
      category,
      content,
      images,
      tags: [category],
      isPublished: true
    });

    return res.status(201).json(post);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to publish letter' });
  }
});

router.put('/posts/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid letter id' });
    }

    const data = req.body ?? {};
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    const content = typeof data.content === 'string' ? data.content.trim() : '';
    const category = VALID_CATEGORIES.includes(data.category) ? data.category : "What's New";
    const images = Array.isArray(data.images)
      ? data.images.filter((img) => typeof img === 'string' && img.trim()).slice(0, 3)
      : [];

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and letter text are required' });
    }

    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      { title, category, content, images, tags: [category] },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Letter not found' });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update letter' });
  }
});

router.delete('/posts/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid letter id' });
    }
    const deleted = await Post.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Letter not found' });
    }
    return res.json({ message: 'Letter deleted' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete letter' });
  }
});

module.exports = router;
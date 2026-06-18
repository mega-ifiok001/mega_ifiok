const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const Portfolio = require('../models/portfolio.models.js');
const upload = require('../middleware/upload.middleware');
const { adminAuth } = require('../middleware/auth.middleware');

// ── helpers ──────────────────────────────────────────────────────────────────

// Parse tags from string or array (multer sends FormData strings)
const parseTags = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((t) => t.trim()).filter(Boolean);
  return raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
};

// Delete image file from disk
const deleteImageFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(__dirname, '../uploads', filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// Build the public image URL
const imageUrl = (req, filename) =>
  filename
    ? `${req.protocol}://${req.get('host')}/uploads/${filename}`
    : null;

// ── GET /api/portfolio  (public) ─────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, search, featured } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (search) {
      const re = new RegExp(search, 'i');
      filter.$or = [{ title: re }, { description: re }, { tags: re }];
    }

    const portfolios = await Portfolio.find(filter).sort({
      order: 1,
      createdAt: -1,
    });

    // Attach full image URLs
    const data = portfolios.map((p) => ({
      ...p.toObject(),
      image: {
        url: p.image?.filename ? imageUrl(req, p.image.filename) : null,
        filename: p.image?.filename || null,
      },
    }));

    res.json({ success: true, count: data.length, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/portfolio/:id  (public) ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const portfolio = await Portfolio.findById(req.params.id);

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found',
      });
    }

    const data = {
      ...portfolio.toObject(),
      image: {
        url: portfolio.image?.filename
          ? imageUrl(req, portfolio.image.filename)
          : null,
        filename: portfolio.image?.filename || null,
      },
    };

    res.json({ success: true, data });
  } catch (err) {
    // Handle bad ObjectId
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/portfolio  (protected) ─────────────────────────────────────────
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { title, description, category, projectUrl, tags, featured, order } =
      req.body;

    // Basic required field check
    const missing = [];
    if (!title?.trim()) missing.push('title');
    if (!description?.trim()) missing.push('description');
    if (!category?.trim()) missing.push('category');

    if (missing.length) {
      // Clean up uploaded file if validation fails
      if (req.file) deleteImageFile(req.file.filename);
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`,
      });
    }

    const portfolio = await Portfolio.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      projectUrl: projectUrl?.trim() || '',
      tags: parseTags(tags),
      featured: featured === 'true' || featured === true,
      order: order ? Number(order) : 0,
      image: req.file
        ? { filename: req.file.filename, url: imageUrl(req, req.file.filename) }
        : { filename: null, url: null },
    });

    res.status(201).json({
      success: true,
      message: 'Portfolio created successfully',
      data: {
        ...portfolio.toObject(),
        image: {
          url: req.file ? imageUrl(req, req.file.filename) : null,
          filename: req.file?.filename || null,
        },
      },
    });
  } catch (err) {
    if (req.file) deleteImageFile(req.file.filename);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/portfolio/:id  (protected) ────────────────────────────────────
router.patch('/:id', adminAuth, upload.single('image'), async (req, res) => {
  try {
    const portfolio = await Portfolio.findById(req.params.id);

    if (!portfolio) {
      if (req.file) deleteImageFile(req.file.filename);
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }

    const { title, description, category, projectUrl, tags, featured, order } =
      req.body;

    // Only update fields that were sent
    if (title !== undefined) portfolio.title = title.trim();
    if (description !== undefined) portfolio.description = description.trim();
    if (category !== undefined) portfolio.category = category.trim();
    if (projectUrl !== undefined) portfolio.projectUrl = projectUrl.trim();
    if (tags !== undefined) portfolio.tags = parseTags(tags);
    if (featured !== undefined)
      portfolio.featured = featured === 'true' || featured === true;
    if (order !== undefined) portfolio.order = Number(order);

    // Replace image if a new one was uploaded
    if (req.file) {
      // Delete the old image from disk
      deleteImageFile(portfolio.image?.filename);

      portfolio.image = {
        filename: req.file.filename,
        url: imageUrl(req, req.file.filename),
      };
    }

    await portfolio.save();

    res.json({
      success: true,
      message: 'Portfolio updated successfully',
      data: {
        ...portfolio.toObject(),
        image: {
          url: portfolio.image?.filename
            ? imageUrl(req, portfolio.image.filename)
            : null,
          filename: portfolio.image?.filename || null,
        },
      },
    });
  } catch (err) {
    if (req.file) deleteImageFile(req.file.filename);

    if (err.kind === 'ObjectId') {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/portfolio/:id  (protected) ───────────────────────────────────
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const portfolio = await Portfolio.findById(req.params.id);

    if (!portfolio) {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }

    // Remove image from disk
    deleteImageFile(portfolio.image?.filename);

    await portfolio.deleteOne();

    res.json({ success: true, message: 'Portfolio deleted successfully' });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
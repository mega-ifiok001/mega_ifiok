const express = require('express');
const router = express.Router();
const Contact = require('../models/contact.models.js');

// POST /api/contact
router.post('/', async (req, res) => {
  try {
    const { name, company, email, message, budgetRange, interests } = req.body;

    // Basic validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and message are required.',
      });
    }

    // Parse interests — sent as comma-separated string or array
    let parsedInterests = [];
    if (interests) {
      parsedInterests = Array.isArray(interests)
        ? interests
        : interests.split(',').map((i) => i.trim()).filter(Boolean);
    }

    const contact = await Contact.create({
      name,
      company,
      email,
      message,
      budgetRange,
      interests: parsedInterests,
    });

    return res.status(201).json({
      success: true,
      message: 'Your message has been received. We will get back to you shortly!',
      data: contact,
    });
  } catch (error) {
    console.error('Contact form error:', error.message);

    // Mongoose validation error
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: errors.join(', ') });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.',
    });
  }
});

// GET /api/contact  — fetch all submissions (protect this in production)
router.get('/', async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// PATCH /api/contact/:id/status  — update read/replied status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['new', 'read', 'replied'];

    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found.' });
    }

    return res.status(200).json({ success: true, data: contact });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
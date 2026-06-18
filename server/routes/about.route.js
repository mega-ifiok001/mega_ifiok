const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');
const About   = require('../models/about.model');
const { adminAuth } = require('../middleware/auth.middleware');
const upload  = require('../middleware/upload.middleware');

// ── Helper: safely parse JSON or return raw value ─────────
function safeParse(value) {
  if (typeof value !== 'string') return value;
  try   { return JSON.parse(value); }
  catch { return null; }
}

// ── GET /api/about  (public) ─────────────────────────────
router.get('/', async (req, res) => {
  try {
    let about = await About.findOne();
    if (!about) about = await About.create({});
    res.json({ success: true, data: about });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/about  (protected) ────────────────────────
router.patch('/', upload.single('heroImage'), async (req, res) => {
  try {
    let about = await About.findOne();
    if (!about) about = new About({});

    const {
      headline, email, phone, personalInfoText,
      services, skills, capsuleTags,
      projectsCompleted, yearsExperience, clientSatisfaction,
      cvUrl,
    } = req.body;

    // ── Simple string fields ───────────────────────────────
    if (headline         !== undefined) about.headline         = headline.trim();
    if (email            !== undefined) about.email            = email.trim();
    if (phone            !== undefined) about.phone            = phone.trim();
    if (personalInfoText !== undefined) about.personalInfoText = personalInfoText.trim();
    if (cvUrl            !== undefined) about.cvUrl            = cvUrl.trim();

    // ── Stats ──────────────────────────────────────────────
    if (projectsCompleted  !== undefined) about.stats.projectsCompleted  = Number(projectsCompleted)  || 0;
    if (yearsExperience    !== undefined) about.stats.yearsExperience    = Number(yearsExperience)    || 0;
    if (clientSatisfaction !== undefined) about.stats.clientSatisfaction = Number(clientSatisfaction) || 0;

    // ── Services ───────────────────────────────────────────
    if (services !== undefined) {
      const parsed = safeParse(services);
      if (!parsed) {
        return res.status(400).json({ success: false, message: 'Invalid services data' });
      }
      about.services = Array.isArray(parsed)
        ? parsed.filter(s => s && String(s).trim()).map(s => String(s).trim())
        : [];
    }

    // ── Capsule Tags ───────────────────────────────────────
    if (capsuleTags !== undefined) {
      const parsed = safeParse(capsuleTags);
      if (!parsed) {
        return res.status(400).json({ success: false, message: 'Invalid capsuleTags data' });
      }
      about.capsuleTags = Array.isArray(parsed)
        ? parsed.filter(t => t && String(t).trim()).map(t => String(t).trim())
        : [];
    }

    // ── Skills (most complex — validate each entry) ────────
    if (skills !== undefined) {
      const parsed = safeParse(skills);
      if (!parsed) {
        return res.status(400).json({ success: false, message: 'Invalid skills data' });
      }

      if (!Array.isArray(parsed)) {
        return res.status(400).json({ success: false, message: 'Skills must be an array' });
      }

      // Filter + sanitise — drop entries with empty labels
      about.skills = parsed
        .filter(s => s && typeof s === 'object' && String(s.label || '').trim())
        .map((s, i) => ({
          label:      String(s.label).trim(),
          percentage: Math.min(100, Math.max(0, Number(s.percentage) || 0)),
          order:      Number(s.order ?? i),
        }));
    }

    // ── Hero image upload ──────────────────────────────────
    if (req.file) {
      if (about.heroImage && about.heroImage.startsWith('/uploads/')) {
        const old = path.join(__dirname, '..', about.heroImage);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }
      about.heroImage = `/uploads/${req.file.filename}`;
    }

    await about.save();

    res.json({
      success: true,
      message: 'About page updated successfully',
      data: about,
    });

  } catch (err) {
    if (req.file) {
      const f = path.join(__dirname, '../uploads', req.file.filename);
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    console.error('[About PATCH]', err.message);

    // Return the mongoose validation message cleanly
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
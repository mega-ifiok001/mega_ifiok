require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path'); // ← ADD THIS

const contactRoutes = require('./routes/contact.route.js');
const portfolioRoutes = require('./routes/portfolio.route.js'); // ← ADD THIS
const aboutRoutes   = require('./routes/about.route.js');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE'], // ← ADD DELETE
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve uploaded images statically ────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // ← ADD THIS

// ── Routes ──────────────────────────────────────────────────
app.use('/api/contact', contactRoutes);
app.use('/api/portfolio', portfolioRoutes); // ← ADD THIS
app.use('/api/about',   aboutRoutes);

app.get('/', (req, res) => res.send('API is running.'));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
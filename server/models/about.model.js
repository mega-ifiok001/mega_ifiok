const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  percentage: { type: Number, required: true, min: 0, max: 100 },
  order: { type: Number, default: 0 },
});

const aboutSchema = new mongoose.Schema(
  {
    headline: {
      type: String,
      trim: true,
      default: "I'm Mega — a highly rated developer based in Nigeria.",
    },
    services: {
      type: [String],
      default: ['Web Development', 'App development', 'Saas Development', 'AI Automation'],
    },
    email: { type: String, trim: true, default: 'ifiokaniebiet@gmail.com' },
    phone: { type: String, trim: true, default: '+234 812 457 9913' },
    personalInfoText: {
      type: String,
      trim: true,
      default: "Let's connect and bring your ideas to life. I'm always open to new opportunities.",
    },
    skills: { type: [skillSchema], default: [] },
    capsuleTags: {
      type: [String],
      default: ['web development', 'AI automations', 'Consulting', 'Saas Development'],
    },
    stats: {
      projectsCompleted: { type: Number, default: 87 },
      yearsExperience:   { type: Number, default: 5  },
      clientSatisfaction:{ type: Number, default: 12 },
    },
    cvUrl:    { type: String, default: 'assets/img/cv/mycv.docx' },
    heroImage:{ type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('About', aboutSchema);
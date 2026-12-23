const mongoose = require('mongoose');

const emergencySchema = new mongoose.Schema(
  {
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    location: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: { type: String, enum: ['submitted', 'in_progress', 'resolved'], default: 'submitted' },
    isDemoSimulation: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Emergency', emergencySchema);

const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['classroom', 'projector', 'laptop', 'lab_equipment', 'other'],
      required: true,
    },
    location: { type: String, trim: true, default: '' },
    quantity: { type: Number, min: 1, default: 1 },
    status: { type: String, enum: ['available', 'maintenance'], default: 'available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);

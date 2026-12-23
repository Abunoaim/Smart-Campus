const express = require('express');
const Emergency = require('../models/Emergency');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const filter = ['admin', 'staff'].includes(req.user.role) ? {} : { reportedBy: req.user._id };
    const reports = await Emergency.find(filter).populate('reportedBy', 'name email role').sort({ createdAt: -1 });
    res.json({ reports, disclaimer: 'Academic demonstration only. This form does not contact real emergency services.' });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { category, priority, location, description } = req.body;
    if (!category || !location || !description) return res.status(400).json({ message: 'Category, location and description are required.' });
    const report = await Emergency.create({ reportedBy: req.user._id, category, priority, location, description, isDemoSimulation: true });
    await report.populate('reportedBy', 'name email role');
    res.status(201).json({ report, disclaimer: 'Academic demonstration only. This form does not contact real emergency services.' });
  } catch (error) { next(error); }
});

router.patch('/:id/status', allowRoles('admin', 'staff'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['submitted', 'in_progress', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid emergency status.' });
    const report = await Emergency.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).populate('reportedBy', 'name email role');
    if (!report) return res.status(404).json({ message: 'Report not found.' });
    res.json({ report });
  } catch (error) { next(error); }
});

module.exports = router;

const express = require('express');
const Maintenance = require('../models/Maintenance');
const User = require('../models/User');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/staff', allowRoles('admin'), async (_req, res, next) => {
  try {
    const staff = await User.find({ role: 'staff' }).select('name email');
    res.json({ staff });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    let filter = { requestedBy: req.user._id };
    if (req.user.role === 'admin') filter = {};
    if (req.user.role === 'staff') filter = { assignedTo: req.user._id };
    const requests = await Maintenance.find(filter)
      .populate('requestedBy', 'name email role')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });
    res.json({ requests });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, location, description } = req.body;
    if (!title || !location || !description) return res.status(400).json({ message: 'Title, location and description are required.' });
    const request = await Maintenance.create({ requestedBy: req.user._id, title, location, description });
    await request.populate('requestedBy', 'name email role');
    res.status(201).json({ request });
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const request = await Maintenance.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Maintenance request not found.' });

    if (req.user.role === 'admin') {
      if (req.body.assignedTo) {
        const staff = await User.findOne({ _id: req.body.assignedTo, role: 'staff' });
        if (!staff) return res.status(400).json({ message: 'Select a valid staff account.' });
        request.assignedTo = staff._id;
        request.status = 'assigned';
      }
      if (req.body.status && ['pending', 'assigned', 'in_progress', 'completed'].includes(req.body.status)) {
        request.status = req.body.status;
      }
    } else if (req.user.role === 'staff' && String(request.assignedTo) === String(req.user._id)) {
      if (!['in_progress', 'completed'].includes(req.body.status)) {
        return res.status(400).json({ message: 'Staff can mark a task in progress or completed.' });
      }
      request.status = req.body.status;
    } else {
      return res.status(403).json({ message: 'Only an administrator or assigned staff member can update this request.' });
    }

    await request.save();
    await request.populate([{ path: 'requestedBy', select: 'name email role' }, { path: 'assignedTo', select: 'name email' }]);
    res.json({ request });
  } catch (error) { next(error); }
});

module.exports = router;

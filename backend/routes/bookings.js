const express = require('express');
const Booking = require('../models/Booking');
const Resource = require('../models/Resource');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const filter = ['admin', 'teacher'].includes(req.user.role) ? {} : { user: req.user._id };
    const bookings = await Booking.find(filter)
      .populate('resource', 'name category location')
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('student', 'teacher'), async (req, res, next) => {
  try {
    const { resource, startTime, endTime, purpose } = req.body;
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (!resource || !startTime || !endTime || !purpose || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ message: 'Choose a resource, valid start/end times and a purpose.' });
    }

    const foundResource = await Resource.findById(resource);
    if (!foundResource || foundResource.status !== 'available') {
      return res.status(404).json({ message: 'This resource is not available.' });
    }

    // Simple overlap check: pending and approved bookings block the same resource/time.
    const conflict = await Booking.findOne({
      resource,
      status: { $in: ['pending', 'approved'] },
      startTime: { $lt: end },
      endTime: { $gt: start },
    });
    if (conflict) return res.status(409).json({ message: 'This resource already has a booking during that time.' });

    const booking = await Booking.create({ resource, user: req.user._id, startTime: start, endTime: end, purpose });
    const populated = await booking.populate([{ path: 'resource', select: 'name category location' }, { path: 'user', select: 'name email role' }]);
    res.status(201).json({ booking: populated });
  } catch (error) { next(error); }
});

router.patch('/:id/status', allowRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be approved or rejected.' });
    const booking = await Booking.findById(req.params.id).populate('resource', 'name');
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (req.user.role === 'teacher' && String(booking.user) === String(req.user._id)) {
      return res.status(403).json({ message: 'You cannot approve your own booking.' });
    }
    if (booking.status !== 'pending') return res.status(400).json({ message: 'Only pending bookings can be reviewed.' });
    booking.status = status;
    await booking.save();
    await booking.populate('user', 'name email role');
    res.json({ booking });
  } catch (error) { next(error); }
});

module.exports = router;

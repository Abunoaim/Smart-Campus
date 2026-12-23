const express = require('express');
const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const Emergency = require('../models/Emergency');
const Maintenance = require('../models/Maintenance');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const bookingFilter = ['admin', 'teacher'].includes(req.user.role) ? {} : { user: req.user._id };
    const emergencyFilter = ['admin', 'staff'].includes(req.user.role) ? {} : { reportedBy: req.user._id };
    let maintenanceFilter = { requestedBy: req.user._id };
    if (req.user.role === 'admin') maintenanceFilter = {};
    if (req.user.role === 'staff') maintenanceFilter = { assignedTo: req.user._id };

    const [resources, bookings, pendingBookings, emergencies, openEmergencies, maintenance, openMaintenance] = await Promise.all([
      Resource.countDocuments(),
      Booking.countDocuments(bookingFilter),
      Booking.countDocuments({ ...bookingFilter, status: 'pending' }),
      Emergency.countDocuments(emergencyFilter),
      Emergency.countDocuments({ ...emergencyFilter, status: { $ne: 'resolved' } }),
      Maintenance.countDocuments(maintenanceFilter),
      Maintenance.countDocuments({ ...maintenanceFilter, status: { $ne: 'completed' } }),
    ]);

    res.json({ stats: { resources, bookings, pendingBookings, emergencies, openEmergencies, maintenance, openMaintenance } });
  } catch (error) { next(error); }
});

module.exports = router;

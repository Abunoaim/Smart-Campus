const express = require('express');
const Resource = require('../models/Resource');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 });
    res.json({ resources });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('admin'), async (req, res, next) => {
  try {
    const { name, category, location, quantity } = req.body;
    if (!name || !category) return res.status(400).json({ message: 'Resource name and category are required.' });
    const resource = await Resource.create({ name, category, location, quantity: Number(quantity) || 1 });
    res.status(201).json({ resource });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('admin'), async (req, res, next) => {
  try {
    const resource = await Resource.findByIdAndDelete(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found.' });
    res.json({ message: 'Resource deleted.' });
  } catch (error) { next(error); }
});

module.exports = router;

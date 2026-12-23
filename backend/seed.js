require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Resource = require('./models/Resource');
const connectDatabase = require('./config/db');

async function seed() {
  await connectDatabase();

  const demoUsers = [
    { name: 'Campus Administrator', email: 'admin@campus.edu', role: 'admin' },
    { name: 'Demo Teacher', email: 'teacher@campus.edu', role: 'teacher' },
    { name: 'Demo Student', email: 'student@campus.edu', role: 'student' },
    { name: 'Maintenance Staff', email: 'staff@campus.edu', role: 'staff' },
  ];

  for (const details of demoUsers) {
    const exists = await User.findOne({ email: details.email });
    if (!exists) {
      await User.create({ ...details, password: 'Campus@123' });
      console.log(`[SEED] Created ${details.role}: ${details.email}`);
    }
  }

  const demoResources = [
    { name: 'Projector A', category: 'projector', location: 'Academic Building · Room 301', quantity: 1 },
    { name: 'Laptop Set', category: 'laptop', location: 'CSE Lab · Room 402', quantity: 10 },
    { name: 'Multimedia Classroom', category: 'classroom', location: 'Academic Building · Room 205', quantity: 1 },
    { name: 'Electronics Lab Kit', category: 'lab_equipment', location: 'EEE Lab · Room 104', quantity: 5 },
  ];

  for (const item of demoResources) {
    const exists = await Resource.findOne({ name: item.name });
    if (!exists) await Resource.create(item);
  }

  console.log('[SEED] Demo data is ready. Demo password: Campus@123');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('[SEED ERROR]', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

const mongoose = require('mongoose');

async function connectDatabase() {
  // MONGO_URI is accepted as a legacy alias to avoid the naming mismatch
  // present in the previous project version.
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<cluster-host>')) {
    throw new Error(
      'MongoDB connection is not configured. Add your real Atlas connection string to backend/.env as MONGODB_URI.'
    );
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`[DATABASE] Connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDatabase;


require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`[SERVER] API running at http://localhost:${PORT}/api`);
  });
}

start().catch(error => {
  console.error('[STARTUP ERROR]', error.message);
  process.exit(1);
});

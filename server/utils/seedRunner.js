require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabaseIfEmpty } = require('./seedService');

async function run() {
  const force = process.argv.includes('--force');
  await connectDB();
  const result = await seedDatabaseIfEmpty(force);
  console.log('[Seed]', result);
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});

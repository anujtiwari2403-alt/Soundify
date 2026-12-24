const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  const mongoUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    (process.env.NODE_ENV === 'production' ? '' : 'mongodb://127.0.0.1:27017/soundify');

  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required in production.');
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: process.env.NODE_ENV === 'production' ? 10000 : 2500,
    });
    console.log(`[DB] Connected to MongoDB`);
    return { mode: 'external', uri: mongoUri };
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[DB] Failed to connect to production MongoDB Atlas:', err.message);
      throw err;
    }

    console.warn(`[DB] Local MongoDB not reachable (${err.message}). Starting embedded MongoDB...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.data', 'mongodb');
    fs.mkdirSync(dbPath, { recursive: true });

    try {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'soundify',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
    } catch (persistErr) {
      console.warn('[DB] Falling back to ephemeral in-memory MongoDB:', persistErr.message);
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'soundify' },
      });
    }

    const uri = memoryServer.getUri('soundify');
    await mongoose.connect(uri);
    console.log(`[DB] Connected to embedded MongoDB at ${uri}`);
    return { mode: 'embedded', uri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };

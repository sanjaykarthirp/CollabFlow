const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const reset = async () => {
  try {
    console.log('Connecting to database...');
    await connectDB();
    
    const db = mongoose.connection.db;
    
    // Get all collections
    const collections = await db.listCollections().toArray();
    console.log(`Found ${collections.length} collections. Dropping...`);
    
    for (let col of collections) {
      await db.collection(col.name).drop();
      console.log(`Dropped collection: ${col.name}`);
    }
    
    console.log('Database dropped successfully. Bootstrapping seed data...');
    const seedDatabase = require('./config/seed');
    await seedDatabase();
    
    console.log('Reseed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Reset error:', error.message);
    process.exit(1);
  }
};

reset();

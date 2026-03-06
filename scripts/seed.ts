import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI not set');

  await mongoose.connect(uri);
  console.log('✅ Connected to MongoDB');

  // Dynamically import model after connection
  const { default: Admin } = await import('../models/Admin');

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env.local');
  }

  const existing = await Admin.findOne({ username });
  if (existing) {
    console.log('⚠️  Admin already exists — skipping. Delete from DB to re-seed.');
    await mongoose.disconnect();
    return;
  }

  const hashed = await bcrypt.hash(password, 12);
  await Admin.create({ username, password: hashed });

  console.log(`✅ Admin "${username}" created successfully`);
  console.log('✅ You can now remove ADMIN_USERNAME and ADMIN_PASSWORD from .env.local');
  await mongoose.disconnect();
}

seed().catch((e) => {
  console.error('❌ Seed failed:', e);
  process.exit(1);
});
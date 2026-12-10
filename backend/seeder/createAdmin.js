import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const run = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file first.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);

    const email = ADMIN_EMAIL.toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
      existing.role = 'admin';
      await existing.save({ validateBeforeSave: false });
      console.log(`Existing user ${email} is now an admin.`);
    } else {
      await User.create({
        name: ADMIN_NAME || 'Admin',
        email,
        password: ADMIN_PASSWORD,
        role: 'admin',
      });
      console.log(`Admin created: ${email}`);
    }
  } catch (error) {
    console.error('Seeder failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
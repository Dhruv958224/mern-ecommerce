import 'dotenv/config';
import mongoose from 'mongoose';
import Coupon from '../models/Coupon.js';

const coupons = [
  {
    code: 'WELCOME10',
    description: '10% off up to ₹500 on orders above ₹999',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 500,
    minOrderAmount: 999,
  },
  {
    code: 'FLAT200',
    description: 'Flat ₹200 off on orders above ₹1,999',
    discountType: 'fixed',
    discountValue: 200,
    minOrderAmount: 1999,
  },
  {
    code: 'BIGSAVE',
    description: '₹1,000 off on orders above ₹9,999',
    discountType: 'fixed',
    discountValue: 1000,
    minOrderAmount: 9999,
  },
];

const run = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run the coupon seeder in production.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const c of coupons) {
      await Coupon.findOneAndUpdate(
        { code: c.code },
        { $set: { ...c, isActive: true }, $setOnInsert: { usedCount: 0 } },
        { upsert: true }
      );
    }
    console.log(`Coupons ready: ${coupons.map((c) => c.code).join(', ')}`);
  } catch (error) {
    console.error('Coupon seeder failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
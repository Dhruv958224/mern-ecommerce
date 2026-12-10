import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';

const run = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run this script in production.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Units sold = quantities in orders that are not cancelled
    const sales = await Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', qty: { $sum: '$items.quantity' } } },
    ]);

    await Product.updateMany({}, { $set: { sold: 0 } });
    if (sales.length) {
      await Product.bulkWrite(
        sales.map((s) => ({
          updateOne: { filter: { _id: s._id }, update: { $set: { sold: s.qty } } },
        }))
      );
    }

    // Rating and review count come from real reviews only
    const ratings = await Review.aggregate([
      { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    await Product.updateMany({}, { $set: { rating: 0, numReviews: 0 } });
    if (ratings.length) {
      await Product.bulkWrite(
        ratings.map((r) => ({
          updateOne: {
            filter: { _id: r._id },
            update: { $set: { rating: Math.round(r.avg * 10) / 10, numReviews: r.count } },
          },
        }))
      );
    }

    console.log(
      `Done. ${sales.length} product(s) have real sales and ${ratings.length} have real reviews. Everything else is now 0.`
    );
  } catch (error) {
    console.error('Reset failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
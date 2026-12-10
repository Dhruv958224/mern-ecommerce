import 'dotenv/config';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import slugify from '../utils/slugify.js';
import { categories, products } from './catalogData.js';

const SIZES = {
  men: ['S', 'M', 'L', 'XL'],
  women: ['S', 'M', 'L', 'XL'],
  kids: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
  footwear: ['6', '7', '8', '9', '10'],
};
const FASHION_COLORS = ['Black', 'Navy', 'Grey'];
const BG = ['4f46e5', '0f766e', 'be123c'];

const placeholder = (text, bg) =>
  `https://placehold.co/800x800/${bg}/ffffff/png?text=${encodeURIComponent(text)}`;

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const run = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run the catalog seeder in production.');
    process.exit(1);
  }

  const destroyOnly = process.argv.includes('--destroy');

  try {
    await mongoose.connect(process.env.MONGO_URI);

    await Promise.all([Review.deleteMany(), Product.deleteMany(), Category.deleteMany()]);
    console.log('Existing categories, products and reviews removed.');

    if (destroyOnly) return;

    const createdCategories = await Category.insertMany(
      categories.map((c, i) => ({ ...c, sortOrder: i, image: placeholder(c.name, '6366f1') }))
    );
    const bySlug = Object.fromEntries(createdCategories.map((c) => [c.slug, c]));

    const docs = products.map(([catSlug, name, brand, price, mrp, stock, sold, featured, description]) => ({
      name,
      slug: slugify(name),
      description,
      price,
      mrp,
      category: bySlug[catSlug]._id,
      brand,
      images: BG.map((bg) => placeholder(name, bg)),
      sizes: SIZES[catSlug] || [],
      colors: SIZES[catSlug] ? FASHION_COLORS : [],
      tags: [catSlug, brand.toLowerCase()],
      stock,
      sold: 0,
      isFeatured: featured,

    }));

    await Product.insertMany(docs);
    console.log(`Created ${createdCategories.length} categories and ${docs.length} products.`);
  } catch (error) {
    console.error('Catalog seeder failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
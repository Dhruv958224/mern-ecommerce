import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { UPLOAD_ROOT, deleteUploadedFile } from '../utils/files.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(__dirname, 'product-images');
const EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const files = fs.readdirSync(SOURCE).filter((f) => EXTS.includes(path.extname(f).toLowerCase()));
    const bySlug = new Map(files.map((f) => [path.parse(f).name.toLowerCase(), f]));

    const targetDir = path.join(UPLOAD_ROOT, 'products');
    fs.mkdirSync(targetDir, { recursive: true });

    const categories = await Category.find();
    let updated = 0;
    const skipped = [];

    for (const category of categories) {
      const file = bySlug.get(category.slug);
      if (!file) {
        skipped.push(category.slug);
        continue;
      }

      // One copy of the file per category, shared by its products
      const ext = path.extname(file).toLowerCase().replace('.jpeg', '.jpg');
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.copyFileSync(path.join(SOURCE, file), path.join(targetDir, name));
      const url = `/uploads/products/${name}`;

      const products = await Product.find({ category: category._id }).select('images');
      for (const p of products) {
        await Product.updateOne({ _id: p._id }, { $set: { images: [url] } });
      }
      // Remove old local files (placeholder URLs are ignored)
      const old = [...new Set(products.flatMap((p) => p.images))];
      await Promise.all(old.map(deleteUploadedFile));

      updated += products.length;
    }

    console.log(`Updated ${updated} products.`);
    if (skipped.length) console.log(`No image for categories: ${skipped.join(', ')}`);
  } catch (error) {
    console.error('Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
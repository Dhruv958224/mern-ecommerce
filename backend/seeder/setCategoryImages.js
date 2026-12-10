import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import { UPLOAD_ROOT, deleteUploadedFile } from '../utils/files.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(__dirname, 'category-images');
const EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_SIZE = 5 * 1024 * 1024;

const run = async () => {
  if (!fs.existsSync(SOURCE)) {
    console.error('Folder not found: backend/seeder/category-images');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const categories = await Category.find();
    if (categories.length === 0) {
      console.error('No categories found. Run "npm run seed:catalog" first.');
      process.exitCode = 1;
      return;
    }

    const files = fs.readdirSync(SOURCE).filter((f) => EXTS.includes(path.extname(f).toLowerCase()));
    const bySlug = new Map(files.map((f) => [path.parse(f).name.toLowerCase(), f]));

    const targetDir = path.join(UPLOAD_ROOT, 'categories');
    fs.mkdirSync(targetDir, { recursive: true });

    const updated = [];
    const missing = [];

    for (const category of categories) {
      const file = bySlug.get(category.slug);
      if (!file) {
        missing.push(category.slug);
        continue;
      }

      const source = path.join(SOURCE, file);
      if (fs.statSync(source).size > MAX_SIZE) {
        console.warn(`Skipped ${file}: larger than 5MB`);
        missing.push(category.slug);
        continue;
      }

      // Same naming style as admin uploads
      const ext = path.extname(file).toLowerCase().replace('.jpeg', '.jpg');
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.copyFileSync(source, path.join(targetDir, name));

      const oldImage = category.image;
      await Category.updateOne({ _id: category._id }, { $set: { image: `/uploads/categories/${name}` } });
      await deleteUploadedFile(oldImage); // ignores placeholder URLs, removes old local files

      updated.push(category.slug);
    }

    const known = new Set(categories.map((c) => c.slug));
    const unused = [...bySlug.keys()].filter((s) => !known.has(s));

    console.log(`Updated ${updated.length} categories: ${updated.join(', ') || 'none'}`);
    if (missing.length) console.log(`No usable image for: ${missing.join(', ')}`);
    if (unused.length) console.log(`Files that match no category (check the names): ${unused.join(', ')}`);
  } catch (error) {
    console.error('Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
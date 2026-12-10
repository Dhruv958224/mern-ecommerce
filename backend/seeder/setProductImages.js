import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { UPLOAD_ROOT, deleteUploadedFile } from '../utils/files.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(__dirname, 'product-images');
const EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 5;

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const products = await Product.find().select('name slug images');
    if (products.length === 0) {
      console.error('No products found. Run "npm run seed:catalog" first.');
      process.exitCode = 1;
      return;
    }

    // Prints the file names this script expects, then stops
    if (process.argv.includes('--list')) {
      console.log('Put files in backend/seeder/product-images/ named like this:\n');
      products.forEach((p) => console.log(`${p.slug}.jpg   (extras: ${p.slug}-2.jpg, ${p.slug}-3.jpg ...)`));
      return;
    }

    if (!fs.existsSync(SOURCE)) {
      console.error('Folder not found: backend/seeder/product-images');
      process.exitCode = 1;
      return;
    }

    const known = new Set(products.map((p) => p.slug));
    const found = new Map(); // slug -> [{ index, file }]
    const unmatched = [];

    for (const file of fs.readdirSync(SOURCE)) {
      if (!EXTS.includes(path.extname(file).toLowerCase())) continue;
      const base = path.parse(file).name.toLowerCase();

      let slug = null;
      let index = 1;
      if (known.has(base)) {
        slug = base; // exact slug = main image
      } else {
        const m = base.match(/^(.*)-([2-5])$/); // slug-2 ... slug-5 = extra images
        if (m && known.has(m[1])) {
          slug = m[1];
          index = Number(m[2]);
        }
      }

      if (!slug) unmatched.push(file);
      else found.set(slug, [...(found.get(slug) || []), { index, file }]);
    }

    const targetDir = path.join(UPLOAD_ROOT, 'products');
    fs.mkdirSync(targetDir, { recursive: true });

    let updated = 0;
    for (const product of products) {
      const list = (found.get(product.slug) || [])
        .sort((a, b) => a.index - b.index)
        .slice(0, MAX_IMAGES);
      if (list.length === 0) continue;

      const urls = [];
      for (const { file } of list) {
        const source = path.join(SOURCE, file);
        if (fs.statSync(source).size > MAX_SIZE) {
          console.warn(`Skipped ${file}: larger than 5MB`);
          continue;
        }
        const ext = path.extname(file).toLowerCase().replace('.jpeg', '.jpg');
        const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        fs.copyFileSync(source, path.join(targetDir, name));
        urls.push(`/uploads/products/${name}`);
      }
      if (urls.length === 0) continue;

      const old = product.images;
      await Product.updateOne({ _id: product._id }, { $set: { images: urls } });
      await Promise.all(old.map(deleteUploadedFile)); // removes old local files, ignores placeholder URLs
      updated += 1;
    }

    const without = products.filter((p) => !found.has(p.slug)).map((p) => p.slug);
    console.log(`Updated ${updated} of ${products.length} products.`);
    if (without.length) console.log(`Still using placeholders (${without.length}): ${without.join(', ')}`);
    if (unmatched.length) console.log(`Files that match no product (check the names): ${unmatched.join(', ')}`);
  } catch (error) {
    console.error('Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
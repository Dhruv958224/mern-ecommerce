import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { UPLOAD_ROOT } from '../utils/files.js';

// Extension comes from the MIME type, never from the user's filename
const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const makeUploader = (folder) => {
  const dir = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) =>
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype]}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED[file.mimetype]) return cb(null, true);
      const err = new Error('Only JPG, PNG and WEBP images are allowed');
      err.isUploadError = true;
      cb(err);
    },
  });
};

// Form field names: products use "images" (up to 5), categories use "image"
export const uploadProductImages = makeUploader('products').array('images', 5);
export const uploadCategoryImage = makeUploader('categories').single('image');
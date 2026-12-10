import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const FOLDERS = ['products', 'categories'];

// Deletes a locally stored image by its public URL (e.g. /uploads/products/abc.jpg).
// External URLs (like seeded placeholders) are ignored. path.basename blocks path tricks.
export const deleteUploadedFile = async (url) => {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const [folder, name] = url.slice('/uploads/'.length).split('/');
  if (!FOLDERS.includes(folder) || !name) return;
  await fs.promises.unlink(path.join(UPLOAD_ROOT, folder, path.basename(name))).catch(() => {});
};

// Removes files multer saved for a request that ended up failing
export const cleanupRequestFiles = (req) => {
  let files = [];
  if (Array.isArray(req.files)) files = req.files;
  else if (req.files) files = Object.values(req.files).flat();
  else if (req.file) files = [req.file];
  files.forEach((f) => fs.promises.unlink(f.path).catch(() => {}));
};
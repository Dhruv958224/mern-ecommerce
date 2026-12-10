import express from 'express';
import {
  listCategories,
  listAllCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { admin } from '../middleware/adminMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uploadCategoryImage } from '../middleware/uploadMiddleware.js';
import { categoryRules, categoryUpdateRules } from '../validators/catalogValidators.js';

const router = express.Router();

router.get('/', listCategories);
router.get('/admin/all', protect, admin, listAllCategories); // must come before /:slug
router.get('/:slug', getCategory);

// Upload runs before validation because the form is multipart
router.post('/', protect, admin, uploadCategoryImage, categoryRules, validate, createCategory);
router.put('/:id', protect, admin, uploadCategoryImage, categoryUpdateRules, validate, updateCategory);
router.delete('/:id', protect, admin, deleteCategory);

export default router;
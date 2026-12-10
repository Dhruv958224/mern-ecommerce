import express from 'express';
import {
  listProducts,
  listAdminProducts,
  getBrands,
  getProduct,
  getAdminProduct,
  getRelatedProducts,
  createProduct,
  updateProduct,
  updateStock,
  deleteProduct,
} from '../controllers/productController.js';
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { admin } from '../middleware/adminMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uploadProductImages } from '../middleware/uploadMiddleware.js';
import {
  productRules,
  productUpdateRules,
  stockRules,
  reviewRules,
} from '../validators/catalogValidators.js';

const router = express.Router();

router.get('/', listProducts);

// Admin read routes (must come before /:idOrSlug)
router.get('/admin/all', protect, admin, listAdminProducts);
router.get('/admin/:id', protect, admin, getAdminProduct);
router.get('/brands', getBrands);

router.post('/', protect, admin, uploadProductImages, productRules, validate, createProduct);

router.get('/:idOrSlug', getProduct);
router.get('/:idOrSlug/related', getRelatedProducts);

router.put('/:id', protect, admin, uploadProductImages, productUpdateRules, validate, updateProduct);
router.patch('/:id/stock', protect, admin, stockRules, validate, updateStock);
router.delete('/:id', protect, admin, deleteProduct);

// Reviews
router.get('/:idOrSlug/reviews', getProductReviews);
router.post('/:idOrSlug/reviews', protect, reviewRules, validate, createReview);
router.put('/:idOrSlug/reviews/:reviewId', protect, reviewRules, validate, updateReview);
router.delete('/:idOrSlug/reviews/:reviewId', protect, deleteReview);

export default router;
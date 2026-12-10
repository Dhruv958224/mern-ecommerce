import express from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { wishlistAddRules, wishlistRemoveRules } from '../validators/cartValidators.js';

const router = express.Router();

router.use(protect);

router.get('/', getWishlist);
router.post('/', wishlistAddRules, validate, addToWishlist);
router.delete('/:productId', wishlistRemoveRules, validate, removeFromWishlist);

export default router;
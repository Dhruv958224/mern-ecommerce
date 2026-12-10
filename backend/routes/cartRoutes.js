import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  addToCartRules,
  updateCartItemRules,
  cartItemIdRules,
} from '../validators/cartValidators.js';

const router = express.Router();

router.use(protect); // every cart route needs a login

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', addToCartRules, validate, addToCart);
router.put('/items/:itemId', updateCartItemRules, validate, updateCartItem);
router.delete('/items/:itemId', cartItemIdRules, validate, removeCartItem);

export default router;
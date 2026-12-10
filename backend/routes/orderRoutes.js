import express from 'express';
import {
  previewOrder,
  placeOrder,
  getMyOrders,
  getOrder,
  cancelMyOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { admin } from '../middleware/adminMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  orderIdRule,
  previewRules,
  placeOrderRules,
  cancelRules,
  statusRules,
} from '../validators/orderValidators.js';

const router = express.Router();

router.use(protect);

// Fixed paths must come before /:id
router.post('/preview', previewRules, validate, previewOrder);
router.post('/', placeOrderRules, validate, placeOrder);
router.get('/my', getMyOrders);

router.get('/:id', orderIdRule, validate, getOrder);
router.put('/:id/cancel', cancelRules, validate, cancelMyOrder);
router.patch('/:id/status', admin, statusRules, validate, updateOrderStatus);

export default router;
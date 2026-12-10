import { body, param } from 'express-validator';
import { ORDER_STATUSES } from '../config/shop.js';

// Accepts a MongoDB id or an order number like SS-20261205-K7M2QX
export const orderIdRule = param('id')
  .custom((v) => /^[a-f\d]{24}$/i.test(v) || /^SS-\d{8}-[A-Z0-9]{6}$/i.test(v))
  .withMessage('Invalid order id');

export const previewRules = [
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 })
    .withMessage('Invalid coupon code'),
];

export const placeOrderRules = [
  body('addressId').isMongoId().withMessage('Please select a valid delivery address'),
  body('paymentMethod').optional().equals('COD')
    .withMessage('Only Cash on Delivery is available right now'),
  ...previewRules,
  body('expectedTotal').optional().isFloat({ min: 0 }).withMessage('Invalid total'),
];

export const cancelRules = [
  orderIdRule,
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 })
    .withMessage('Reason cannot exceed 200 characters'),
];

export const statusRules = [
  orderIdRule,
  body('status').isIn(ORDER_STATUSES).withMessage('Invalid status'),
  body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 })
    .withMessage('Note cannot exceed 200 characters'),
];
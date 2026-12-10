import { body, param } from 'express-validator';

export const addToCartRules = [
  body('productId').isMongoId().withMessage('A valid product is required'),
  body('quantity').optional().isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10'),
  body('size').optional().isString().trim().isLength({ max: 20 }).withMessage('Invalid size'),
  body('color').optional().isString().trim().isLength({ max: 30 }).withMessage('Invalid colour'),
];

export const updateCartItemRules = [
  param('itemId').isMongoId().withMessage('Invalid cart item'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10'),
];

export const cartItemIdRules = [param('itemId').isMongoId().withMessage('Invalid cart item')];

export const wishlistAddRules = [
  body('productId').isMongoId().withMessage('A valid product is required'),
];

export const wishlistRemoveRules = [
  param('productId').isMongoId().withMessage('Invalid product'),
];
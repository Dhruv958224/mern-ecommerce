import { body, query, param } from 'express-validator';

const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;

const dateQuery = (name) =>
  query(name)
    .optional({ values: 'falsy' })
    .matches(DATE_RX).withMessage(`${name} must be a date like 2026-12-07`)
    .bail()
    .isISO8601({ strict: true }).withMessage(`${name} is not a valid date`);

export const adminOrderListRules = [dateQuery('from'), dateQuery('to')];

export const userIdRule = param('id').isMongoId().withMessage('Invalid user id');

export const userStatusRules = [
  userIdRule,
  body('isActive').isBoolean().withMessage('isActive must be true or false'),
];

export const userRoleRules = [
  userIdRule,
  body('role').isIn(['customer', 'admin']).withMessage('Role must be "customer" or "admin"'),
];

// Max 50 per request: the JSON body limit is 10 KB
export const bulkStockRules = [
  body('updates').isArray({ min: 1, max: 50 }).withMessage('Send between 1 and 50 stock updates'),
  body('updates.*.productId').isMongoId().withMessage('Each update needs a valid productId'),
  body('updates.*.stock').isInt({ min: 0, max: 1000000 }).withMessage('Stock must be a whole number, 0 or more'),
];

// ---- Coupons ----
const couponId = param('id').isMongoId().withMessage('Invalid coupon id');

const couponFields = (isUpdate) => {
  const maybe = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    body('description').optional().isString().trim()
      .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters'),
    maybe(body('discountType')).isIn(['percent', 'fixed'])
      .withMessage('Discount type must be "percent" or "fixed"'),
    maybe(body('discountValue')).isFloat({ gt: 0 }).withMessage('Discount must be greater than 0')
      .bail()
      .custom((v, { req }) => req.body.discountType !== 'percent' || Number(v) <= 100)
      .withMessage('A percentage discount cannot exceed 100'),
    body('maxDiscount').optional({ values: 'falsy' }).isFloat({ min: 0 })
      .withMessage('Maximum discount must be 0 or more'),
    body('minOrderAmount').optional({ values: 'falsy' }).isFloat({ min: 0 })
      .withMessage('Minimum order amount must be 0 or more'),
    body('usageLimit').optional({ values: 'falsy' }).isInt({ min: 0 })
      .withMessage('Usage limit must be a whole number, 0 or more'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  ];
};

export const couponCreateRules = [
  body('code')
    .isString().withMessage('Coupon code is required')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_-]{3,30}$/)
    .withMessage('Code must be 3 to 30 characters: letters, numbers, - or _'),
  ...couponFields(false),
  body('expiresAt').optional({ values: 'falsy' })
    .isISO8601().withMessage('Expiry must be a valid date')
    .bail()
    .custom((v) => new Date(v) > new Date()).withMessage('Expiry date must be in the future'),
];

export const couponUpdateRules = [
  couponId,
  ...couponFields(true),
  body('expiresAt').optional({ values: 'falsy' }).isISO8601().withMessage('Expiry must be a valid date'),
];

export const couponIdRules = [couponId];
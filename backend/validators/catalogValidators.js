import { body } from 'express-validator';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// For update requests every field is optional
const maybe = (chain, isUpdate) => (isUpdate ? chain.optional() : chain);

const buildCategoryRules = (isUpdate) => [
  maybe(body('name'), isUpdate)
    .isString().withMessage('Category name is required')
    .trim()
    .notEmpty().withMessage('Category name is required')
    .isLength({ max: 60 }).withMessage('Category name cannot exceed 60 characters'),
  body('description').optional().isString().trim()
    .isLength({ max: 300 }).withMessage('Description cannot exceed 300 characters'),
  body('group').optional().isIn(['fashion', 'electronics'])
    .withMessage('Group must be "fashion" or "electronics"'),
  body('sortOrder').optional().isInt({ min: 0, max: 999 }).withMessage('Sort order must be 0 to 999'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  body('slug').optional({ values: 'falsy' }).matches(slugRegex)
    .withMessage('Slug can only contain lowercase letters, numbers and hyphens'),
];

const buildProductRules = (isUpdate) => [
  maybe(body('name'), isUpdate)
    .isString().withMessage('Product name is required')
    .trim()
    .notEmpty().withMessage('Product name is required')
    .isLength({ max: 150 }).withMessage('Name cannot exceed 150 characters'),
  maybe(body('description'), isUpdate)
    .isString().withMessage('Description is required')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ max: 3000 }).withMessage('Description cannot exceed 3000 characters'),
  maybe(body('price'), isUpdate)
    .isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('mrp').optional({ values: 'falsy' })
    .isFloat({ gt: 0 }).withMessage('MRP must be greater than 0'),
  maybe(body('category'), isUpdate)
    .isMongoId().withMessage('A valid category is required'),
  maybe(body('stock'), isUpdate)
    .isInt({ min: 0 }).withMessage('Stock must be a whole number, 0 or more'),
  body('lowStockThreshold').optional({ values: 'falsy' })
    .isInt({ min: 0 }).withMessage('Low stock threshold must be a whole number, 0 or more'),
  body('brand').optional().isString().trim()
    .isLength({ max: 60 }).withMessage('Brand cannot exceed 60 characters'),
  body('isFeatured').optional().isBoolean().withMessage('isFeatured must be true or false'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
];

export const categoryRules = buildCategoryRules(false);
export const categoryUpdateRules = buildCategoryRules(true);
export const productRules = buildProductRules(false);
export const productUpdateRules = buildProductRules(true);

export const stockRules = [
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a whole number, 0 or more'),
];

export const reviewRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment')
    .isString().withMessage('Review comment is required')
    .trim()
    .notEmpty().withMessage('Review comment is required')
    .isLength({ max: 1000 }).withMessage('Review cannot exceed 1000 characters'),
];
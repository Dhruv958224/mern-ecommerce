import { body } from 'express-validator';

export const addressRules = [
  body('fullName').isString().trim().notEmpty().withMessage('Full name is required')
    .isLength({ max: 60 }).withMessage('Name cannot exceed 60 characters'),
  body('phone').isString().trim().matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit mobile number'),
  body('line1').isString().trim().notEmpty().withMessage('Address line 1 is required')
    .isLength({ max: 120 }).withMessage('Address line 1 cannot exceed 120 characters'),
  body('line2').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 120 }).withMessage('Address line 2 cannot exceed 120 characters'),
  body('city').isString().trim().notEmpty().withMessage('City is required')
    .isLength({ max: 60 }).withMessage('City cannot exceed 60 characters'),
  body('state').isString().trim().notEmpty().withMessage('State is required')
    .isLength({ max: 60 }).withMessage('State cannot exceed 60 characters'),
  body('postalCode').isString().trim().matches(/^[1-9]\d{5}$/)
    .withMessage('Enter a valid 6-digit PIN code'),
  body('addressType').optional().isIn(['home', 'work', 'other'])
    .withMessage('Address type must be home, work or other'),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be true or false'),
];
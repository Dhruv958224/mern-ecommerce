import { body } from 'express-validator';

// Both fields are optional so either can be updated alone. An empty phone clears it.
export const profileRules = [
  body('name').optional().isString().withMessage('Name must be text')
    .trim()
    .notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
  body('phone').optional({ values: 'falsy' }).isString().trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
];
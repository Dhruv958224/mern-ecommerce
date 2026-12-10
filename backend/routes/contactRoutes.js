import express from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { sendContactMessage } from '../controllers/contactController.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages sent, please try again later' },
});

const rules = [
  body('name').isString().trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 80 }).withMessage('Name cannot exceed 80 characters'),
  body('email').isString().trim().isEmail().withMessage('Please provide a valid email'),
  body('subject').isString().trim().notEmpty().withMessage('Subject is required')
    .isLength({ max: 120 }).withMessage('Subject cannot exceed 120 characters')
    .custom((v) => !/[\r\n]/.test(v)).withMessage('Subject cannot contain line breaks'),
  body('message').isString().trim()
    .isLength({ min: 10, max: 2000 }).withMessage('Message must be 10 to 2000 characters'),
];

router.post('/', contactLimiter, rules, validate, sendContactMessage);

export default router;
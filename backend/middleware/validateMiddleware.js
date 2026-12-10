import { validationResult } from 'express-validator';
import { cleanupRequestFiles } from '../utils/files.js';

// Place after a list of express-validator rules
export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  cleanupRequestFiles(req);

  const errors = result
    .array({ onlyFirstError: true })
    .map((e) => ({ field: e.path, message: e.msg }));

  return res.status(400).json({
    success: false,
    message: errors[0].message,
    errors,
  });
};
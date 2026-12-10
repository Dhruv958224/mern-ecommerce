import { cleanupRequestFiles } from '../utils/files.js';

// Handles unknown routes
export const notFound = (req, res, next) => {
  const error = new Error(`Not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Central error handler
export const errorHandler = (err, req, res, next) => {
  // The request failed, so remove any files it uploaded
  cleanupRequestFiles(req);

  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Server error';
    if (err.statusCode) statusCode = err.statusCode;

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `${field} already exists`;
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired, please log in again';
  }

  // File upload errors (multer)
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = 'Each image must be 5MB or smaller';
    else if (err.code === 'LIMIT_FILE_COUNT') message = 'You can upload up to 5 images';
    else if (err.code === 'LIMIT_UNEXPECTED_FILE')
      message = 'Unexpected file field. Use "images" for products and "image" for categories';
  }
  if (err.isUploadError) statusCode = 400;

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
};
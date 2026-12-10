import jwt from 'jsonwebtoken';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';

// Requires a valid login cookie. Attaches the user to req.user.
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401);
    throw new Error('Not authorized, please log in');
  }

  // Throws JsonWebTokenError / TokenExpiredError (handled in errorMiddleware)
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error('The account for this session no longer exists');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('Your account has been deactivated');
  }

  if (user.changedPasswordAfter(decoded.iat)) {
    res.status(401);
    throw new Error('Password was changed recently, please log in again');
  }

  req.user = user;
  next();
});
import crypto from 'crypto';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import sendEmail from '../utils/sendEmail.js';
import {
  sendTokenResponse,
  sanitizeUser,
  cookieOptions,
} from '../utils/generateToken.js';

// @desc    Register a new customer
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409);
    throw new Error('An account with this email already exists');
  }

  // Role is NOT taken from the request body. Everyone registers as a customer.
  const user = await User.create({ name, email, password });

  sendTokenResponse(user, 201, res, 'Registration successful');
});

// @desc    Login with email and password
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  // Same message for "no user" and "wrong password" so attackers learn nothing
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('Your account has been deactivated. Please contact support.');
  }

  sendTokenResponse(user, 200, res, 'Login successful');
});

// @desc    Logout (clears the cookie)
// @route   POST /api/auth/logout
// @access  Public
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', cookieOptions());
  res.json({ success: true, message: 'Logged out successfully' });
});

// @desc    Get the logged-in user (used to restore the session on page load)
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: sanitizeUser(req.user) });
});

// @desc    Send a password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const genericResponse = {
    success: true,
    message: 'If an account with that email exists, a reset link has been sent.',
  };

  const user = await User.findOne({ email: req.body.email });

  // Do not reveal whether the email exists
  if (!user || !user.isActive) {
    return res.json(genericResponse);
  }

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'Reset your ShopSphere password',
      text: `Hi ${user.name},\n\nUse the link below to reset your password. It is valid for 15 minutes.\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `
        <p>Hi ${user.name},</p>
        <p>Use the button below to reset your password. This link is valid for <strong>15 minutes</strong>.</p>
        <p><a href="${resetUrl}" style="background:#4f46e5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;">Reset Password</a></p>
        <p>Or copy this link: ${resetUrl}</p>
        <p>If you did not request this, you can safely ignore this email.</p>
      `,
    });
  } catch (error) {
    // Do not leave a usable token behind if the email failed
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    console.error('Reset email failed:', error.message);
    res.status(500);
    throw new Error('Could not send the reset email. Please try again later.');
  }

  res.json(genericResponse);
});

// @desc    Reset password using the emailed token
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpire');

  if (!user) {
    res.status(400);
    throw new Error('Reset link is invalid or has expired');
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  // Log the user in right after a successful reset
  sendTokenResponse(user, 200, res, 'Password reset successful');
});

// @desc    Change password while logged in
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  // Issue a fresh cookie (old tokens are now invalid)
  sendTokenResponse(user, 200, res, 'Password updated successfully');
});
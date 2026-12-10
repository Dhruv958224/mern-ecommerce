import jwt from 'jsonwebtoken';

export const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Shared by set and clear, because the options must match to clear a cookie
export const cookieOptions = () => {
  const sameSite = process.env.COOKIE_SAME_SITE || 'lax';
  return {
    httpOnly: true, // JavaScript in the browser cannot read this cookie
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite,
    path: '/',
  };
};

// Only these fields are ever sent to the client
export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  createdAt: user.createdAt,
});

// Sets the JWT cookie and sends the response
export const sendTokenResponse = (user, statusCode, res, message) => {
  const token = generateToken(user._id);
  const days = Number(process.env.COOKIE_EXPIRES_DAYS) || 7;

  res
    .status(statusCode)
    .cookie('token', token, {
      ...cookieOptions(),
      maxAge: days * 24 * 60 * 60 * 1000,
    })
    .json({
      success: true,
      message,
      user: sanitizeUser(user),
    });
};
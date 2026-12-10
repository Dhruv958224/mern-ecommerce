// Use after `protect`
export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403);
  next(new Error('Access denied: admin only'));
};

// Flexible version for future roles: authorize('admin', 'manager')
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    res.status(403);
    next(new Error('You do not have permission to perform this action'));
  };
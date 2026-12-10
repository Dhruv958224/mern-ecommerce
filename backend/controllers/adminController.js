import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/HttpError.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import escapeRegex from '../utils/escapeRegex.js';
import { isObjectId } from '../utils/isObjectId.js';
import { round2 } from '../utils/pricing.js';
import { lastDayKeys, startOfDay, endOfDay } from '../utils/dates.js';
import { SHOP, ORDER_STATUSES } from '../config/shop.js';

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const toBool = (v) => v === true || v === 'true';

const pageParams = (query, defaultLimit, maxLimit) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit };
};

// Fresh objects each time, because Mongoose may modify filters it is given
const lowStockFilter = () => ({
  isActive: true,
  stock: { $gt: 0 },
  $expr: { $lte: ['$stock', '$lowStockThreshold'] },
});
const needsAttentionFilter = () => ({
  isActive: true,
  $expr: { $lte: ['$stock', '$lowStockThreshold'] },
});

const USER_FIELDS = 'name email role phone isActive createdAt';

/* ------------------------------ Dashboard ------------------------------ */

// @desc    Dashboard statistics
// @route   GET /api/admin/dashboard?days=7|30|90
// @access  Admin
export const getDashboardStats = asyncHandler(async (req, res) => {
  const requested = Number(req.query.days);
  const days = [7, 30, 90].includes(requested) ? requested : 30;
  // One extra day back so the first day of the chart is always complete
  const since = new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000);

  const [
    customers,
    totalProducts,
    activeProducts,
    outOfStock,
    lowStock,
    statusRows,
    totalsRows,
    salesRows,
    recentOrders,
    lowStockProducts,
    topProducts,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, stock: 0 }),
    Product.countDocuments(lowStockFilter()),

    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),

    // sales = value of non-cancelled orders, revenue = the part that has been paid
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          sales: { $sum: '$pricing.total' },
          revenue: {
            $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$pricing.total', 0] },
          },
        },
      },
    ]),

    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: SHOP.timezone } },
          sales: { $sum: '$pricing.total' },
          orders: { $sum: 1 },
        },
      },
    ]),

    Order.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(8)
      .populate('user', 'name email')
      .select('orderNumber user status payment.method payment.status pricing.total createdAt'),

    Product.find(needsAttentionFilter())
      .sort({ stock: 1, name: 1 })
      .limit(10)
      .select('name slug images stock lowStockThreshold'),

    Product.find({ sold: { $gt: 0 } })
      .sort({ sold: -1 })
      .limit(5)
      .select('name slug images price sold stock'),
  ]);

  const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  statusRows.forEach((r) => {
    ordersByStatus[r._id] = r.count;
  });
  const totalOrders = Object.values(ordersByStatus).reduce((a, b) => a + b, 0);

  const totals = totalsRows[0] || { orders: 0, sales: 0, revenue: 0 };

  const byDay = new Map(salesRows.map((r) => [r._id, r]));
  const salesOverview = lastDayKeys(days).map((date) => ({
    date,
    sales: round2(byDay.get(date)?.sales || 0),
    orders: byDay.get(date)?.orders || 0,
  }));

  res.json({
    success: true,
    days,
    stats: {
      totalCustomers: customers,
      totalProducts,
      activeProducts,
      totalOrders,
      revenue: round2(totals.revenue),
      sales: round2(totals.sales),
      averageOrderValue: totals.orders ? round2(totals.sales / totals.orders) : 0,
      ordersByStatus,
      inventory: {
        outOfStock,
        lowStock,
        inStock: Math.max(activeProducts - outOfStock - lowStock, 0),
      },
      period: {
        days,
        sales: round2(salesOverview.reduce((n, d) => n + d.sales, 0)),
        orders: salesOverview.reduce((n, d) => n + d.orders, 0),
      },
    },
    salesOverview,
    recentOrders,
    lowStockProducts,
    topProducts,
  });
});

/* ------------------------------- Orders -------------------------------- */

// @desc    List all orders with filters
// @route   GET /api/admin/orders?status=&paymentStatus=&paymentMethod=&q=&from=&to=&page=&limit=
// @access  Admin
export const listOrders = asyncHandler(async (req, res) => {
  const filter = {};

  const status = str(req.query.status);
  if (ORDER_STATUSES.includes(status)) filter.status = status;

  const paymentStatus = str(req.query.paymentStatus);
  if (['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)) {
    filter['payment.status'] = paymentStatus;
  }
  const paymentMethod = str(req.query.paymentMethod);
  if (['COD', 'ONLINE'].includes(paymentMethod)) filter['payment.method'] = paymentMethod;

  const from = str(req.query.from);
  const to = str(req.query.to);
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = startOfDay(from);
    if (to) filter.createdAt.$lte = endOfDay(to);
  }

  // Search by order number, customer name or email, or the delivery name or phone
  const q = str(req.query.q).slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const users = await User.find({ $or: [{ name: rx }, { email: rx }] })
      .select('_id')
      .limit(100);
    filter.$or = [
      { orderNumber: rx },
      { user: { $in: users.map((u) => u._id) } },
      { 'shippingAddress.fullName': rx },
      { 'shippingAddress.phone': rx },
    ];
  }

  const { page, limit } = pageParams(req.query, 15, 50);

  const [orders, total, statusRows] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email'),
    Order.countDocuments(filter),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]), // for the status tabs
  ]);

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  statusRows.forEach((r) => {
    counts[r._id] = r.count;
  });
  counts.all = Object.values(counts).reduce((a, b) => a + b, 0);

  res.json({ success: true, orders, page, pages: Math.ceil(total / limit), total, counts });
});

// @desc    One order with customer details (by id or order number)
// @route   GET /api/admin/orders/:id
// @access  Admin
export const getAdminOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = isObjectId(id) ? Order.findById(id) : Order.findOne({ orderNumber: id.toUpperCase() });
  const order = await query.populate('user', 'name email phone');

  if (!order) throw new HttpError(404, 'Order not found');
  res.json({ success: true, order });
});

/* ------------------------------- Users --------------------------------- */

// @desc    List users with search and filters
// @route   GET /api/admin/users?q=&role=&status=active|inactive&page=&limit=
// @access  Admin
export const listUsers = asyncHandler(async (req, res) => {
  const filter = {};

  const role = str(req.query.role);
  if (['customer', 'admin'].includes(role)) filter.role = role;

  const status = str(req.query.status);
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const q = str(req.query.q).slice(0, 60);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const { page, limit } = pageParams(req.query, 15, 50);

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(USER_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  // Order count and total spent for the users on this page
  const stats = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) }, status: { $ne: 'Cancelled' } } },
    { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$pricing.total' } } },
  ]);
  const byUser = new Map(stats.map((s) => [String(s._id), s]));

  res.json({
    success: true,
    users: users.map((u) => ({
      ...u.toJSON(),
      orders: byUser.get(String(u._id))?.orders || 0,
      spent: round2(byUser.get(String(u._id))?.spent || 0),
    })),
    page,
    pages: Math.ceil(total / limit),
    total,
  });
});

// @desc    One user with order statistics and recent orders
// @route   GET /api/admin/users/:id
// @access  Admin
export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(`${USER_FIELDS} addresses`);
  if (!user) throw new HttpError(404, 'User not found');

  const [stats, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: { user: user._id, status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, orders: { $sum: 1 }, spent: { $sum: '$pricing.total' } } },
    ]),
    Order.find({ user: user._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .select('orderNumber status pricing.total createdAt'),
  ]);

  res.json({
    success: true,
    user,
    stats: { orders: stats[0]?.orders || 0, spent: round2(stats[0]?.spent || 0) },
    recentOrders,
  });
});

const updateUserField = async (req, res, patch, message) => {
  if (String(req.user._id) === String(req.params.id)) {
    throw new HttpError(400, 'You cannot change your own account here');
  }

  const user = await User.findByIdAndUpdate(req.params.id, patch, {
    new: true,
    runValidators: true,
  }).select(USER_FIELDS);

  if (!user) throw new HttpError(404, 'User not found');
  res.json({ success: true, message, user });
};

// @desc    Activate or deactivate an account
// @route   PATCH /api/admin/users/:id/status
// @access  Admin
export const setUserStatus = asyncHandler((req, res) => {
  const isActive = toBool(req.body.isActive);
  return updateUserField(req, res, { isActive }, isActive ? 'Account activated' : 'Account deactivated');
});

// @desc    Change an account's role
// @route   PATCH /api/admin/users/:id/role
// @access  Admin
export const setUserRole = asyncHandler((req, res) =>
  updateUserField(req, res, { role: req.body.role }, `Role changed to ${req.body.role}`)
);

/* ----------------------------- Inventory ------------------------------- */

// @desc    Inventory summary
// @route   GET /api/admin/inventory/summary
// @access  Admin
export const getInventorySummary = asyncHandler(async (req, res) => {
  const [total, active, outOfStock, lowStock, valueRows] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, stock: 0 }),
    Product.countDocuments(lowStockFilter()),
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          units: { $sum: '$stock' },
          value: { $sum: { $multiply: ['$price', '$stock'] } },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    summary: {
      totalProducts: total,
      activeProducts: active,
      inactiveProducts: total - active,
      outOfStock,
      lowStock,
      inStock: Math.max(active - outOfStock - lowStock, 0),
      totalUnits: valueRows[0]?.units || 0,
      stockValue: round2(valueRows[0]?.value || 0), // at selling price
    },
  });
});

// @desc    Set the stock of several products at once
// @route   PATCH /api/admin/inventory/bulk   body: { updates: [{ productId, stock }] }
// @access  Admin
export const bulkUpdateStock = asyncHandler(async (req, res) => {
  const { updates } = req.body;

  const ids = updates.map((u) => String(u.productId));
  if (new Set(ids).size !== ids.length) {
    throw new HttpError(400, 'The same product appears more than once in the update list');
  }

  const found = await Product.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) throw new HttpError(404, 'One or more products were not found');

  await Product.bulkWrite(
    updates.map((u) => ({
      updateOne: { filter: { _id: u.productId }, update: { $set: { stock: Number(u.stock) } } },
    }))
  );

  const products = await Product.find({ _id: { $in: ids } }).select('name slug stock lowStockThreshold');

  res.json({
    success: true,
    message: `Stock updated for ${ids.length} product${ids.length === 1 ? '' : 's'}`,
    products,
  });
});
import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/HttpError.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';

const toBool = (v) => v === true || v === 'true';

const num = (v, fallback = 0) => {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

// Adds a readable status so the admin screen doesn't have to work it out
const withStatus = (coupon) => {
  const c = coupon.toJSON();
  let status = 'active';
  if (!c.isActive) status = 'inactive';
  else if (c.expiresAt && new Date(c.expiresAt) < new Date()) status = 'expired';
  else if (c.usageLimit > 0 && c.usedCount >= c.usageLimit) status = 'exhausted';
  return { ...c, status };
};

// @desc    List all coupons
// @route   GET /api/admin/coupons
// @access  Admin
export const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons: coupons.map(withStatus) });
});

// @desc    Create a coupon
// @route   POST /api/admin/coupons
// @access  Admin
export const createCoupon = asyncHandler(async (req, res) => {
  const b = req.body;

  if (await Coupon.exists({ code: b.code })) {
    throw new HttpError(409, 'A coupon with this code already exists');
  }

  const coupon = await Coupon.create({
    code: b.code,
    description: b.description || '',
    discountType: b.discountType,
    discountValue: Number(b.discountValue),
    maxDiscount: b.discountType === 'percent' ? num(b.maxDiscount) : 0,
    minOrderAmount: num(b.minOrderAmount),
    usageLimit: Math.floor(num(b.usageLimit)),
    expiresAt: b.expiresAt ? new Date(b.expiresAt) : undefined,
    isActive: b.isActive === undefined ? true : toBool(b.isActive),
  });

  res.status(201).json({ success: true, message: 'Coupon created', coupon: withStatus(coupon) });
});

// @desc    Update a coupon (the code itself cannot be changed)
// @route   PUT /api/admin/coupons/:id
// @access  Admin
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new HttpError(404, 'Coupon not found');

  const b = req.body;
  if (b.description !== undefined) coupon.description = b.description;
  if (b.discountType !== undefined) coupon.discountType = b.discountType;
  if (b.discountValue !== undefined) coupon.discountValue = Number(b.discountValue);
  if (b.maxDiscount !== undefined) coupon.maxDiscount = num(b.maxDiscount);
  if (b.minOrderAmount !== undefined) coupon.minOrderAmount = num(b.minOrderAmount);
  if (b.usageLimit !== undefined) coupon.usageLimit = Math.floor(num(b.usageLimit));
  if (b.expiresAt !== undefined) coupon.expiresAt = b.expiresAt ? new Date(b.expiresAt) : undefined;
  if (b.isActive !== undefined) coupon.isActive = toBool(b.isActive);

  if (coupon.discountType === 'fixed') coupon.maxDiscount = 0; // the cap only applies to percent coupons

  await coupon.save();
  res.json({ success: true, message: 'Coupon updated', coupon: withStatus(coupon) });
});

// @desc    Delete a coupon that was never used (otherwise deactivate it)
// @route   DELETE /api/admin/coupons/:id
// @access  Admin
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new HttpError(404, 'Coupon not found');

  if (await Order.exists({ 'coupon.code': coupon.code })) {
    throw new HttpError(409, 'This coupon has been used in orders. Deactivate it instead of deleting it.');
  }

  await coupon.deleteOne();
  res.json({ success: true, message: 'Coupon deleted' });
});
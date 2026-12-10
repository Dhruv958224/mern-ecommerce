import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import HttpError from './HttpError.js';
import { calculatePricing, taxRateFor } from './pricing.js';

export const findValidCoupon = async (rawCode, userId, subtotal) => {
  const code = String(rawCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code });

  if (!coupon || !coupon.isActive) throw new HttpError(400, 'Invalid coupon code');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new HttpError(400, 'This coupon has expired');
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw new HttpError(400, 'This coupon is no longer available');
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new HttpError(
      400,
      `This coupon needs a minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')}`
    );
  }

  // One use per customer (cancelled orders give the use back)
  const alreadyUsed = await Order.exists({
    user: userId,
    'coupon.code': coupon.code,
    status: { $ne: 'Cancelled' },
  });
  if (alreadyUsed) throw new HttpError(400, 'You have already used this coupon');

  return coupon;
};

// Validates the cart against the database and calculates the price.
// Throws HttpError(400) with a readable message for any problem.
export const prepareCheckout = async (userId, cartItems, couponCode) => {
  if (!cartItems || cartItems.length === 0) throw new HttpError(400, 'Your cart is empty');

  const ids = [...new Set(cartItems.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: ids } }).populate('category', 'group');
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines = [];
  const qtyByProduct = new Map();

  for (const item of cartItems) {
    const p = byId.get(String(item.product));
    if (!p || !p.isActive) {
      throw new HttpError(400, 'An item in your cart is no longer available. Please review your cart.');
    }
    if (p.sizes.length > 0 && !p.sizes.includes(item.size)) {
      throw new HttpError(400, `The size options for "${p.name}" changed. Please add it to your cart again.`);
    }
    if (p.colors.length > 0 && !p.colors.includes(item.color)) {
      throw new HttpError(400, `The colour options for "${p.name}" changed. Please add it to your cart again.`);
    }

    qtyByProduct.set(String(p._id), (qtyByProduct.get(String(p._id)) || 0) + item.quantity);

    lines.push({
      product: p._id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      image: p.images?.[0] || '',
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      price: p.price,
      mrp: p.mrp || p.price,
      taxRate: taxRateFor(p.category?.group),
    });
  }

  // Stock check across all lines of the same product
  for (const [productId, qty] of qtyByProduct) {
    const p = byId.get(productId);
    if (p.stock <= 0) throw new HttpError(400, `"${p.name}" is out of stock. Please remove it from your cart.`);
    if (qty > p.stock) throw new HttpError(400, `Only ${p.stock} of "${p.name}" left in stock. Please reduce the quantity.`);
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const coupon = couponCode ? await findValidCoupon(couponCode, userId, subtotal) : null;
  const pricing = calculatePricing(lines, coupon);

  return { lines, pricing, coupon };
};
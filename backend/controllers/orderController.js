import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/HttpError.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { isObjectId } from '../utils/isObjectId.js';
import { prepareCheckout } from '../utils/checkoutHelper.js';
import { round2 } from '../utils/pricing.js';
import { createOrderDoc, cancelOrder, restockItems, releaseCoupon } from '../utils/orderHelper.js';
import { SHOP, ORDER_TRANSITIONS, CUSTOMER_CANCELLABLE_STATUSES } from '../config/shop.js';

const findOrder = (idOrNumber) =>
  isObjectId(idOrNumber)
    ? Order.findById(idOrNumber)
    : Order.findOne({ orderNumber: String(idOrNumber).toUpperCase() });

// Customers can only see their own orders (admins can see all). Others get a 404, not a 403.
const findOwnedOrder = async (req) => {
  const order = await findOrder(req.params.id);
  const owner = order && String(order.user) === String(req.user._id);
  if (!order || (!owner && req.user.role !== 'admin')) throw new HttpError(404, 'Order not found');
  return { order, owner };
};

// @desc    Calculate the checkout summary (nothing is saved)
// @route   POST /api/orders/preview
// @access  Private
export const previewOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const { lines, pricing, coupon } = await prepareCheckout(
    req.user._id,
    cart?.items || [],
    req.body.couponCode
  );

  res.json({
    success: true,
    items: lines.map((l) => ({
      productId: l.product,
      name: l.name,
      slug: l.slug,
      brand: l.brand,
      image: l.image,
      size: l.size,
      color: l.color,
      quantity: l.quantity,
      price: l.price,
      mrp: l.mrp,
      lineTotal: round2(l.price * l.quantity),
    })),
    pricing: { ...pricing, freeShippingThreshold: SHOP.freeShippingThreshold },
    coupon: coupon
      ? { code: coupon.code, description: coupon.description, discount: pricing.discount }
      : null,
  });
});

// @desc    Place an order from my cart (Cash on Delivery)
// @route   POST /api/orders
// @access  Private
export const placeOrder = asyncHandler(async (req, res) => {
  const { addressId, couponCode, expectedTotal } = req.body;

  const address = req.user.addresses.id(addressId);
  if (!address) {
    res.status(400);
    throw new Error('Please select a valid delivery address');
  }

  // Claim the cart: empty it in one atomic step. A second simultaneous request gets an empty cart.
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { new: false }
  );
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error('Your cart is empty');
  }

  const reserved = [];
  let claimedCoupon = null;
  let order;

  try {
    const { lines, pricing, coupon } = await prepareCheckout(req.user._id, cart.items, couponCode);

    if (expectedTotal !== undefined && Math.abs(Number(expectedTotal) - pricing.total) > 0.009) {
      throw new HttpError(409, 'Prices or offers changed. Please review your order and try again.');
    }

    // Reserve stock: each update only succeeds if enough stock is left
    for (const line of lines) {
      const result = await Product.updateOne(
        { _id: line.product, isActive: true, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity, sold: line.quantity } }
      );
      if (result.modifiedCount !== 1) {
        throw new HttpError(409, `"${line.name}" just went out of stock. Please review your cart.`);
      }
      reserved.push(line);
    }

    // Claim one use of the coupon (respects the total usage limit)
    if (coupon) {
      const claim = await Coupon.updateOne(
        {
          _id: coupon._id,
          $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
        },
        { $inc: { usedCount: 1 } }
      );
      if (claim.modifiedCount !== 1) throw new HttpError(409, 'This coupon is no longer available');
      claimedCoupon = coupon;
    }

    order = await createOrderDoc({
      user: req.user._id,
      items: lines,
      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
      },
      payment: { method: 'COD', status: 'pending' },
      pricing,
      coupon: coupon ? { code: coupon.code, discount: pricing.discount } : undefined,
      status: 'Pending',
      statusHistory: [{ status: 'Pending', note: 'Order placed' }],
    });
  } catch (err) {
    // Undo everything: put the cart, stock and coupon use back
    await Cart.updateOne(
      { user: cart.user },
      { $set: { items: cart.items.map((i) => i.toObject()) } }
    ).catch(() => {});
    await restockItems(reserved).catch(() => {});
    if (claimedCoupon) await releaseCoupon(claimedCoupon.code).catch(() => {});
    throw err;
  }

  res.status(201).json({ success: true, message: 'Order placed successfully', order });
});

// @desc    My orders (newest first)
// @route   GET /api/orders/my?page=&limit=
// @access  Private
export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30);
  const filter = { user: req.user._id };

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ success: true, orders, page, pages: Math.ceil(total / limit), total });
});

// @desc    One order (by id or order number)
// @route   GET /api/orders/:id
// @access  Private (owner or admin)
export const getOrder = asyncHandler(async (req, res) => {
  const { order } = await findOwnedOrder(req);
  res.json({ success: true, order });
});

// @desc    Cancel my order (only while Pending or Confirmed)
// @route   PUT /api/orders/:id/cancel
// @access  Private
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { order, owner } = await findOwnedOrder(req);
  if (!owner) throw new HttpError(404, 'Order not found');

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)) {
    res.status(400);
    throw new Error(`An order that is ${order.status.toLowerCase()} can no longer be cancelled`);
  }

  const updated = await cancelOrder(order, CUSTOMER_CANCELLABLE_STATUSES, {
    reason: req.body.reason || '',
    note: 'Cancelled by customer',
  });

  res.json({ success: true, message: 'Order cancelled', order: updated });
});

// @desc    Change an order's status (admin). Cancelling restores stock.
// @route   PATCH /api/orders/:id/status
// @access  Admin
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const next = req.body.status;
  if (!ORDER_TRANSITIONS[order.status].includes(next)) {
    res.status(400);
    throw new Error(`Cannot change an order from ${order.status} to ${next}`);
  }

  if (next === 'Cancelled') {
    const cancelled = await cancelOrder(order, [order.status], {
      reason: req.body.note || 'Cancelled by admin',
      note: req.body.note || 'Cancelled by admin',
    });
    return res.json({ success: true, message: 'Order cancelled', order: cancelled });
  }

  const now = new Date();
  const set = { status: next };
  if (next === 'Delivered') {
    set.deliveredAt = now;
    // Cash is collected on delivery
    if (order.payment.method === 'COD') {
      set['payment.status'] = 'paid';
      set['payment.paidAt'] = now;
    }
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status }, // only if nobody changed it meanwhile
    { $set: set, $push: { statusHistory: { status: next, note: req.body.note || '', at: now } } },
    { new: true }
  );
  if (!updated) {
    res.status(409);
    throw new Error('This order was just updated by someone else. Please refresh.');
  }

  res.json({ success: true, message: `Order marked as ${next}`, order: updated });
});
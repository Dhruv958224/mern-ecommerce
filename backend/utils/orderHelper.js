import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import HttpError from './HttpError.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion

// Example: SS-20261205-K7M2QX
export const generateOrderNumber = () => {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const suffix = [...crypto.randomBytes(6)].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return `SS-${date}-${suffix}`;
};

// Creates the order, retrying with a new number in the (very unlikely) case of a collision
export const createOrderDoc = async (data) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await Order.create({ ...data, orderNumber: generateOrderNumber() });
    } catch (err) {
      const collision = err.code === 11000 && err.keyPattern?.orderNumber;
      if (!collision || attempt === 2) throw err;
    }
  }
  return null;
};

// Puts stock back (and reduces the "sold" count). Items need { product, quantity }.
export const restockItems = async (items) => {
  if (!items || items.length === 0) return;
  await Product.bulkWrite(
    items.map((i) => ({
      updateOne: {
        filter: { _id: i.product },
        update: { $inc: { stock: i.quantity, sold: -i.quantity } },
      },
    }))
  );
};

export const releaseCoupon = async (code) => {
  if (!code) return;
  await Coupon.updateOne({ code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
};

// Atomically moves an order to Cancelled (only if it is still in one of the allowed statuses),
// then restores stock and the coupon use.
export const cancelOrder = async (order, allowedStatuses, { reason = '', note = 'Order cancelled' } = {}) => {
  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: { $in: allowedStatuses } },
    {
      $set: { status: 'Cancelled', cancelledAt: now, cancelReason: reason },
      $push: { statusHistory: { status: 'Cancelled', note, at: now } },
    },
    { new: true }
  );

  if (!updated) throw new HttpError(409, 'This order can no longer be cancelled');

  await restockItems(updated.items);
  await releaseCoupon(updated.coupon?.code);
  return updated;
};
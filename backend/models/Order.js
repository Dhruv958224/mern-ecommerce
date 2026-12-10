import mongoose from 'mongoose';
import { ORDER_STATUSES, CUSTOMER_CANCELLABLE_STATUSES } from '../config/shop.js';

const money = () => ({ type: Number, required: true, min: 0 });

// Copied from the product at the time of purchase
const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  slug: String,
  brand: String,
  image: String,
  size: { type: String, default: '' },
  color: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  price: money(),
  mrp: money(),
  taxRate: { type: Number, default: 0 },
});

const addressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    shippingAddress: { type: addressSnapshotSchema, required: true },

    payment: {
      method: { type: String, enum: ['COD', 'ONLINE'], default: 'COD' },
      status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
      // Filled in when online payments are added
      gateway: String,
      gatewayOrderId: String,
      transactionId: String,
      paidAt: Date,
    },

    pricing: {
      mrpTotal: money(),
      subtotal: money(),
      productSavings: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      shipping: { type: Number, default: 0 },
      tax: { type: Number, default: 0 }, // GST included in the prices
      total: money(),
    },

    coupon: { code: String, discount: Number },

    status: { type: String, enum: ORDER_STATUSES, default: 'Pending' },
    statusHistory: [historySchema],
    deliveredAt: Date,
    cancelledAt: Date,
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true, id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

orderSchema.virtual('canCancel').get(function () {
  return CUSTOMER_CANCELLABLE_STATUSES.includes(this.status);
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
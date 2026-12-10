import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 30,
    },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: [0.01, 'Discount must be greater than 0'] },
    maxDiscount: { type: Number, min: 0, default: 0 }, // cap for percent coupons, 0 = no cap
    minOrderAmount: { type: Number, min: 0, default: 0 },
    usageLimit: { type: Number, min: 0, default: 0 }, // total uses allowed, 0 = unlimited
    usedCount: { type: Number, min: 0, default: 0 },
    expiresAt: Date,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.pre('validate', function () {
  if (this.discountType === 'percent' && this.discountValue > 100) {
    this.invalidate('discountValue', 'A percentage discount cannot exceed 100');
  }
});

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
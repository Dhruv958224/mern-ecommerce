import { SHOP } from '../config/shop.js';

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const taxRateFor = (group) => SHOP.gstRates[group] ?? SHOP.defaultGstRate;

export const computeCouponDiscount = (coupon, subtotal) => {
  let discount =
    coupon.discountType === 'percent' ? (subtotal * coupon.discountValue) / 100 : coupon.discountValue;

  if (coupon.discountType === 'percent' && coupon.maxDiscount > 0) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  return round2(Math.min(discount, subtotal)); // never more than the order value
};

// lines: [{ price, mrp, quantity, taxRate }]
export const calculatePricing = (lines, coupon) => {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  const mrpTotal = round2(lines.reduce((sum, l) => sum + l.mrp * l.quantity, 0));
  const discount = coupon ? computeCouponDiscount(coupon, subtotal) : 0;
  const shipping = subtotal === 0 || subtotal >= SHOP.freeShippingThreshold ? 0 : SHOP.shippingFee;

  // GST is already inside the prices. This is the GST part of what is paid for the items,
  // after sharing the coupon discount across the lines.
  let tax = 0;
  lines.forEach((l) => {
    const lineAmount = l.price * l.quantity;
    const share = subtotal > 0 ? (discount * lineAmount) / subtotal : 0;
    tax += ((lineAmount - share) * l.taxRate) / (1 + l.taxRate);
  });

  return {
    mrpTotal,
    subtotal,
    productSavings: round2(mrpTotal - subtotal),
    discount,
    shipping,
    tax: round2(tax),
    total: round2(subtotal - discount + shipping),
  };
};
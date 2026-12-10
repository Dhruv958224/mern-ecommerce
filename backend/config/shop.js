export const SHOP = {
  freeShippingThreshold: 999, // subtotal at or above this ships free
  shippingFee: 79,
  maxAddresses: 10,
  // Product prices already include GST. These rates are used to show the GST part of the price.
  gstRates: { fashion: 0.12, electronics: 0.18 },
  defaultGstRate: 0.18,
  timezone: 'Asia/Kolkata',
  utcOffset: '+05:30',
};

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

// Allowed status changes (admin)
export const ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

// Statuses in which a customer may cancel their own order
export const CUSTOMER_CANCELLABLE_STATUSES = ['Pending', 'Confirmed'];
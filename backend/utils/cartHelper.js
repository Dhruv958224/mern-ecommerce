import Cart from '../models/Cart.js';

export const MAX_QTY_PER_ITEM = 10;
export const MAX_CART_LINES = 50;

const round2 = (n) => Math.round(n * 100) / 100;

export const emptyCart = () => ({
  items: [],
  summary: { itemCount: 0, subtotal: 0, mrpTotal: 0, savings: 0, hasIssues: false },
});

// Atomic "find or create" (safe if two requests arrive at once)
export const getOrCreateCart = (userId) =>
  Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { items: [] } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

// Turns a cart document into the response sent to the client.
// Prices and stock come from the Product collection, never from the cart itself.
export const buildCartResponse = async (cart) => {
  if (!cart) return emptyCart();

  await cart.populate({
    path: 'items.product',
    select: 'name slug brand images price mrp stock isActive',
  });

  // Products that were deleted: remove them from the cart
  const orphanIds = cart.items.filter((i) => !i.product).map((i) => i._id);
  if (orphanIds.length) {
    await Cart.updateOne({ _id: cart._id }, { $pull: { items: { _id: { $in: orphanIds } } } });
  }

  const items = cart.items
    .filter((i) => i.product)
    .map((i) => {
      const p = i.product;

      let issue = '';
      if (!p.isActive) issue = 'This product is no longer available';
      else if (p.stock <= 0) issue = 'Out of stock';
      else if (i.quantity > p.stock) issue = `Only ${p.stock} left in stock. Reduce the quantity.`;

      return {
        _id: i._id,
        productId: p._id,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        image: p.images?.[0] || '',
        price: p.price,
        mrp: p.mrp || p.price,
        stock: p.stock,
        maxQuantity: Math.max(0, Math.min(p.stock, MAX_QTY_PER_ITEM)),
        quantity: i.quantity,
        size: i.size,
        color: i.color,
        available: !issue,
        issue,
        lineTotal: issue ? 0 : round2(p.price * i.quantity),
      };
    });

  let itemCount = 0;
  let subtotal = 0;
  let mrpTotal = 0;
  let hasIssues = false;

  items.forEach((i) => {
    itemCount += i.quantity;
    if (i.available) {
      subtotal += i.price * i.quantity;
      mrpTotal += i.mrp * i.quantity;
    } else {
      hasIssues = true;
    }
  });

  return {
    items,
    summary: {
      itemCount,
      subtotal: round2(subtotal),
      mrpTotal: round2(mrpTotal),
      savings: round2(mrpTotal - subtotal),
      hasIssues,
    },
  };
};
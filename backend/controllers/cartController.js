import asyncHandler from '../utils/asyncHandler.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import {
  buildCartResponse,
  getOrCreateCart,
  MAX_QTY_PER_ITEM,
  MAX_CART_LINES,
} from '../utils/cartHelper.js';

const maxFor = (product) => Math.min(product.stock, MAX_QTY_PER_ITEM);

// @desc    Get my cart
// @route   GET /api/cart
// @access  Private
export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  res.json({ success: true, cart: await buildCartResponse(cart) });
});

// @desc    Add a product to the cart (or increase its quantity)
// @route   POST /api/cart/items
// @access  Private
export const addToCart = asyncHandler(async (req, res) => {
  const qty = req.body.quantity === undefined ? 1 : Number(req.body.quantity);

  const product = await Product.findOne({ _id: req.body.productId, isActive: true });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  if (product.stock <= 0) {
    res.status(400);
    throw new Error('This product is out of stock');
  }

  // Size and colour are required only when the product has options, and must be one of them
  const size = String(req.body.size || '').trim();
  const color = String(req.body.color || '').trim();

  if (product.sizes.length > 0 && !product.sizes.includes(size)) {
    res.status(400);
    throw new Error('Please select a valid size');
  }
  if (product.colors.length > 0 && !product.colors.includes(color)) {
    res.status(400);
    throw new Error('Please select a valid colour');
  }
  const chosenSize = product.sizes.length > 0 ? size : '';
  const chosenColor = product.colors.length > 0 ? color : '';

  const cart = await getOrCreateCart(req.user._id);

  const existing = cart.items.find(
    (i) =>
      String(i.product) === String(product._id) &&
      i.size === chosenSize &&
      i.color === chosenColor
  );

  const limit = maxFor(product);
  const newQty = (existing ? existing.quantity : 0) + qty;
  if (newQty > limit) {
    res.status(400);
    throw new Error(
      existing
        ? `You already have ${existing.quantity} in your cart. You can buy up to ${limit} of this item.`
        : `You can buy up to ${limit} of this item.`
    );
  }

  if (existing) {
    existing.quantity = newQty;
  } else {
    if (cart.items.length >= MAX_CART_LINES) {
      res.status(400);
      throw new Error(`Your cart can hold at most ${MAX_CART_LINES} different items`);
    }
    cart.items.push({ product: product._id, quantity: qty, size: chosenSize, color: chosenColor });
  }

  await cart.save();

  res.status(existing ? 200 : 201).json({
    success: true,
    message: 'Added to cart',
    cart: await buildCartResponse(cart),
  });
});

// @desc    Change the quantity of a cart item
// @route   PUT /api/cart/items/:itemId
// @access  Private
export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.id(req.params.itemId);
  if (!item) {
    res.status(404);
    throw new Error('Cart item not found');
  }

  const product = await Product.findOne({ _id: item.product, isActive: true });
  if (!product || product.stock <= 0) {
    res.status(400);
    throw new Error('This product is no longer available. Please remove it from your cart.');
  }

  const qty = Number(req.body.quantity);
  const limit = maxFor(product);
  if (qty > limit) {
    res.status(400);
    throw new Error(`You can buy up to ${limit} of this item.`);
  }

  item.quantity = qty;
  await cart.save();

  res.json({ success: true, cart: await buildCartResponse(cart) });
});

// @desc    Remove one item from the cart
// @route   DELETE /api/cart/items/:itemId
// @access  Private
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id, 'items._id': req.params.itemId },
    { $pull: { items: { _id: req.params.itemId } } },
    { new: true }
  );
  if (!cart) {
    res.status(404);
    throw new Error('Cart item not found');
  }

  res.json({ success: true, message: 'Item removed', cart: await buildCartResponse(cart) });
});

// @desc    Empty the cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { new: true }
  );

  res.json({ success: true, message: 'Cart cleared', cart: await buildCartResponse(cart) });
});
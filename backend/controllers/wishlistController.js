import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

// Inactive or deleted products are filtered out by the populate "match"
const loadWishlist = async (userId) => {
  const user = await User.findById(userId).populate({
    path: 'wishlist',
    match: { isActive: true },
    populate: { path: 'category', select: 'name slug group' },
  });
  return user ? [...user.wishlist].reverse() : []; // newest first
};

// @desc    Get my wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = asyncHandler(async (req, res) => {
  res.json({ success: true, products: await loadWishlist(req.user._id) });
});

// @desc    Add a product to my wishlist
// @route   POST /api/wishlist
// @access  Private
export const addToWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.body.productId, isActive: true }).select('_id');
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // $addToSet means adding the same product twice does nothing
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: product._id } });

  res.json({
    success: true,
    message: 'Added to wishlist',
    products: await loadWishlist(req.user._id),
  });
});

// @desc    Remove a product from my wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
export const removeFromWishlist = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });

  res.json({
    success: true,
    message: 'Removed from wishlist',
    products: await loadWishlist(req.user._id),
  });
});
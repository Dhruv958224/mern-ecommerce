import asyncHandler from '../utils/asyncHandler.js';
import Review from '../models/Review.js';
import { findProductByIdOrSlug } from '../utils/productLookup.js';

const getProductOr404 = async (idOrSlug, res) => {
  const product = await findProductByIdOrSlug(idOrSlug);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  return product;
};

// @desc    List reviews of a product, with the rating breakdown
// @route   GET /api/products/:idOrSlug/reviews?page=&limit=
// @access  Public
export const getProductReviews = asyncHandler(async (req, res) => {
  const product = await getProductOr404(req.params.idOrSlug, res);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const [reviews, total, breakdown] = await Promise.all([
    Review.find({ product: product._id })
      .populate('user', 'name') // only the name, never the email
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments({ product: product._id }),
    Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  breakdown.forEach((row) => {
    distribution[row._id] = row.count;
  });

  res.json({
    success: true,
    reviews,
    page,
    pages: Math.ceil(total / limit),
    total,
    rating: product.rating,
    numReviews: product.numReviews,
    distribution,
  });
});

// @desc    Add a review (one per user per product)
// @route   POST /api/products/:idOrSlug/reviews
// @access  Private
export const createReview = asyncHandler(async (req, res) => {
  const product = await getProductOr404(req.params.idOrSlug, res);

  if (await Review.exists({ product: product._id, user: req.user._id })) {
    res.status(409);
    throw new Error('You have already reviewed this product');
  }

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    rating: Number(req.body.rating),
    comment: req.body.comment,
  });

  await Review.updateProductRating(product._id);
  await review.populate('user', 'name');

  res.status(201).json({ success: true, message: 'Review added', review });
});

// @desc    Edit your own review
// @route   PUT /api/products/:idOrSlug/reviews/:reviewId
// @access  Private
export const updateReview = asyncHandler(async (req, res) => {
  const product = await getProductOr404(req.params.idOrSlug, res);

  const review = await Review.findOne({ _id: req.params.reviewId, product: product._id });
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }
  if (String(review.user) !== String(req.user._id)) {
    res.status(403);
    throw new Error('You can only edit your own review');
  }

  review.rating = Number(req.body.rating);
  review.comment = req.body.comment;
  await review.save();

  await Review.updateProductRating(product._id);
  await review.populate('user', 'name');

  res.json({ success: true, message: 'Review updated', review });
});

// @desc    Delete a review (owner or admin)
// @route   DELETE /api/products/:idOrSlug/reviews/:reviewId
// @access  Private
export const deleteReview = asyncHandler(async (req, res) => {
  const product = await getProductOr404(req.params.idOrSlug, res);

  const review = await Review.findOne({ _id: req.params.reviewId, product: product._id });
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  const isOwner = String(review.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You can only delete your own review');
  }

  await review.deleteOne();
  await Review.updateProductRating(product._id);

  res.json({ success: true, message: 'Review deleted' });
});
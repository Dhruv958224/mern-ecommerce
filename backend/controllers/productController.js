import asyncHandler from '../utils/asyncHandler.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import { uniqueSlug } from '../utils/slugify.js';
import { deleteUploadedFile } from '../utils/files.js';
import escapeRegex from '../utils/escapeRegex.js';
import { isObjectId } from '../utils/isObjectId.js';
import { findProductByIdOrSlug } from '../utils/productLookup.js';

const MAX_IMAGES = 5;

const toBool = (v) => v === true || v === 'true';
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => {
  if (v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Accepts "S,M,L", '["S","M"]', or repeated form fields. Returns undefined if not sent.
const parseList = (value) => {
  if (value === undefined) return undefined;
  let list = value;
  if (typeof value === 'string') {
    const t = value.trim();
    if (t.startsWith('[')) {
      try {
        list = JSON.parse(t);
      } catch {
        list = t.split(',');
      }
    } else {
      list = t === '' ? [] : t.split(',');
    }
  }
  if (!Array.isArray(list)) list = [list];
  return [...new Set(list.map((v) => String(v).trim()).filter(Boolean))].slice(0, 20);
};

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  popularity: { sold: -1, numReviews: -1 },
  rating: { rating: -1, numReviews: -1 },
};

// Builds the MongoDB filter from the query string
const buildProductFilter = async (q, includeInactive = false) => {
  const filter = {};
  if (!includeInactive) filter.isActive = true;

  // Search: every word must match the name, brand or tags
  const keyword = str(q.q || q.keyword).slice(0, 100);
  if (keyword) {
    const words = keyword.split(/\s+/).filter(Boolean).slice(0, 5);
    filter.$and = words.map((w) => {
      const rx = new RegExp(escapeRegex(w), 'i');
      return { $or: [{ name: rx }, { brand: rx }, { tags: rx }] };
    });
  }

  // Category by slug or id; or a whole group ("fashion" / "electronics")
  const categoryParam = str(q.category);
  const groupParam = str(q.group);
  if (categoryParam) {
    const cat = await Category.findOne(
      isObjectId(categoryParam) ? { _id: categoryParam } : { slug: categoryParam.toLowerCase() }
    ).select('_id');
    filter.category = cat ? cat._id : { $in: [] };
  } else if (['fashion', 'electronics'].includes(groupParam)) {
    const cats = await Category.find({ group: groupParam, isActive: true }).select('_id');
    filter.category = { $in: cats.map((c) => c._id) };
  }

  // Price range
  const minPrice = num(q.minPrice);
  const maxPrice = num(q.maxPrice);
  if (minPrice !== null || maxPrice !== null) {
    filter.price = {};
    if (minPrice !== null) filter.price.$gte = minPrice;
    if (maxPrice !== null) filter.price.$lte = maxPrice;
  }

  // Brands: ?brand=Nova,Orbit
  const brands = str(q.brand).split(',').map((b) => b.trim()).filter(Boolean).slice(0, 10);
  if (brands.length) {
    filter.brand = { $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) };
  }

  const minRating = num(q.minRating);
  if (minRating !== null) filter.rating = { $gte: minRating };

  if (q.inStock === 'true') filter.stock = { $gt: 0 };
  if (q.featured === 'true') filter.isFeatured = true;

  return filter;
};

const runProductList = async (req, res, { admin = false } = {}) => {
  const filter = await buildProductFilter(req.query, admin);

  if (admin) {
    const status = str(req.query.status);
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const stockStatus = str(req.query.stockStatus);
    if (stockStatus === 'out') filter.stock = 0;
    if (stockStatus === 'low') {
      filter.stock = { $gt: 0 };
      filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
    }
    if (stockStatus === 'in') filter.stock = { $gt: 0 };
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const sort = { ...(SORTS[str(req.query.sort)] || SORTS.newest), _id: -1 }; // _id keeps paging stable

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug group')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  });
};

// @desc    List products with search, filters, sorting and pagination
// @route   GET /api/products?q=&category=&group=&minPrice=&maxPrice=&brand=&minRating=&inStock=&featured=&sort=&page=&limit=
// @access  Public
export const listProducts = asyncHandler((req, res) => runProductList(req, res));

// @desc    Same as above but includes inactive products; extra filters: status, stockStatus
// @route   GET /api/products/admin/all
// @access  Admin
export const listAdminProducts = asyncHandler((req, res) => runProductList(req, res, { admin: true }));

// @desc    Get one product by id or slug
// @route   GET /api/products/:idOrSlug
// @access  Public
export const getProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdOrSlug(req.params.idOrSlug);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ success: true, product });
});

// @desc    Get one product including inactive ones (for the admin edit page)
// @route   GET /api/products/admin/:id
// @access  Admin
export const getAdminProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdOrSlug(req.params.id, { includeInactive: true });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ success: true, product });
});

// @desc    Related products (same category)
// @route   GET /api/products/:idOrSlug/related
// @access  Public
export const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await findProductByIdOrSlug(req.params.idOrSlug);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const related = await Product.find({
    category: product.category._id,
    _id: { $ne: product._id },
    isActive: true,
  })
    .populate('category', 'name slug group')
    .sort({ sold: -1, rating: -1 })
    .limit(8);

  res.json({ success: true, products: related });
});

// @desc    List distinct brands (for the brand filter). Optional: ?category=slug or ?group=fashion
// @route   GET /api/products/brands
// @access  Public
export const getBrands = asyncHandler(async (req, res) => {
  const filter = { isActive: true, brand: { $ne: '' } };

  const categorySlug = str(req.query.category);
  const group = str(req.query.group);
  if (categorySlug) {
    const cat = await Category.findOne({ slug: categorySlug.toLowerCase() }).select('_id');
    filter.category = cat ? cat._id : { $in: [] };
  } else if (['fashion', 'electronics'].includes(group)) {
    const cats = await Category.find({ group, isActive: true }).select('_id');
    filter.category = { $in: cats.map((c) => c._id) };
  }

  const brands = await Product.distinct('brand', filter);
  res.json({ success: true, brands: brands.sort((a, b) => a.localeCompare(b)) });
});

// @desc    Create a product (multipart/form-data, images in field "images")
// @route   POST /api/products
// @access  Admin
export const createProduct = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) {
    res.status(400);
    throw new Error('At least one product image is required');
  }

  const b = req.body;

  const category = await Category.findById(b.category);
  if (!category) {
    res.status(400);
    throw new Error('Category not found');
  }

  const price = Number(b.price);
  const mrp = num(b.mrp) ?? price;
  if (mrp < price) {
    res.status(400);
    throw new Error('MRP cannot be lower than the selling price');
  }

  // Only whitelisted fields are used. rating, sold, slug etc. can never come from the client.
  const product = await Product.create({
    name: b.name,
    slug: await uniqueSlug(Product, b.name),
    description: b.description,
    price,
    mrp,
    category: category._id,
    brand: b.brand || '',
    images: files.map((f) => `/uploads/products/${f.filename}`),
    sizes: parseList(b.sizes) || [],
    colors: parseList(b.colors) || [],
    tags: parseList(b.tags) || [],
    stock: Number(b.stock),
    lowStockThreshold: num(b.lowStockThreshold) ?? 5,
    isFeatured: toBool(b.isFeatured),
    isActive: b.isActive === undefined ? true : toBool(b.isActive),
  });

  await product.populate('category', 'name slug group');
  res.status(201).json({ success: true, message: 'Product created', product });
});

// @desc    Update a product. Send "removeImages" (list of image URLs) to delete images,
//          and new files in "images" to add images.
// @route   PUT /api/products/:id
// @access  Admin
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const b = req.body;

  if (b.category !== undefined) {
    const category = await Category.findById(b.category);
    if (!category) {
      res.status(400);
      throw new Error('Category not found');
    }
    product.category = category._id;
  }

  if (b.name !== undefined) product.name = b.name;
  if (b.description !== undefined) product.description = b.description;
  if (b.price !== undefined) product.price = Number(b.price);
  if (num(b.mrp) !== null) product.mrp = num(b.mrp);
  if (b.brand !== undefined) product.brand = b.brand;
  if (b.stock !== undefined) product.stock = Number(b.stock);
  if (num(b.lowStockThreshold) !== null) product.lowStockThreshold = num(b.lowStockThreshold);
  if (b.isFeatured !== undefined) product.isFeatured = toBool(b.isFeatured);
  if (b.isActive !== undefined) product.isActive = toBool(b.isActive);

  for (const field of ['sizes', 'colors', 'tags']) {
    const list = parseList(b[field]);
    if (list !== undefined) product[field] = list;
  }

  if (product.mrp < product.price) {
    res.status(400);
    throw new Error('MRP cannot be lower than the selling price. Update the MRP as well.');
  }

  // Images: remove the requested ones, then add new uploads
  const removeList = parseList(b.removeImages) || [];
  const removed = product.images.filter((img) => removeList.includes(img));
  const remaining = product.images.filter((img) => !removeList.includes(img));
  const added = (req.files || []).map((f) => `/uploads/products/${f.filename}`);

  if (remaining.length + added.length === 0) {
    res.status(400);
    throw new Error('A product must have at least one image');
  }
  if (remaining.length + added.length > MAX_IMAGES) {
    res.status(400);
    throw new Error(`A product can have at most ${MAX_IMAGES} images`);
  }
  product.images = [...remaining, ...added];

  await product.save();

  // Delete removed files only after the product saved successfully
  await Promise.all(removed.map(deleteUploadedFile));

  await product.populate('category', 'name slug group');
  res.json({ success: true, message: 'Product updated', product });
});

// @desc    Set the stock of a product (used by Manage Inventory)
// @route   PATCH /api/products/:id/stock
// @access  Admin
export const updateStock = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { stock: Number(req.body.stock) },
    { new: true, runValidators: true }
  ).populate('category', 'name slug group');

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ success: true, message: 'Stock updated', product });
});

// @desc    Delete a product, its images and its reviews
// @route   DELETE /api/products/:id
// @access  Admin
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  await Promise.all(product.images.map(deleteUploadedFile));
  await Review.deleteMany({ product: product._id });
  await product.deleteOne();

  res.json({ success: true, message: 'Product deleted' });
});

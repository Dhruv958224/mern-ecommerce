import asyncHandler from '../utils/asyncHandler.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { uniqueSlug } from '../utils/slugify.js';
import { deleteUploadedFile } from '../utils/files.js';

const toBool = (v) => v === true || v === 'true';

// Case-insensitive name check ("Men" and "men" count as the same)
const nameTaken = (name, excludeId) =>
  Category.findOne({ name, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }).collation({
    locale: 'en',
    strength: 2,
  });

const withProductCounts = async (categories) => {
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c.toJSON(), productCount: map.get(String(c._id)) || 0 }));
};

// @desc    List active categories
// @route   GET /api/categories
// @access  Public
export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, categories: await withProductCounts(categories) });
});

// @desc    List all categories including inactive ones
// @route   GET /api/categories/admin/all
// @access  Admin
export const listAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, categories: await withProductCounts(categories) });
});

// @desc    Get one category by slug
// @route   GET /api/categories/:slug
// @access  Public
export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    slug: String(req.params.slug).toLowerCase(),
    isActive: true,
  });
  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }
  res.json({ success: true, category });
});

// @desc    Create a category (optional image upload in field "image")
// @route   POST /api/categories
// @access  Admin
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, group, sortOrder, isActive, slug } = req.body;

  if (await nameTaken(name)) {
    res.status(409);
    throw new Error('A category with this name already exists');
  }

  const category = await Category.create({
    name,
    slug: await uniqueSlug(Category, slug || name),
    description: description || '',
    group: group || 'fashion',
    sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0,
    isActive: isActive === undefined ? true : toBool(isActive),
    image: req.file ? `/uploads/categories/${req.file.filename}` : '',
  });

  res.status(201).json({ success: true, message: 'Category created', category });
});

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Admin
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }

  const { name, description, group, sortOrder, isActive, slug, removeImage } = req.body;

  if (name !== undefined && name !== category.name) {
    if (await nameTaken(name, category._id)) {
      res.status(409);
      throw new Error('A category with this name already exists');
    }
    category.name = name;
  }

  // The slug stays the same unless you send a new one (changing it changes the category URL)
  if (slug && slug !== category.slug) {
    if (await Category.exists({ slug, _id: { $ne: category._id } })) {
      res.status(409);
      throw new Error('This slug is already used by another category');
    }
    category.slug = slug;
  }

  if (description !== undefined) category.description = description;
  if (group !== undefined) category.group = group;
  if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);
  if (isActive !== undefined) category.isActive = toBool(isActive);

  const oldImage = category.image;
  if (req.file) category.image = `/uploads/categories/${req.file.filename}`;
  else if (toBool(removeImage)) category.image = '';

  await category.save();

  if (oldImage && oldImage !== category.image) await deleteUploadedFile(oldImage);

  res.json({ success: true, message: 'Category updated', category });
});

// @desc    Delete a category (blocked while it still has products)
// @route   DELETE /api/categories/:id
// @access  Admin
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found');
  }

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    res.status(409);
    throw new Error(
      `Cannot delete: ${productCount} product(s) use this category. Move or delete them first.`
    );
  }

  await deleteUploadedFile(category.image);
  await category.deleteOne();

  res.json({ success: true, message: 'Category deleted' });
});
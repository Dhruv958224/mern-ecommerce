import Product from '../models/Product.js';
import { isObjectId } from './isObjectId.js';

// Finds a product by its MongoDB id or its slug
export const findProductByIdOrSlug = (idOrSlug, { includeInactive = false } = {}) => {
  const condition = isObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).toLowerCase() };
  if (!includeInactive) condition.isActive = true;
  return Product.findOne(condition).populate('category', 'name slug group');
};
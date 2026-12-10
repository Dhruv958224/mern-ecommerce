const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export default slugify;

// Returns a slug that is not used yet: "my-product", "my-product-2", ...
export const uniqueSlug = async (Model, text, excludeId) => {
  const base = slugify(text) || 'item';
  let slug = base;
  let i = 1;
  const taken = (s) =>
    Model.exists({ slug: s, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });

  while (await taken(slug)) {
    i += 1;
    slug = `${base}-${i}`;
  }
  return slug;
};
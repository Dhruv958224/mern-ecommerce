// Strict check. mongoose.isValidObjectId() also accepts any 12-character string,
// which would wrongly treat some slugs as ids.
export const isObjectId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
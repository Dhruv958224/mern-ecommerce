import asyncHandler from '../utils/asyncHandler.js';
import { SHOP } from '../config/shop.js';
import { sanitizeUser } from '../utils/generateToken.js';

const FIELDS = ['fullName', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'addressType'];

// Only whitelisted fields are ever copied from the request
const pickAddress = (body) => {
  const out = {};
  FIELDS.forEach((f) => {
    if (body[f] !== undefined) out[f] = String(body[f]).trim();
  });
  return out;
};

const toBool = (v) => v === true || v === 'true';
const save = (user) => user.save({ validateModifiedOnly: true });

// @desc    List my addresses
// @route   GET /api/users/addresses
// @access  Private
export const getAddresses = asyncHandler(async (req, res) => {
  res.json({ success: true, addresses: req.user.addresses });
});

// @desc    Add an address (the first one becomes the default)
// @route   POST /api/users/addresses
// @access  Private
export const addAddress = asyncHandler(async (req, res) => {
  const user = req.user;

  if (user.addresses.length >= SHOP.maxAddresses) {
    res.status(400);
    throw new Error(`You can save up to ${SHOP.maxAddresses} addresses`);
  }

  const makeDefault = toBool(req.body.isDefault) || user.addresses.length === 0;
  if (makeDefault) user.addresses.forEach((a) => { a.isDefault = false; });

  user.addresses.push({ ...pickAddress(req.body), isDefault: makeDefault });
  await save(user);

  const address = user.addresses[user.addresses.length - 1];
  res.status(201).json({ success: true, message: 'Address added', address, addresses: user.addresses });
});

// @desc    Update an address
// @route   PUT /api/users/addresses/:addressId
// @access  Private
export const updateAddress = asyncHandler(async (req, res) => {
  const user = req.user;
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    res.status(404);
    throw new Error('Address not found');
  }

  address.set(pickAddress(req.body));

  // Only "make default" is honoured. A default is removed by choosing another default.
  if (toBool(req.body.isDefault)) {
    user.addresses.forEach((a) => { a.isDefault = false; });
    address.isDefault = true;
  }

  await save(user);
  res.json({ success: true, message: 'Address updated', address, addresses: user.addresses });
});

// @desc    Make an address the default
// @route   PATCH /api/users/addresses/:addressId/default
// @access  Private
export const setDefaultAddress = asyncHandler(async (req, res) => {
  const user = req.user;
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    res.status(404);
    throw new Error('Address not found');
  }

  user.addresses.forEach((a) => { a.isDefault = false; });
  address.isDefault = true;

  await save(user);
  res.json({ success: true, message: 'Default address updated', addresses: user.addresses });
});

// @desc    Delete an address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
export const deleteAddress = asyncHandler(async (req, res) => {
  const user = req.user;
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    res.status(404);
    throw new Error('Address not found');
  }

  const wasDefault = address.isDefault;
  user.addresses.pull({ _id: address._id });
  if (wasDefault && user.addresses.length > 0) user.addresses[0].isDefault = true;

  await save(user);
  res.json({ success: true, message: 'Address deleted', addresses: user.addresses });
});

// @desc    Update my profile (name and phone)
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;

  if (req.body.name !== undefined) user.name = String(req.body.name).trim();
  if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();

  await save(user);
  res.json({ success: true, message: 'Profile updated', user: sanitizeUser(user) });
});
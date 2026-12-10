import express from 'express';
import { param } from 'express-validator';
import {
  getAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
  updateProfile,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { addressRules } from '../validators/addressValidators.js';
import { profileRules } from '../validators/profileValidators.js';

const router = express.Router();

router.use(protect);

const addressId = param('addressId').isMongoId().withMessage('Invalid address');

router.put('/profile', profileRules, validate, updateProfile);

router.get('/addresses', getAddresses);
router.post('/addresses', addressRules, validate, addAddress);
router.put('/addresses/:addressId', addressId, addressRules, validate, updateAddress);
router.patch('/addresses/:addressId/default', addressId, validate, setDefaultAddress);
router.delete('/addresses/:addressId', addressId, validate, deleteAddress);

export default router;
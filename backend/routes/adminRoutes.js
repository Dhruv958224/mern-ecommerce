import express from 'express';
import {
  getDashboardStats,
  listOrders,
  getAdminOrder,
  listUsers,
  getUser,
  setUserStatus,
  setUserRole,
  getInventorySummary,
  bulkUpdateStock,
} from '../controllers/adminController.js';
import {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/couponController.js';
import { protect } from '../middleware/authMiddleware.js';
import { admin } from '../middleware/adminMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { orderIdRule } from '../validators/orderValidators.js';
import {
  adminOrderListRules,
  userIdRule,
  userStatusRules,
  userRoleRules,
  bulkStockRules,
  couponCreateRules,
  couponUpdateRules,
  couponIdRules,
} from '../validators/adminValidators.js';

const router = express.Router();

// Every route below needs a logged-in admin
router.use(protect, admin);

router.get('/dashboard', getDashboardStats);

router.get('/orders', adminOrderListRules, validate, listOrders);
router.get('/orders/:id', orderIdRule, validate, getAdminOrder);

router.get('/users', listUsers);
router.get('/users/:id', userIdRule, validate, getUser);
router.patch('/users/:id/status', userStatusRules, validate, setUserStatus);
router.patch('/users/:id/role', userRoleRules, validate, setUserRole);

router.get('/inventory/summary', getInventorySummary);
router.patch('/inventory/bulk', bulkStockRules, validate, bulkUpdateStock);

router.get('/coupons', listCoupons);
router.post('/coupons', couponCreateRules, validate, createCoupon);
router.put('/coupons/:id', couponUpdateRules, validate, updateCoupon);
router.delete('/coupons/:id', couponIdRules, validate, deleteCoupon);

export default router;
import express from 'express';
import {
  getRestaurants,
  approveRestaurant,
  suspendRestaurant,
  renewSubscription,
  getGlobalStats,
  getSubscriptionPayments
} from '../controllers/superAdminController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Tất cả các route super admin đều yêu cầu quyền super_admin
router.use(authorize(['super_admin']));

router.get('/restaurants', getRestaurants);
router.put('/restaurants/:id/approve', approveRestaurant);
router.put('/restaurants/:id/suspend', suspendRestaurant);
router.post('/restaurants/:id/subscription', renewSubscription);
router.get('/payments', getSubscriptionPayments);
router.get('/stats', getGlobalStats);

export default router;

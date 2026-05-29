import express from 'express';
import { getStaffList, createStaff, toggleStaffStatus } from '../controllers/staffController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Chỉ cho phép admin (chủ nhà hàng) quản lý nhân sự
router.use(authorize(['admin']));

router.get('/', getStaffList);
router.post('/', createStaff);
router.put('/:id/status', toggleStaffStatus);

export default router;

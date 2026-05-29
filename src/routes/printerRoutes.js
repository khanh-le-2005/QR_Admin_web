import express from 'express';
import { getReceipt } from '../controllers/printerController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Chỉ nhân viên/chủ quán được quyền yêu cầu xuất bản in hóa đơn nhiệt
router.get('/receipt/:orderId', authorize(['admin', 'staff', 'chef']), getReceipt);

export default router;

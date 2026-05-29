import express from 'express';
import { 
  getVouchers, 
  createVoucher, 
  updateVoucher, 
  deleteVoucher, 
  applyVoucherCode 
} from '../controllers/voucherController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Khách xem mã giảm giá hoạt động và áp dụng thử
router.get('/', getVouchers);
router.post('/apply', applyVoucherCode);

// Chủ quán quản lý mã giảm giá
router.post('/', authorize(['admin']), createVoucher);
router.put('/:id', authorize(['admin']), updateVoucher);
router.delete('/:id', authorize(['admin']), deleteVoucher);

export default router;

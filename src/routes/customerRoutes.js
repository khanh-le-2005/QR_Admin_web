import express from 'express';
import { 
  getCustomers, 
  createCustomer, 
  getCustomerTransactions 
} from '../controllers/customerController.js';

const router = express.Router();

// Khách hoặc nhân viên tra cứu và đăng ký thành viên
router.get('/', getCustomers);
router.post('/', createCustomer);

// Xem lịch sử tích lũy/tiêu điểm
router.get('/:id/transactions', getCustomerTransactions);

export default router;

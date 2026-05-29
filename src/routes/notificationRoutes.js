import express from 'express';
import { 
  getNotifications, 
  markAsRead, 
  clearNotifications,
  registerFcmToken
} from '../controllers/notificationController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Đăng ký FCM token (Công khai cho cả khách tại bàn hoặc tài khoản đăng nhập)
router.post('/register-token', registerFcmToken);

// Tất cả các route bên dưới yêu cầu vai trò nhân sự trong nhà hàng
router.use(authorize(['admin', 'staff', 'chef']));

router.get('/', getNotifications);
router.put('/mark-read', markAsRead);
router.delete('/', authorize(['admin']), clearNotifications); // Chỉ chủ quán (admin) mới được phép dọn dẹp thông báo

export default router;

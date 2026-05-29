import express from 'express';
import { 
  createReview, 
  getReviews, 
  getReviewStats, 
  replyToReview 
} from '../controllers/reviewController.js';
import { authorize } from '../security/SecurityMiddleware.js';

const router = express.Router();

// Khách gửi đánh giá (Public) hoặc lấy đánh giá công khai
router.post('/', createReview);
router.get('/', getReviews);

// Chủ quán / nhân viên xem thống kê đánh giá & trả lời đánh giá
router.get('/stats', authorize(['admin', 'staff', 'chef']), getReviewStats);
router.put('/:id/reply', authorize(['admin', 'staff']), replyToReview);

export default router;

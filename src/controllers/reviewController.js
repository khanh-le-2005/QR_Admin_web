import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

// Khách gửi đánh giá (Public)
export const createReview = catchAsync(async (req, res) => {
  const { orderId, rating, comment, customerName } = req.body;

  if (!orderId || !rating) {
    throw new BadRequestError('Vui lòng cung cấp mã đơn hàng và số sao đánh giá');
  }

  if (rating < 1 || rating > 5) {
    throw new BadRequestError('Số sao đánh giá phải từ 1 đến 5');
  }

  // Kiểm tra xem đơn hàng đã được đánh giá chưa
  const existingReview = await Review.findOne({ orderId });
  if (existingReview) {
    throw new BadRequestError('Đơn hàng này đã được đánh giá trước đó');
  }

  // Tìm đơn hàng để lấy restaurantId
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Không tìm thấy đơn hàng tương ứng');
  }

  const review = new Review({
    restaurantId: order.restaurantId,
    orderId,
    customerName: customerName || 'Khách ẩn danh',
    rating,
    comment
  });

  await review.save();
  res.status(201).json({ success: true, data: review });
});

// Lấy danh sách đánh giá
export const getReviews = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId;

  // Nếu người dùng đã đăng nhập (chủ quán/nhân viên)
  if (req.user && req.user.role !== 'super_admin') {
    restaurantId = req.user.restaurantId;
  }

  // Hỗ trợ tìm kiếm theo slug nhà hàng (dành cho khách hàng)
  if (!restaurantId && req.query.restaurantSlug) {
    const { Restaurant } = await import('../models/Restaurant.js');
    const rest = await Restaurant.findOne({ slug: req.query.restaurantSlug });
    if (rest) {
      restaurantId = rest._id;
    }
  }

  if (!restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId hoặc restaurantSlug)');
  }

  const reviews = await Review.find({ restaurantId })
    .sort({ createdAt: -1 });

  res.json({ success: true, data: reviews });
});

// Thống kê điểm đánh giá trung bình và cơ cấu sao (Chủ quán)
export const getReviewStats = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;

  const reviews = await Review.find({ restaurantId });
  const total = reviews.length;

  if (total === 0) {
    return res.json({
      success: true,
      data: {
        averageRating: 0,
        totalReviews: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      }
    });
  }

  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRating = Math.round((sum / total) * 10) / 10; // Làm tròn 1 chữ số thập phân

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach(r => {
    if (distribution[r.rating] !== undefined) {
      distribution[r.rating]++;
    }
  });

  res.json({
    success: true,
    data: {
      averageRating,
      totalReviews: total,
      distribution
    }
  });
});

// Chủ quán trả lời đánh giá
export const replyToReview = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;
  const { reply } = req.body;

  if (!reply) {
    throw new BadRequestError('Vui lòng cung cấp nội dung phản hồi');
  }

  const review = await Review.findOne({ _id: id, restaurantId });
  if (!review) {
    throw new NotFoundError('Không tìm thấy đánh giá tương ứng tại nhà hàng');
  }

  review.reply = reply;
  review.replyAt = new Date();
  await review.save();

  res.json({ success: true, message: 'Đã phản hồi đánh giá thành công', data: review });
});

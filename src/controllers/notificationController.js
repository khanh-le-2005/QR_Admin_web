import { Notification } from '../models/Notification.js';
import { FcmToken } from '../models/FcmToken.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError } from '../utils/AppError.js';

// Lấy danh sách thông báo
export const getNotifications = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  if (!restaurantId) throw new BadRequestError('restaurantId is required');

  const query = { restaurantId };
  
  // Lọc theo đối tượng nhận (staff / kitchen / all)
  if (req.query.target) {
    query.target = { $in: [req.query.target, 'all'] };
  }

  // Lọc theo trạng thái đã đọc/chưa đọc
  if (req.query.isRead !== undefined) {
    query.isRead = req.query.isRead === 'true';
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;

  const total = await Notification.countDocuments(query);
  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('orderId', 'tableName total status orderCode');

  res.json({
    success: true,
    data: notifications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

// Đánh dấu đã đọc
export const markAsRead = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { notificationIds } = req.body;

  const query = { restaurantId };
  
  // Nếu truyền danh sách ID cụ thể, chỉ cập nhật những ID đó
  if (notificationIds && Array.isArray(notificationIds) && notificationIds.length > 0) {
    query._id = { $in: notificationIds };
  }

  await Notification.updateMany(query, { $set: { isRead: true } });

  res.json({
    success: true,
    message: 'Đã cập nhật trạng thái đã đọc cho các thông báo'
  });
});

// Dọn dẹp/Xóa thông báo
export const clearNotifications = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { onlyRead } = req.query;

  const query = { restaurantId };
  if (onlyRead === 'true') {
    query.isRead = true;
  }

  const result = await Notification.deleteMany(query);

  res.json({
    success: true,
    message: `Đã dọn dẹp thành công ${result.deletedCount} thông báo`
  });
});

// Đăng ký FCM Token thiết bị
export const registerFcmToken = catchAsync(async (req, res) => {
  const { token, deviceType, restaurantId, customerPhone, tableId } = req.body;

  if (!token) {
    throw new BadRequestError('Vui lòng cung cấp token thiết bị');
  }

  const targetRestaurantId = req.user?.restaurantId || restaurantId;
  if (!targetRestaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId)');
  }

  const updateData = {
    restaurantId: targetRestaurantId,
    deviceType: deviceType || 'android',
    updatedAt: new Date()
  };

  if (req.user?.id) {
    updateData.userId = req.user.id;
  }
  if (customerPhone) {
    updateData.customerPhone = customerPhone.trim();
  }
  if (tableId) {
    updateData.tableId = String(tableId);
  }

  await FcmToken.findOneAndUpdate(
    { token: token.trim() },
    { $set: updateData },
    { upsert: true, new: true }
  );

  res.json({
    success: true,
    message: 'Đăng ký token thiết bị nhận thông báo đẩy thành công'
  });
});


import { AuditLog } from '../models/AuditLog.js';
import { catchAsync } from '../utils/catchAsync.js';

export const getAuditLogs = catchAsync(async (req, res) => {
  const query = {};

  if (req.user.role !== 'super_admin') {
    // Chủ quán chỉ xem được nhật ký của quán mình
    query.restaurantId = req.user.restaurantId;
  } else {
    // Super admin có thể xem toàn bộ hoặc lọc theo quán
    if (req.query.restaurantId) {
      query.restaurantId = req.query.restaurantId;
    }
  }

  if (req.query.userId) {
    query.userId = req.query.userId;
  }
  if (req.query.action) {
    query.action = req.query.action;
  }
  if (req.query.resource) {
    query.resource = req.query.resource;
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;

  const total = await AuditLog.countDocuments(query);
  const logs = await AuditLog.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    success: true,
    data: logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

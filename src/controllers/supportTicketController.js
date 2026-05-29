import { SupportTicket } from '../models/SupportTicket.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';
import AuditLogService from '../services/AuditLogService.js';

// Chủ quán tạo yêu cầu hỗ trợ mới
export const createSupportTicket = catchAsync(async (req, res) => {
  const { title, description, category, priority, imageUrl } = req.body;
  const userId = req.user.id;
  const restaurantId = req.user.restaurantId;

  if (!title || !description) {
    throw new BadRequestError('Vui lòng nhập tiêu đề và nội dung yêu cầu hỗ trợ');
  }

  const ticket = new SupportTicket({
    restaurantId,
    userId,
    title: title.trim(),
    description: description.trim(),
    imageUrl: imageUrl ? imageUrl.trim() : undefined,
    category: category || 'technical',
    priority: priority || 'medium',
    status: 'pending'
  });

  await ticket.save();

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'CREATE_SUPPORT_TICKET', 'SupportTicket', ticket._id, { title, category });

  res.status(201).json({ success: true, message: 'Tạo yêu cầu hỗ trợ thành công', data: ticket });
});

// Lấy danh sách yêu cầu hỗ trợ
export const getSupportTickets = catchAsync(async (req, res) => {
  const query = {};

  if (req.user.role !== 'super_admin') {
    // Chủ quán chỉ xem được ticket của quán mình
    query.restaurantId = req.user.restaurantId;
  } else {
    // Super admin có thể lọc theo nhà hàng
    if (req.query.restaurantId) {
      query.restaurantId = req.query.restaurantId;
    }
  }

  if (req.query.status) {
    query.status = req.query.status;
  }
  if (req.query.category) {
    query.category = req.query.category;
  }

  const tickets = await SupportTicket.find(query)
    .populate('userId', 'name email role')
    .populate('restaurantId', 'name')
    .sort({ updatedAt: -1 });

  res.json({ success: true, data: tickets });
});

// Phản hồi yêu cầu hỗ trợ
export const replyToSupportTicket = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { message, status } = req.body;
  const userId = req.user.id;
  const userName = req.user.name || req.user.email;

  if (!message) {
    throw new BadRequestError('Vui lòng cung cấp nội dung phản hồi');
  }

  const query = { _id: id };
  if (req.user.role !== 'super_admin') {
    query.restaurantId = req.user.restaurantId;
  }

  const ticket = await SupportTicket.findOne(query);
  if (!ticket) {
    throw new NotFoundError('Không tìm thấy yêu cầu hỗ trợ');
  }

  // Thêm phản hồi vào danh sách
  ticket.replies.push({
    senderId: userId,
    senderName: userName,
    message: message.trim()
  });

  // Tự động chuyển trạng thái
  if (status) {
    if (!['pending', 'in_progress', 'completed'].includes(status)) {
      throw new BadRequestError('Trạng thái cập nhật không hợp lệ');
    }
    ticket.status = status;
  } else if (req.user.role === 'super_admin' && ticket.status === 'pending') {
    ticket.status = 'in_progress';
  }

  await ticket.save();

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'REPLY_SUPPORT_TICKET', 'SupportTicket', id, { messageLength: message.length });

  res.json({ success: true, message: 'Đã gửi phản hồi thành công', data: ticket });
});

// Cập nhật trạng thái yêu cầu
export const updateSupportTicketStatus = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || !['pending', 'in_progress', 'completed'].includes(status)) {
    throw new BadRequestError('Trạng thái cập nhật không hợp lệ');
  }

  const query = { _id: id };
  if (req.user.role !== 'super_admin') {
    query.restaurantId = req.user.restaurantId;
  }

  const ticket = await SupportTicket.findOne(query);
  if (!ticket) {
    throw new NotFoundError('Không tìm thấy yêu cầu hỗ trợ');
  }

  ticket.status = status;
  await ticket.save();

  // Ghi nhật ký hoạt động
  await AuditLogService.logActivity(req, 'UPDATE_SUPPORT_TICKET_STATUS', 'SupportTicket', id, { status });

  res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: ticket });
});

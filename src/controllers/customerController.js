import { CustomerProfile } from '../models/CustomerProfile.js';
import { LoyaltyTransaction } from '../models/LoyaltyTransaction.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';
import AuditLogService from '../services/AuditLogService.js';

// Tra cứu thành viên hoặc tìm kiếm danh sách
export const getCustomers = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId;
  
  if (req.user) {
    restaurantId = req.user.restaurantId;
  }

  if (!restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId)');
  }

  const { phone, q } = req.query;

  // Nếu tìm chính xác theo số điện thoại
  if (phone) {
    const customer = await CustomerProfile.findOne({ restaurantId, phone: phone.trim() });
    if (!customer) {
      throw new NotFoundError('Không tìm thấy khách hàng với số điện thoại này');
    }
    return res.json({ success: true, data: customer });
  }

  const query = { restaurantId };
  if (q) {
    query.$or = [
      { name: new RegExp(q, 'i') },
      { phone: new RegExp(q, 'i') }
    ];
  }

  const customers = await CustomerProfile.find(query).sort({ totalSpent: -1 });
  res.json({ success: true, data: customers });
});

// Đăng ký thành viên mới
export const createCustomer = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId;

  if (req.user) {
    restaurantId = req.user.restaurantId;
  }

  if (!restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId)');
  }

  const { phone, name, email } = req.body;

  if (!phone || !name) {
    throw new BadRequestError('Vui lòng cung cấp tên và số điện thoại đăng ký');
  }

  const formattedPhone = phone.trim();

  // Kiểm tra trùng SĐT
  const existing = await CustomerProfile.findOne({ restaurantId, phone: formattedPhone });
  if (existing) {
    throw new BadRequestError('Số điện thoại này đã được đăng ký thành viên tại nhà hàng');
  }

  const customer = new CustomerProfile({
    restaurantId,
    phone: formattedPhone,
    name: name.trim(),
    email: email ? email.trim() : undefined
  });

  await customer.save();

  // Ghi nhật ký hoạt động
  if (req.user) {
    await AuditLogService.logActivity(req, 'CREATE_CUSTOMER', 'CustomerProfile', customer._id, { phone: formattedPhone, name });
  }

  res.status(201).json({ success: true, message: 'Đăng ký thành viên thành công', data: customer });
});

// Lấy lịch sử giao dịch tích điểm của thành viên
export const getCustomerTransactions = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId;

  if (req.user) {
    restaurantId = req.user.restaurantId;
  }

  if (!restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId)');
  }

  const { id } = req.params;

  const customer = await CustomerProfile.findOne({ _id: id, restaurantId });
  if (!customer) {
    throw new NotFoundError('Không tìm thấy khách hàng này');
  }

  const transactions = await LoyaltyTransaction.find({ customerId: id, restaurantId })
    .sort({ createdAt: -1 });

  res.json({ success: true, data: transactions });
});

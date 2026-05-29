import { Voucher } from '../models/Voucher.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';
import AuditLogService from '../services/AuditLogService.js';

// Lấy danh sách mã giảm giá
export const getVouchers = catchAsync(async (req, res) => {
  let restaurantId = req.query.restaurantId;

  if (req.user && req.user.role !== 'super_admin') {
    restaurantId = req.user.restaurantId;
  }

  if (!restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp mã nhà hàng (restaurantId)');
  }

  const now = new Date();
  const query = { restaurantId };

  // Khách vãng lai xem công khai -> chỉ lấy các mã active và trong thời hạn
  if (!req.user) {
    query.status = 'active';
    query.startDate = { $lte: now };
    query.endDate = { $gte: now };
    // Lọc các mã chưa hết lượt dùng
    query.$expr = { $lt: ['$usedCount', '$usageLimit'] };
  }

  const vouchers = await Voucher.find(query).sort({ endDate: 1 });
  res.json({ success: true, data: vouchers });
});

// Thêm mã giảm giá mới (Admin)
export const createVoucher = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { code, discountType, discountValue, minOrderValue, maxDiscount, startDate, endDate, usageLimit } = req.body;

  if (!code || !discountType || discountValue === undefined || !startDate || !endDate) {
    throw new BadRequestError('Vui lòng cung cấp đầy đủ: mã code, loại giảm giá, giá trị và thời gian hiệu lực');
  }

  const formattedCode = code.toUpperCase().trim();

  // Kiểm tra trùng mã trong quán
  const existing = await Voucher.findOne({ restaurantId, code: formattedCode });
  if (existing) {
    throw new BadRequestError('Mã giảm giá này đã tồn tại trong nhà hàng của bạn');
  }

  const voucher = new Voucher({
    restaurantId,
    code: formattedCode,
    discountType,
    discountValue,
    minOrderValue: minOrderValue || 0,
    maxDiscount,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    usageLimit: usageLimit || 100
  });

  await voucher.save();

  // Ghi nhật ký
  await AuditLogService.logActivity(req, 'CREATE_VOUCHER', 'Voucher', voucher._id, { code: formattedCode, discountType, discountValue });

  res.status(201).json({ success: true, message: 'Đã tạo mã giảm giá mới thành công', data: voucher });
});

// Cập nhật mã giảm giá (Admin)
export const updateVoucher = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;

  const voucher = await Voucher.findOne({ _id: id, restaurantId });
  if (!voucher) {
    throw new NotFoundError('Không tìm thấy mã giảm giá');
  }

  const fieldsToUpdate = [
    'discountType', 'discountValue', 'minOrderValue', 'maxDiscount', 
    'startDate', 'endDate', 'usageLimit', 'status'
  ];

  fieldsToUpdate.forEach(field => {
    if (req.body[field] !== undefined) {
      if (field === 'startDate' || field === 'endDate') {
        voucher[field] = new Date(req.body[field]);
      } else {
        voucher[field] = req.body[field];
      }
    }
  });

  await voucher.save();

  // Ghi nhật ký
  await AuditLogService.logActivity(req, 'UPDATE_VOUCHER', 'Voucher', voucher._id, req.body);

  res.json({ success: true, message: 'Cập nhật mã giảm giá thành công', data: voucher });
});

// Xóa mã giảm giá (Admin)
export const deleteVoucher = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;

  const voucher = await Voucher.findOneAndDelete({ _id: id, restaurantId });
  if (!voucher) {
    throw new NotFoundError('Không tìm thấy mã giảm giá để xóa');
  }

  // Ghi nhật ký
  await AuditLogService.logActivity(req, 'DELETE_VOUCHER', 'Voucher', id, { code: voucher.code });

  res.json({ success: true, message: 'Đã xóa mã giảm giá thành công' });
});

// Khách áp dụng mã giảm giá để tính số tiền giảm (Public)
export const applyVoucherCode = catchAsync(async (req, res) => {
  const { code, totalValue, restaurantId } = req.body;

  if (!code || totalValue === undefined || !restaurantId) {
    throw new BadRequestError('Vui lòng cung cấp đầy đủ: mã code, tổng tiền đơn và restaurantId');
  }

  const formattedCode = code.toUpperCase().trim();
  const now = new Date();

  const voucher = await Voucher.findOne({
    restaurantId,
    code: formattedCode,
    status: 'active',
    startDate: { $lte: now },
    endDate: { $gte: now }
  });

  if (!voucher) {
    throw new BadRequestError('Mã giảm giá không tồn tại hoặc đã hết hạn sử dụng');
  }

  if (voucher.usedCount >= voucher.usageLimit) {
    throw new BadRequestError('Mã giảm giá đã hết lượt sử dụng');
  }

  if (Number(totalValue) < voucher.minOrderValue) {
    throw new BadRequestError(`Đơn hàng chưa đạt giá trị tối thiểu ${voucher.minOrderValue.toLocaleString('vi-VN')}đ để sử dụng mã này`);
  }

  let discountAmount = 0;
  if (voucher.discountType === 'fixed') {
    discountAmount = voucher.discountValue;
  } else if (voucher.discountType === 'percentage') {
    discountAmount = Math.round(Number(totalValue) * (voucher.discountValue / 100));
    if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
      discountAmount = voucher.maxDiscount;
    }
  }

  // Số tiền giảm không vượt quá tổng đơn hàng
  if (discountAmount > Number(totalValue)) {
    discountAmount = Number(totalValue);
  }

  res.json({
    success: true,
    message: 'Áp dụng mã giảm giá thành công',
    data: {
      code: formattedCode,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      discountAmount
    }
  });
});

import { User } from '../models/User.js';
import { catchAsync } from '../utils/catchAsync.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

// Danh sách nhân sự của nhà hàng (loại trừ chính Admin đang đăng nhập)
export const getStaffList = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const currentUserId = req.user.id;

  const staff = await User.find({ 
    restaurantId, 
    _id: { $ne: currentUserId },
    role: { $in: ['staff', 'chef', 'admin'] }
  })
  .select('-password')
  .sort({ role: 1, name: 1 });

  res.json({ success: true, data: staff });
});

// Thêm nhân sự mới
export const createStaff = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    throw new BadRequestError('Vui lòng cung cấp đầy đủ thông tin: tên, email, mật khẩu và vai trò');
  }

  if (!['staff', 'chef', 'admin'].includes(role)) {
    throw new BadRequestError('Vai trò không hợp lệ. Phải là staff, chef hoặc admin');
  }

  // Kiểm tra email tồn tại
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new BadRequestError('Email này đã được sử dụng');
  }

  const newStaff = new User({
    name,
    email,
    password, // Mongoose hook pre('save') sẽ tự động hash password
    role,
    restaurantId,
    isVerified: true, // Tài khoản do chủ quán tự tạo nên mặc định đã xác minh
    isActive: true
  });

  await newStaff.save();

  const staffData = newStaff.toObject();
  delete staffData.password;

  res.status(201).json({ success: true, data: staffData });
});

// Kích hoạt / Vô hiệu hóa tài khoản nhân viên
export const toggleStaffStatus = catchAsync(async (req, res) => {
  const restaurantId = req.user.restaurantId;
  const { id } = req.params;
  const { isActive } = req.body;

  if (isActive === undefined) {
    throw new BadRequestError('Vui lòng cung cấp trạng thái isActive (true/false)');
  }

  if (id === req.user.id.toString()) {
    throw new BadRequestError('Bạn không thể tự vô hiệu hóa tài khoản của chính mình');
  }

  const staff = await User.findOne({ _id: id, restaurantId });
  if (!staff) {
    throw new NotFoundError('Không tìm thấy nhân sự này tại quán');
  }

  staff.isActive = isActive;
  await staff.save();

  res.json({ 
    success: true, 
    message: `Đã ${isActive ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản nhân viên thành công`,
    data: {
      id: staff._id,
      name: staff.name,
      email: staff.email,
      isActive: staff.isActive
    }
  });
});

import { User } from '../models/User.js';
import JwtUtil from './JwtUtil.js';
import { UnauthorizedError, BadRequestError } from '../utils/AppError.js';
import emailService from '../services/emailService.js';

class AuthService {
  async authenticateUser(email, password) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
    }
    
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
    }

    if (user.isActive === false) {
      throw new UnauthorizedError('Tài khoản của bạn đã bị vô hiệu hóa.');
    }

    // Kiểm tra trạng thái nhà hàng và thuê bao
    if (user.role !== 'super_admin' && user.restaurantId) {
      const { Restaurant } = await import('../models/Restaurant.js');
      const restaurant = await Restaurant.findById(user.restaurantId);
      if (restaurant) {
        if (restaurant.status === 'pending') {
          throw new UnauthorizedError('Nhà hàng của bạn đang chờ phê duyệt từ quản trị viên.');
        }
        if (restaurant.status === 'inactive') {
          throw new UnauthorizedError('Nhà hàng của bạn đã bị khóa tạm thời. Vui lòng liên hệ hỗ trợ.');
        }
        if (restaurant.subscriptionStatus === 'expired') {
          throw new UnauthorizedError('Gói dịch vụ của nhà hàng bạn đã hết hạn. Vui lòng gia hạn.');
        }
      }
    }

    // Kiểm tra tài khoản đã xác minh chưa (Bỏ qua super_admin nếu có)
    if (user.isVerified === false && user.role !== 'super_admin') {
      // Xử lý tương thích ngược: Tài khoản cũ (seed data) không có mã xác minh thì tự động duyệt
      if (!user.verificationCode && !user.verificationExpiresAt) {
        user.isVerified = true;
        await user.save();
      } else {
        return {
          unverified: true,
          isVerified: false,
          email: user.email,
          message: 'Tài khoản chưa được xác minh. Vui lòng kiểm tra email để lấy mã xác minh 6 số.'
        };
      }
    }
    
    const userObj = user.toObject();
    delete userObj.password;
    
    const token = JwtUtil.generateToken({
      id: user._id,
      role: user.role,
      email: user.email,
      name: user.name,
      restaurantId: user.restaurantId // Thêm restaurantId vào token
    });

    const refreshToken = JwtUtil.generateRefreshToken({
      id: user._id,
      role: user.role,
      restaurantId: user.restaurantId
    });

    return { user: userObj, token, refreshToken };
  }

  async registerRestaurant(data) {
    const { email, password, name, restaurantName, address, phone } = data;
    const phoneVal = phone || data.phoneNumber || data.phone;
    
    // 1. Kiểm tra email tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('Email này đã được sử dụng');
    }

    // 2. Tạo nhà hàng mới
    const { Restaurant } = await import('../models/Restaurant.js');
    const restaurant = new Restaurant({
      name: restaurantName,
      address: address,
      email: email,
      phone: phoneVal,
      status: 'pending',
      subscriptionPlan: 'trial',
      subscriptionStatus: 'active',
      expiredAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 ngày dùng thử
    });
    await restaurant.save();

    // 3. Tạo mã xác minh 6 số ngẫu nhiên
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

    // 4. Tạo User chủ nhà hàng (Admin) gắn với restaurantId vừa tạo
    const user = new User({
      email,
      password,
      name,
      role: 'admin',
      restaurantId: restaurant._id,
      isVerified: false,
      verificationCode,
      verificationExpiresAt
    });
    await user.save();

    // 5. Gửi email xác minh
    await emailService.sendVerificationEmail(email, verificationCode);

    return { user, restaurant };
  }

  async registerUser(data) {
    const { email, password, name } = data;
    
    // Kiểm tra email tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('Email này đã được sử dụng');
    }

    // Tạo mã xác minh 6 số ngẫu nhiên
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

    // Tạo User khách hàng mới
    const user = new User({
      email,
      password,
      name,
      role: 'customer',
      isVerified: false,
      verificationCode,
      verificationExpiresAt
    });
    await user.save();

    // Gửi email xác minh
    await emailService.sendVerificationEmail(email, verificationCode);

    return user;
  }

  async verifyEmail(email, code) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new BadRequestError('Tài khoản không tồn tại');
    }
    if (user.isVerified) {
      throw new BadRequestError('Tài khoản đã được xác minh trước đó');
    }
    if (!user.verificationCode || user.verificationCode !== code) {
      throw new BadRequestError('Mã xác minh 6 số không chính xác');
    }
    if (user.verificationExpiresAt && user.verificationExpiresAt < new Date()) {
      throw new BadRequestError('Mã xác minh đã hết hạn (quá 10 phút)');
    }

    // Phê duyệt tài khoản
    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationExpiresAt = undefined;
    await user.save();

    return user;
  }

  async forgotPassword(email) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new BadRequestError('Tài khoản không tồn tại trong hệ thống');
    }

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

    user.resetPasswordCode = resetCode;
    user.resetPasswordExpiresAt = resetExpiresAt;
    await user.save();

    await emailService.sendResetPasswordEmail(email, resetCode);

    return true;
  }

  async resetPassword(email, code, newPassword) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new BadRequestError('Tài khoản không tồn tại');
    }
    if (!user.resetPasswordCode || user.resetPasswordCode !== code) {
      throw new BadRequestError('Mã xác minh đặt lại mật khẩu không chính xác');
    }
    if (user.resetPasswordExpiresAt && user.resetPasswordExpiresAt < new Date()) {
      throw new BadRequestError('Mã xác minh đã hết hạn (quá 10 phút)');
    }

    user.password = newPassword; // Mongoose pre-save hook sẽ tự động băm (hash) mật khẩu mới
    user.resetPasswordCode = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();

    return user;
  }
}

export default new AuthService();

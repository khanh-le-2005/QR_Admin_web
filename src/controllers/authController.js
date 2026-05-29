import AuthService from '../security/AuthService.js';
import { catchAsync } from "../utils/catchAsync.js";
import { BadRequestError } from "../utils/AppError.js";

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
     throw new BadRequestError('Email và mật khẩu không được để trống');
  }
  
  const result = await AuthService.authenticateUser(email, password);
  if (result.unverified) {
    return res.status(403).json({
      success: false,
      isVerified: false,
      email: result.email,
      message: result.message
    });
  }
  
  res.json({
    success: true,
    user: result.user,
    token: result.token,
    refreshToken: result.refreshToken
  });
});

export const registerRestaurant = catchAsync(async (req, res) => {
  const result = await AuthService.registerRestaurant(req.body);
  
  res.status(201).json({
    success: true,
    message: "Đăng ký nhà hàng thành công! Vui lòng kiểm tra email để lấy mã xác minh 6 số.",
    data: result
  });
});

export const register = catchAsync(async (req, res) => {
  const result = await AuthService.registerUser(req.body);
  
  res.status(201).json({
    success: true,
    message: "Đăng ký tài khoản thành công! Vui lòng kiểm tra email để lấy mã xác minh 6 số.",
    data: {
      _id: result._id,
      name: result.name,
      email: result.email,
      role: result.role
    }
  });
});

export const verifyEmail = catchAsync(async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    throw new BadRequestError('Email và mã xác minh không được để trống');
  }

  const user = await AuthService.verifyEmail(email, code);

  res.json({
    success: true,
    message: 'Xác minh tài khoản thành công! Bạn đã có thể đăng nhập.',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new BadRequestError('Vui lòng cung cấp email');
  }

  await AuthService.forgotPassword(email);

  res.json({
    success: true,
    message: 'Mã xác minh đặt lại mật khẩu 6 số đã được gửi đến email của bạn.'
  });
});

export const resetPassword = catchAsync(async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    throw new BadRequestError('Email, mã xác minh và mật khẩu mới không được để trống');
  }

  await AuthService.resetPassword(email, code, newPassword);

  res.json({
    success: true,
    message: 'Đặt lại mật khẩu thành công! Bạn đã có thể đăng nhập bằng mật khẩu mới.'
  });
});

import React, { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth, Role } from '../contexts/AuthContext';
import { MonitorPlay, ArrowRight, Mail, Lock, ShieldAlert, CheckCircle2, X, KeyRound } from 'lucide-react';
import { authApi } from '../api/auth';

export const Login = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedRole, setSelectedRole] = useState<Role>('SUPER_ADMIN');
  const [email, setEmail] = useState('superadmin@example.com');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Trạng thái modal xác minh tài khoản chưa active
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyEmailAddress, setVerifyEmailAddress] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState(false);

  // Trạng thái modal quên mật khẩu
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState(1); // 1: nhập email, 2: nhập OTP và mật khẩu mới
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  if (isAuthenticated && user) {
    if (user.role === 'SUPER_ADMIN') return <Navigate to="/super-admin/overview" />;
    if (user.role === 'RESTAURANT_OWNER') return <Navigate to="/owner/dashboard" />;
    if (user.role === 'STAFF') return <Navigate to="/staff/orders" />;
  }

  const handleRoleChange = (role: Role) => {
    setSelectedRole(role);
    setError('');
    if (role === 'SUPER_ADMIN') {
      setEmail('superadmin@example.com');
      setPassword('123456');
    } else if (role === 'RESTAURANT_OWNER') {
      setEmail('admin@gmail.com');
      setPassword('123456');
    } else if (role === 'STAFF') {
      setEmail('staff@gmail.com');
      setPassword('123456');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (email === 'superadmin@example.com') {
        await login('SUPER_ADMIN');
      } else {
        await login({ email, password });
      }
    } catch (err: any) {
      console.error(err);
      if (err.unverified) {
        setVerifyEmailAddress(err.email || email);
        setOtpCode('');
        setVerifyError('');
        setVerifySuccess(false);
        setShowVerifyModal(true);
      } else {
        setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) {
      setVerifyError('Vui lòng nhập đủ 6 chữ số');
      return;
    }
    setVerifyLoading(true);
    setVerifyError('');
    try {
      await authApi.verifyEmail(verifyEmailAddress, otpCode);
      setVerifySuccess(true);
      
      // Chờ 1.5 giây để hiển thị thông báo thành công, sau đó tự động đăng nhập
      setTimeout(async () => {
        try {
          await login({ email: verifyEmailAddress, password });
          setShowVerifyModal(false);
        } catch (loginErr: any) {
          console.error('Tự động đăng nhập thất bại:', loginErr);
          setShowVerifyModal(false);
          setError('Tài khoản đã được xác minh thành công! Vui lòng đăng nhập lại.');
        }
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setVerifyError(err.response?.data?.message || err.message || 'Mã xác minh không chính xác hoặc đã hết hạn.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleSendForgotCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError('Vui lòng nhập địa chỉ email');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      await authApi.forgotPassword(forgotEmail);
      setForgotStep(2);
      setForgotOtp('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error(err);
      setForgotError(err.response?.data?.message || err.message || 'Gửi mã khôi phục thất bại.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotOtp.length !== 6) {
      setForgotError('Vui lòng nhập đủ mã xác minh 6 số');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('Mật khẩu mới phải từ 6 ký tự trở lên');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Mật khẩu xác nhận không khớp');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    try {
      await authApi.resetPassword({
        email: forgotEmail,
        code: forgotOtp,
        newPassword
      });
      setForgotSuccess(true);
      setTimeout(() => {
        setShowForgotModal(false);
        setForgotSuccess(false);
        setForgotStep(1);
        setEmail(forgotEmail);
        setPassword('');
        setError('');
      }, 2000);
    } catch (err: any) {
      console.error(err);
      setForgotError(err.response?.data?.message || err.message || 'Đặt lại mật khẩu thất bại.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    // Background màu xanh dương nhạt giống thiết kế
    <div className="min-h-screen bg-[#7a92f0] flex items-center justify-center p-4 sm:p-8 font-sans">
      
      {/* Khung Card chính */}
      <div className="w-full max-w-[1050px] min-h-[600px] bg-white rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.1)] flex flex-col md:flex-row">
        
        {/* === CỘT TRÁI - FORM ĐĂNG NHẬP === */}
        <div className="w-full md:w-1/2 p-10 sm:p-14 lg:px-16 flex flex-col justify-center bg-white">
          
          {/* Logo */}
          <div className="flex items-center space-x-2 mb-8">
            <div className="bg-[#5a6cf3] p-1.5 rounded-md flex items-center justify-center">
              {/* Thay bằng Logo Icon của bạn, ở đây dùng tạm icon chữ C để giống icon Q trong hình */}
              <span className="text-white font-bold text-sm px-1">&lt;</span>
            </div>
            <span className="text-[#1e2335] font-bold text-xl tracking-tight">QROrder</span>
          </div>

          {/* Tiêu đề */}
          <h1 className="text-[32px] font-extrabold text-[#1e2335] mb-6 tracking-tight">
            Welcome Back
          </h1>

          {/* Hiển thị lỗi */}
          {error && (
            <div className="bg-red-50 text-red-600 text-xs font-semibold p-3 rounded-md mb-4 border border-red-100 flex items-center">
              <span>{error}</span>
            </div>
          )}
          
          {/* Nút Google */}
          <button className="w-full flex items-center justify-center space-x-3 border border-gray-200 rounded-md py-2.5 hover:bg-gray-50 transition-colors mb-6 shadow-sm">
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5" />
            <span className="text-sm font-semibold text-gray-700">Log in with Google</span>
          </button>

          {/* Divider */}
          <div className="flex items-center mb-6">
            <div className="flex-grow border-t border-gray-100"></div>
            <span className="px-4 text-[11px] font-bold text-gray-300 uppercase tracking-widest">
              Or login with email
            </span>
            <div className="flex-grow border-t border-gray-100"></div>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            
            {/* Input Email */}
            <div>
              <label className="block text-xs font-bold text-[#1e2335] mb-1.5">Email Address</label>
              <input
                type="email"
                className="w-full border border-gray-200 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] focus:ring-1 focus:ring-[#5a6cf3] transition-colors placeholder-gray-400"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            {/* Input Password */}
            <div>
              <label className="block text-xs font-bold text-[#1e2335] mb-1.5">Password</label>
              <input
                type="password"
                className="w-full border border-gray-200 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] transition-colors placeholder-gray-400"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            {/* Select Role */}
            <div>
              <label className="block text-xs font-bold text-[#1e2335] mb-1.5">Select Role (Demo)</label>
              <select
                value={selectedRole}
                onChange={(e) => handleRoleChange(e.target.value as Role)}
                className="w-full border border-gray-200 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] bg-white text-gray-700 cursor-pointer"
                disabled={loading}
              >
                <option value="SUPER_ADMIN">Admin (Chủ nền tảng)</option>
                <option value="RESTAURANT_OWNER">Owner (Chủ cửa hàng)</option>
                <option value="STAFF">Staff (Nhân viên quán)</option>
              </select>
            </div>

            {/* Checkbox & Forgot Password */}
            <div className="flex items-center justify-between pt-1 pb-4">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded border-gray-300 text-[#5a6cf3] focus:ring-[#5a6cf3] cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-xs font-semibold text-gray-500 cursor-pointer">
                  Keep me logged in
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email !== 'superadmin@example.com' ? email : '');
                  setForgotStep(1);
                  setForgotError('');
                  setForgotSuccess(false);
                  setShowForgotModal(true);
                }}
                className="text-xs font-semibold text-[#f26a8d] hover:text-[#d95576] transition-colors focus:outline-none cursor-pointer"
              >
                Forgot your password?
              </button>
            </div>

            {/* Nút Log in */}
            <button
              type="submit"
              disabled={loading}
              className="relative w-full flex justify-center items-center py-3 border border-transparent rounded-md text-sm font-semibold text-white bg-[#5a6cf3] hover:bg-[#4d5ce0] focus:outline-none transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{loading ? 'Logging in...' : 'Log in'}</span>
              {!loading && <ArrowRight className="absolute right-4 h-4 w-4 text-white/70" />}
            </button>
          </form>

          {/* Đăng ký */}
          <p className="mt-6 text-center text-xs font-semibold text-gray-500">
            Don't have an account?{' '}
            <a href="#" className="text-[#f26a8d] hover:text-[#d95576] transition-colors">
              Sign up
            </a>
          </p>
        </div>

        {/* === CỘT PHẢI - HÌNH MINH HỌA === */}
        <div className="hidden md:flex md:w-1/2 bg-[#f6f8fd] flex-col relative p-10 pb-0 justify-between overflow-hidden border-l border-gray-100">
          
          {/* Header bên phải */}
          <div className="flex flex-col items-end text-right z-10">
            <div className="flex items-center space-x-2 text-[#1e2335] font-bold mb-2 text-sm">
              <MonitorPlay className="h-4 w-4" />
              <span>Sleeknote Academy</span>
            </div>
            <p className="text-xs text-gray-400 max-w-[250px] leading-relaxed mb-4 font-medium">
              We've got tips and tools to keep your business growing while you're out of the office.
            </p>
            <button className="border border-gray-300 text-gray-500 text-[10px] font-bold uppercase tracking-widest py-1.5 px-3 rounded-[4px] hover:bg-gray-200 hover:text-gray-700 transition-colors">
              Start Academy
            </button>
          </div>

          {/* Hình minh hoạ (Dùng link ảnh vector tương tự hoặc thay bằng ảnh gốc của bạn nếu có file export) */}
          <div className="flex-1 flex items-end justify-center w-full h-full pb-4">
             {/* Lưu ý: Nếu bạn có file ảnh trong folder assets, hãy thay `src` thành ảnh đó (ví dụ: src={LoginIllustration}) */}
            <img 
              src="https://illustrations.popsy.co/blue/work-from-home.svg" 
              alt="Workspace Illustration" 
              className="w-[120%] max-w-[450px] object-cover object-bottom translate-y-4"
              style={{ filter: 'hue-rotate(-10deg) saturate(1.2)' }} 
            />
          </div>
          
        </div>
        
      </div>

      {/* MODAL XÁC MINH OTP TÀI KHOẢN CHƯA KÍCH HOẠT */}
      {showVerifyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl relative border border-gray-100 flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowVerifyModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>

            {verifySuccess ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="bg-green-50 text-green-500 p-4 rounded-full mb-4 animate-bounce">
                  <CheckCircle2 className="h-12 w-12" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Xác minh thành công!</h3>
                <p className="text-sm text-gray-500">Đang tự động đăng nhập vào hệ thống...</p>
              </div>
            ) : (
              <form onSubmit={handleVerifyOTP} className="w-full flex flex-col items-center">
                <div className="bg-blue-50 text-[#5a6cf3] p-4 rounded-full mb-4">
                  <Mail className="h-10 w-10" />
                </div>
                <h3 className="text-xl font-extrabold text-[#1e2335] mb-2">Xác Minh Tài Khoản</h3>
                <p className="text-xs text-gray-500 mb-6 text-center max-w-[280px]">
                  Mã xác minh 6 số đã được gửi tới email <strong className="text-gray-800">{verifyEmailAddress}</strong>. Vui lòng nhập mã để kích hoạt tài khoản.
                </p>

                {verifyError && (
                  <div className="w-full bg-red-50 text-red-600 text-xs font-semibold p-3 rounded-lg mb-4 border border-red-100 flex items-center justify-center">
                    <ShieldAlert className="h-4 w-4 mr-2 flex-shrink-0" />
                    <span>{verifyError}</span>
                  </div>
                )}

                <div className="w-full mb-6">
                  <label className="block text-xs font-bold text-gray-500 mb-2 text-left uppercase tracking-wider">Mã xác minh OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="w-full text-center tracking-[12px] text-2xl font-extrabold border-2 border-gray-200 focus:border-[#5a6cf3] focus:outline-none rounded-xl py-3 px-2 bg-gray-50 transition-all placeholder-gray-300"
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    disabled={verifyLoading}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifyLoading}
                  className="w-full flex justify-center items-center py-3 border border-transparent rounded-xl text-sm font-semibold text-white bg-[#5a6cf3] hover:bg-[#4d5ce0] focus:outline-none transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>{verifyLoading ? 'Đang xác minh...' : 'Kích hoạt tài khoản'}</span>
                  {!verifyLoading && <ArrowRight className="ml-2 h-4 w-4 text-white/70" />}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL QUÊN MẬT KHẨU */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl relative border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>

            {forgotSuccess ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="bg-green-50 text-green-500 p-4 rounded-full mb-4 animate-bounce">
                  <CheckCircle2 className="h-12 w-12" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Đặt lại mật khẩu thành công!</h3>
                <p className="text-sm text-gray-500">Bạn đã có thể đăng nhập bằng mật khẩu mới của mình.</p>
              </div>
            ) : (
              <div>
                <div className="flex flex-col items-center text-center mb-6">
                  <div className="bg-rose-50 text-[#f26a8d] p-4 rounded-full mb-3">
                    <KeyRound className="h-10 w-10" />
                  </div>
                  <h3 className="text-xl font-extrabold text-[#1e2335]">Quên Mật Khẩu?</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-[280px]">
                    {forgotStep === 1 
                      ? 'Nhập địa chỉ email của bạn, chúng tôi sẽ gửi mã OTP xác minh đặt lại mật khẩu.' 
                      : `Mã OTP đã được gửi đến ${forgotEmail}. Hãy nhập mã và mật khẩu mới.`}
                  </p>
                </div>

                {forgotError && (
                  <div className="bg-red-50 text-red-600 text-xs font-semibold p-3 rounded-lg mb-4 border border-red-100 flex items-center justify-center">
                    <ShieldAlert className="h-4 w-4 mr-2 flex-shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotStep === 1 ? (
                  <form onSubmit={handleSendForgotCode} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1e2335] mb-1.5 uppercase tracking-wider">Email Address</label>
                      <input
                        type="email"
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] focus:ring-1 focus:ring-[#5a6cf3] transition-colors placeholder-gray-400"
                        placeholder="Nhập email tài khoản"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        disabled={forgotLoading}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="w-full flex justify-center items-center py-3 border border-transparent rounded-xl text-sm font-semibold text-white bg-[#5a6cf3] hover:bg-[#4d5ce0] focus:outline-none transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>{forgotLoading ? 'Đang gửi mã...' : 'Gửi mã xác minh'}</span>
                      {!forgotLoading && <ArrowRight className="ml-2 h-4 w-4 text-white/70" />}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Mã OTP (6 chữ số)</label>
                      <input
                        type="text"
                        maxLength={6}
                        className="w-full text-center tracking-[12px] text-xl font-bold border-2 border-gray-200 focus:border-[#5a6cf3] focus:outline-none rounded-xl py-2 px-2 bg-gray-50 transition-all placeholder-gray-300"
                        placeholder="000000"
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                        disabled={forgotLoading}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1e2335] mb-1.5 uppercase tracking-wider">Mật khẩu mới</label>
                      <input
                        type="password"
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] focus:ring-1 focus:ring-[#5a6cf3] transition-colors placeholder-gray-400"
                        placeholder="Nhập mật khẩu mới"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        disabled={forgotLoading}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1e2335] mb-1.5 uppercase tracking-wider">Xác nhận mật khẩu mới</label>
                      <input
                        type="password"
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#5a6cf3] focus:ring-1 focus:ring-[#5a6cf3] transition-colors placeholder-gray-400"
                        placeholder="Nhập lại mật khẩu mới"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={forgotLoading}
                        required
                      />
                    </div>

                    <div className="flex space-x-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setForgotStep(1)}
                        className="w-1/3 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-all focus:outline-none"
                        disabled={forgotLoading}
                      >
                        Quay lại
                      </button>
                      
                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="flex-1 flex justify-center items-center py-3 border border-transparent rounded-xl text-sm font-semibold text-white bg-[#5a6cf3] hover:bg-[#4d5ce0] focus:outline-none transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span>{forgotLoading ? 'Đang thực hiện...' : 'Đặt lại mật khẩu'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
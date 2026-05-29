import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const AddAccount = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Super Admin');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      alert('Vui lòng nhập đầy đủ các trường bắt buộc!');
      return;
    }

    // Đọc danh sách hiện tại
    let currentAccounts = [];
    const stored = localStorage.getItem('qr-ordering-accounts');
    if (stored) {
      try {
        currentAccounts = JSON.parse(stored);
      } catch (err) {
        currentAccounts = [];
      }
    }

    // Tạo object tài khoản mới
    const newAccount = {
      id: `acc_${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role: role,
      status: 'Hoạt động',
      lastLogin: 'Chưa đăng nhập'
    };

    const updated = [newAccount, ...currentAccounts];
    localStorage.setItem('qr-ordering-accounts', JSON.stringify(updated));

    alert('Tạo tài khoản quản trị mới thành công!');
    navigate(-1);
  };

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Thêm tài khoản quản trị</h1>
          <p className="text-[13px] text-gray-500 font-medium">Cấp phát tài khoản thuộc quyền quản trị tổng.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên hiển thị <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors" 
                placeholder="Quản trị viên 1" 
                required 
              />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên đăng nhập (Email) <span className="text-red-500">*</span></label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors" 
                placeholder="admin@domain.com" 
                required 
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Mật khẩu <span className="text-red-500">*</span></label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors" 
                placeholder="••••••••" 
                required 
              />
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Cấp độ truy cập</label>
              <select 
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors bg-white"
              >
                <option value="Super Admin">Quản trị hệ thống (Super Admin)</option>
                <option value="Support">Hỗ trợ viên (Support Staff)</option>
                <option value="Accounting">Kế toán (Accounting)</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" className="px-5 py-2.5 text-[13px] font-bold text-white bg-blue-500 hover:bg-blue-600 rounded-lg shadow-sm shadow-blue-500/30 transition-colors cursor-pointer">Tạo tài khoản</button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const Unauthorized = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleReturn = () => {
    if (user?.role === 'SUPER_ADMIN') navigate('/super-admin/overview');
    else if (user?.role === 'RESTAURANT_OWNER') navigate('/owner/dashboard');
    else if (user?.role === 'STAFF') navigate('/staff/orders');
    else navigate('/login');
  };

  return (
    <div className="flex h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <ShieldAlert className="h-24 w-24 text-red-500 mb-6" />
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">Từ chối truy cập</h1>
      <p className="text-gray-500 mb-8 max-w-md text-center">
        Bạn không có quyền xem trang này với vai trò hiện tại ({user?.role === 'SUPER_ADMIN' ? 'Chủ nền tảng' : user?.role === 'RESTAURANT_OWNER' ? 'Chủ quán' : 'Nhân viên'}).
      </p>
      <button
        onClick={handleReturn}
        className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        Quay lại Bảng điều khiển
      </button>
    </div>
  );
};

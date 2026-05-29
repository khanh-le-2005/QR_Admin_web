import React from 'react';
import { useAuth } from '../../contexts/AuthContext';

export const Profile = () => {
  const { user } = useAuth();
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Hồ sơ của tôi</h1>
        <p className="text-gray-500">Xem và cập nhật thông tin cá nhân của bạn.</p>
      </div>
      <div className="max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center space-x-6">
          <img src={user?.avatar} alt={user?.name} className="h-24 w-24 rounded-full bg-gray-100" />
          <div>
            <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
            <p className="text-gray-500">{user?.email}</p>
            <span className="mt-2 inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
              {user?.role === 'SUPER_ADMIN' ? 'Chủ nền tảng' : user?.role === 'RESTAURANT_OWNER' ? 'Chủ cửa hàng' : 'Nhân viên'}
            </span>
          </div>
        </div>
        <div className="mt-8 border-t pt-6">
          <button className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50">
            Đổi mật khẩu
          </button>
        </div>
      </div>
    </div>
  );
};

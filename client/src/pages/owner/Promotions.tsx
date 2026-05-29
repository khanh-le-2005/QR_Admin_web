import React from 'react';
import { useNavigate } from 'react-router-dom';

export const Promotions = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Khuyến mãi</h1>
          <p className="text-gray-500">Tạo mã giảm giá và flash sale.</p>
        </div>
        <div className="mt-4 sm:ml-4 sm:mt-0">
          <button onClick={() => navigate('new')} className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 cursor-pointer">
            Tạo khuyến mãi
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6 text-center text-gray-500">Danh sách khuyến mãi</div>
      </div>
    </div>
  );
};

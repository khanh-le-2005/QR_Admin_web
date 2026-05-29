import React from 'react';
import { useNavigate } from 'react-router-dom';

export const Combos = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col">
        <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Quản lý Combo</h1>
        <p className="text-[13px] text-gray-500 font-medium">Tạo và quản lý các combo thiết lập sẵn cho cửa hàng.</p>
      </div>

      <div className="flex justify-start">
         <button onClick={() => navigate('new')} className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-[13px] px-5 py-2.5 rounded-lg shadow-sm shadow-rose-500/30 transition-colors cursor-pointer">
            Thêm combo mới
         </button>
      </div>
      
      <div className="rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-8 h-64 flex items-center justify-center">
        <div className="text-[14px] font-medium text-gray-400">
          Danh sách combo
        </div>
      </div>
    </div>
  );
};

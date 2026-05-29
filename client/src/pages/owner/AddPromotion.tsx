import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const AddPromotion = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Tạo khuyến mãi mới</h1>
          <p className="text-[13px] text-gray-500 font-medium">Thiết lập mã giảm giá để thu hút khách hàng.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); navigate(-1); }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên chương trình</label>
              <input type="text" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" placeholder="Mừng khai trương" required />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Mã giảm giá</label>
              <input type="text" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors uppercase" placeholder="SUMMER2024" required />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Phần trăm giảm (%)</label>
              <input type="number" min={1} max={100} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" placeholder="10" required />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Đơn hàng tối thiểu (VNĐ)</label>
              <input type="number" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" placeholder="50000" />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Ngày bắt đầu</label>
              <input type="date" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" required />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Ngày kết thúc</label>
              <input type="date" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" required />
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" className="px-5 py-2.5 text-[13px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-600/30 transition-colors cursor-pointer">Lưu khuyến mãi</button>
          </div>
        </form>
      </div>
    </div>
  );
};

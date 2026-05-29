import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const AddCombo = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Tạo Combo mới</h1>
          <p className="text-[13px] text-gray-500 font-medium">Kết hợp nhiều món ăn để tạo thành một combo ưu đãi.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); navigate(-1); }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên combo</label>
              <input type="text" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="Ví dụ: Combo bữa trưa vui vẻ" required />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Giá combo (VNĐ)</label>
              <input type="number" className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="0" required />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Chọn món ăn kèm</label>
              <select className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors bg-white" multiple size={3}>
                <option>Cà phê đen</option>
                <option>Bánh ngọt</option>
                <option>Trà đào cam sả</option>
              </select>
              <p className="text-xs text-gray-400 mt-1">Giữ Ctrl (hoặc Cmd) để chọn nhiều món</p>
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" className="px-5 py-2.5 text-[13px] font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-lg shadow-sm shadow-rose-500/30 transition-colors cursor-pointer">Lưu combo</button>
          </div>
        </form>
      </div>
    </div>
  );
};

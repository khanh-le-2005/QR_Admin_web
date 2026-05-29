import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Import } from 'lucide-react';

export const ImportStock = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col space-y-6 pb-10 max-w-4xl mx-auto">
      <div className="flex items-center space-x-4 mb-2">
        <button 
          onClick={() => navigate(-1)} 
          className="p-2 bg-white rounded-full hover:bg-gray-50 transition-colors shadow-sm text-gray-500 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Phiếu Nhập Kho</h1>
          <p className="text-[15px] text-gray-500 font-medium">Bổ sung số lượng nguyên vật liệu vào kho lưu trữ.</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100/50">
        <form className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <label className="block text-[14px] font-bold text-gray-700">Nguyên liệu nhập <span className="text-red-500">*</span></label>
              <div className="relative">
                <select 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors appearance-none"
                  required
                >
                  <option value="">-- Tìm và chọn nguyên liệu --</option>
                  <option value="1">Cà phê hạt Robusta (Căng: kg)</option>
                  <option value="2">Sữa tươi không đường (Căng: thùng)</option>
                  <option value="3">Cốc nhựa 500ml (Căng: cái)</option>
                  <option value="4">Siro đường đen (Căng: chai)</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                  <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Số lượng nhập <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                placeholder="0"
                min="0.01"
                step="0.01"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Đơn giá nhập (VNĐ) <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                placeholder="VD: 150000"
                min="0"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Nhà cung cấp</label>
              <input 
                type="text" 
                placeholder="VD: Chợ đầu mối, Vinamilk..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Hạn sử dụng (Expiry Date)</label>
              <input 
                type="date" 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="block text-[14px] font-bold text-gray-700">Ghi chú thêm</label>
              <textarea 
                placeholder="Mô tả hoặc lưu ý về lô hàng này..."
                rows={3}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors resize-none"
              ></textarea>
            </div>
          </div>
          
          <div className="pt-4 flex justify-end border-t border-gray-100">
            <button 
              type="button"
              onClick={() => navigate(-1)} 
              className="mr-3 px-6 py-3 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Hủy bỏ
            </button>
            <button 
              type="submit"
              className="px-6 py-3 rounded-xl font-bold text-white bg-[#6956e5] hover:bg-[#5948c5] transition-colors shadow-sm shadow-[#6956e5]/30 flex items-center"
            >
              <Import className="h-4 w-4 mr-2" />
              Xác nhận nhập kho
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

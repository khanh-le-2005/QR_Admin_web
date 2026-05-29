import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const AddPlan = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [priceVal, setPriceVal] = useState('');
  const [limitVal, setLimitVal] = useState('');
  const [featuresText, setFeaturesText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || priceVal === '') {
      alert('Vui lòng nhập tên gói và phí thuê bao!');
      return;
    }

    // Đọc danh sách hiện tại
    let currentPlans = [];
    const stored = localStorage.getItem('qr-ordering-plans');
    if (stored) {
      try {
        currentPlans = JSON.parse(stored);
      } catch (err) {
        currentPlans = [];
      }
    }

    // Phân tích danh sách tính năng
    const features = featuresText
      .split('\n')
      .map(line => line.replace(/^-\s*/, '').trim())
      .filter(line => line.length > 0);

    const priceNum = Number(priceVal);
    const priceStr = priceNum === 0 ? 'Miễn phí' : `${priceNum.toLocaleString('vi-VN')}₫`;
    const periodStr = priceNum === 0 ? '' : '/tháng';
    
    let limitStr = 'Không giới hạn';
    if (limitVal !== '' && Number(limitVal) > 0) {
      limitStr = `Lên tới ${limitVal} chi nhánh`;
    } else if (limitVal !== '' && Number(limitVal) === 1) {
      limitStr = '1 Chi nhánh';
    }

    const newPlan = {
      id: `plan_${Date.now()}`,
      name: name.trim(),
      price: priceStr,
      period: periodStr,
      limit: limitStr,
      features: features.length > 0 ? features : ['Thực đơn điện tử', 'Thống kê cơ bản'],
      popular: false,
      color: 'blue'
    };

    const updated = [...currentPlans, newPlan];
    localStorage.setItem('qr-ordering-plans', JSON.stringify(updated));

    alert('Tạo gói dịch vụ mới thành công!');
    navigate(-1);
  };

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Tạo gói dịch vụ mới</h1>
          <p className="text-[13px] text-gray-500 font-medium">Thiết lập các mốc chi phí và tính năng cho khách hàng đăng ký.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên gói dịch vụ <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors" 
                placeholder="Kinh Doanh Chuyên Nghiệp" 
                required 
              />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Phí thuê bao (Theo tháng, bằng VNĐ) <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                value={priceVal}
                onChange={(e) => setPriceVal(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors" 
                placeholder="1000000" 
                min="0"
                required 
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Giới hạn số lượng điểm bán (0 hoặc để trống = không giới hạn)</label>
              <input 
                type="number" 
                value={limitVal}
                onChange={(e) => setLimitVal(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors" 
                placeholder="3" 
                min="0"
              />
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Danh sách các tính năng nổi bật (Mỗi dòng một tính năng)</label>
              <textarea 
                rows={4} 
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors" 
                placeholder="- Quản lý đa chi nhánh&#10;- Báo cáo chi tiết nâng cao"
              ></textarea>
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" className="px-5 py-2.5 text-[13px] font-bold text-white bg-purple-500 hover:bg-purple-600 rounded-lg shadow-sm shadow-purple-500/30 transition-colors cursor-pointer">Lưu gói</button>
          </div>
        </form>
      </div>
    </div>
  );
};

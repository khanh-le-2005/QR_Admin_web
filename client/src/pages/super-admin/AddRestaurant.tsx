import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const AddRestaurant = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [plan, setPlan] = useState('Gói Chuyên Nghiệp');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !owner.trim() || !phone.trim()) {
      alert('Vui lòng nhập đầy đủ các thông tin bắt buộc!');
      return;
    }

    // Đọc danh sách hiện tại
    let currentRestaurants = [];
    const stored = localStorage.getItem('qr-ordering-restaurants');
    if (stored) {
      try {
        currentRestaurants = JSON.parse(stored);
      } catch (err) {
        currentRestaurants = [];
      }
    }

    // Sinh ID duy nhất
    let newId = '';
    let isUnique = false;
    while (!isUnique) {
      const randNum = Math.floor(100 + Math.random() * 900);
      newId = `#R${randNum}`;
      isUnique = !currentRestaurants.some((item: any) => item.id === newId);
    }

    const newRes = {
      id: newId,
      name: name.trim(),
      owner: owner.trim(),
      phone: phone.trim(),
      address: address.trim(),
      plan: plan,
      status: 'Hoạt động',
      rating: 5.0
    };

    const updated = [newRes, ...currentRestaurants];
    localStorage.setItem('qr-ordering-restaurants', JSON.stringify(updated));

    alert('Đăng ký nhà hàng thành công!');
    navigate(-1);
  };

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Thêm nhà hàng mới</h1>
          <p className="text-[13px] text-gray-500 font-medium">Đăng ký một nhà hàng hoặc chi nhánh mới trên nền tảng.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên nhà hàng</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="The Coffee Box" required />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Chủ cửa hàng</label>
              <input type="text" value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="Nguyễn Văn B" required />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Số điện thoại liên lạc</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="0900000000" required />
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Địa chỉ</label>
              <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors" placeholder="123 Nguyễn Tất Thành..."></textarea>
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Gói dịch vụ</label>
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors bg-white">
                <option value="Gói Cơ Bản (Miễn phí)">Gói Cơ Bản (Miễn phí)</option>
                <option value="Gói Chuyên Nghiệp">Gói Chuyên Nghiệp</option>
                <option value="Gói Nâng Cao">Gói Nâng Cao</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" className="px-5 py-2.5 text-[13px] font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-lg shadow-sm shadow-rose-500/30 transition-colors cursor-pointer">Đăng ký nhà hàng</button>
          </div>
        </form>
      </div>
    </div>
  );
};

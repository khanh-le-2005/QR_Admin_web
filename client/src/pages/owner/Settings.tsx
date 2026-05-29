import React, { useState } from 'react';
import { Upload, Clock, Phone, MapPin, Mail, Save } from 'lucide-react';

export const Settings = () => {
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col space-y-8 pb-10">
      <div>
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Cài đặt quán</h1>
        <p className="text-[15px] text-gray-500 font-medium">Cập nhật thông tin hiển thị, logo, và giờ mở cửa trên ứng dụng.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* General Information */}
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100/50">
            <h2 className="text-[18px] font-bold text-gray-900 mb-6 flex items-center">
              <Upload className="h-5 w-5 mr-2 text-[#6956e5]" />
              Nhận diện thương hiệu
            </h2>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <div className="h-28 w-28 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative group">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400">
                     <Upload className="h-6 w-6 mb-1" />
                     <span className="text-[11px] font-bold">Tải lên</span>
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleLogoChange}
                />
              </div>
              <div className="flex-1">
                <h3 className="text-[14px] font-bold text-gray-900 mb-1">Cập nhật Logo</h3>
                <p className="text-[13px] text-gray-500 mb-4 max-w-sm">
                  Định dạng PNG, JPG hoặc SVG. Kích thước tối đa 5MB. Kích thước đề xuất 512x512px.
                </p>
                <div className="space-y-4">
                   <div>
                      <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Tên cửa hàng</label>
                      <input 
                        type="text" 
                        defaultValue="Cửa hàng của Kyanh"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium" 
                      />
                   </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100/50">
            <h2 className="text-[18px] font-bold text-gray-900 mb-6 flex items-center">
              <Phone className="h-5 w-5 mr-2 text-[#6956e5]" />
              Thông tin liên hệ
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div>
                  <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Số điện thoại hotline</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="VD: 0901234567"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium" 
                    />
                  </div>
               </div>
               <div>
                  <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Email liên hệ</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input 
                      type="email" 
                      placeholder="VD: hello@store.com"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium" 
                    />
                  </div>
               </div>
               <div className="md:col-span-2">
                  <label className="block text-[13px] font-bold text-gray-700 mb-1.5">Địa chỉ cửa hàng</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Nhập địa chỉ đầy đủ..."
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium" 
                    />
                  </div>
               </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
           {/* Operating Hours */}
           <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100/50">
             <h2 className="text-[18px] font-bold text-gray-900 mb-6 flex items-center">
               <Clock className="h-5 w-5 mr-2 text-[#6956e5]" />
               Giờ mở cửa
             </h2>
             
             <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                   <span className="text-[14px] font-bold text-gray-900">Giờ mở cửa</span>
                   <input type="time" defaultValue="08:00" className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-[14px] font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50" />
                </div>
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                   <span className="text-[14px] font-bold text-gray-900">Giờ đóng cửa</span>
                   <input type="time" defaultValue="22:30" className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-[14px] font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50" />
                </div>
                
                <div className="pt-2">
                   <label className="flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#6956e5]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#6956e5] relative"></div>
                      <span className="ml-3 text-[14px] font-bold text-gray-700">Mở cửa vào ngày lễ</span>
                   </label>
                </div>
             </div>
           </div>

           {/* Save Action */}
           <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50 flex flex-col items-center">
              <p className="text-[13px] text-gray-500 text-center mb-4 font-medium">Nhớ nhấn Lưu sau khi cập nhật thông tin</p>
              <button className="w-full bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center">
                 <Save className="h-4 w-4 mr-2" />
                 Lưu cài đặt
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};

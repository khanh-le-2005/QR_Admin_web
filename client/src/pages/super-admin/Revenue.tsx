import React, { useState, useEffect } from 'react';
import { Download, TrendingUp, DollarSign, Activity } from 'lucide-react';

const DEFAULT_REVENUES = [
  { month: 'Tháng 5/2026', revenue: '345.500.000₫', fee: '15.547.500₫', status: 'Đã quyết toán' },
  { month: 'Tháng 4/2026', revenue: '290.200.000₫', fee: '13.059.000₫', status: 'Đã quyết toán' },
  { month: 'Tháng 3/2026', revenue: '254.800.000₫', fee: '11.466.000₫', status: 'Đã quyết toán' },
  { month: 'Tháng 2/2026', revenue: '210.300.000₫', fee: '9.463.500₫', status: 'Đã quyết toán' },
];

export const Revenue = () => {
  const [revenues, setRevenues] = useState<any[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('qr-ordering-revenues');
    if (stored) {
      try {
        setRevenues(JSON.parse(stored));
      } catch (e) {
        setRevenues(DEFAULT_REVENUES);
        localStorage.setItem('qr-ordering-revenues', JSON.stringify(DEFAULT_REVENUES));
      }
    } else {
      setRevenues(DEFAULT_REVENUES);
      localStorage.setItem('qr-ordering-revenues', JSON.stringify(DEFAULT_REVENUES));
    }
  }, []);

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Dòng tiền & Lợi nhuận</h1>
          <p className="text-[15px] text-gray-500 font-medium">Giám sát tổng doanh thu qua hệ thống và phí hoa hồng giữ lại.</p>
        </div>

        <div className="flex justify-start">
           <button className="bg-white border text-gray-700 hover:bg-gray-50 border-gray-200 font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer flex items-center">
              <Download className="h-4 w-4 mr-2" />
              Xuất báo cáo (Excel)
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-emerald-50 rounded-2xl p-6 relative overflow-hidden">
          <div className="text-[14px] font-bold text-gray-600 mb-2">Tổng doanh thu hệ thống (Tháng này)</div>
          <div className="text-[32px] font-bold text-gray-900 mb-2">124.500.000₫</div>
          <div className="flex items-center text-[13px] font-bold text-emerald-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span>+18.5% so với tháng trước</span>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-10">
            <DollarSign className="h-32 w-32" />
          </div>
        </div>

        <div className="bg-blue-50 rounded-2xl p-6 relative overflow-hidden">
          <div className="text-[14px] font-bold text-gray-600 mb-2">Hoa hồng & Phí (4.5%)</div>
          <div className="text-[32px] font-bold text-gray-900 mb-2">5.602.500₫</div>
          <div className="flex items-center text-[13px] font-bold text-blue-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span>+12.1% so với tháng trước</span>
          </div>
           <div className="absolute -right-4 -bottom-4 opacity-10">
            <Activity className="h-32 w-32" />
          </div>
        </div>

        <div className="bg-purple-50 rounded-2xl p-6 relative overflow-hidden">
          <div className="text-[14px] font-bold text-gray-600 mb-2">Doanh thu gói trả phí (SaaS)</div>
          <div className="text-[32px] font-bold text-gray-900 mb-2">18.450.000₫</div>
          <div className="flex items-center text-[13px] font-bold text-purple-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span>+5.2% so với tháng trước</span>
          </div>
        </div>
      </div>
      
      <div className="w-full relative rounded-2xl overflow-hidden mt-2">
        <div className="bg-white border border-gray-100/50 shadow-sm rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">Lịch sử quyết toán</h3>
          </div>
          {/* Table Header */}
          <div className="grid grid-cols-[2fr_2fr_2fr_1.5fr] gap-4 px-6 py-4 text-[13px] font-bold text-gray-500 uppercase tracking-wider items-center bg-gray-50/50">
             <div>Kỳ đối soát</div>
             <div>Tổng GMV (Giao dịch)</div>
             <div>Doanh thu nền tảng nhận</div>
             <div>Trạng thái</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-gray-100">
            {revenues.length === 0 ? (
              <div className="p-8 text-center text-gray-400 font-medium">Chưa có lịch sử quyết toán nào.</div>
            ) : (
              revenues.map((item, index) => (
                <div 
                  key={index} 
                  className="grid grid-cols-[2fr_2fr_2fr_1.5fr] gap-4 px-6 py-5 items-center hover:bg-gray-50/50 transition-colors"
                >
                  <div className="text-[15px] font-bold text-gray-900">{item.month}</div>
                  <div className="text-[15px] font-medium text-gray-600">{item.revenue}</div>
                  <div className="text-[15px] font-bold text-emerald-600">{item.fee}</div>
                  <div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-green-50 text-green-600 border border-green-100">
                      {item.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Phone, Mail, MessageSquare, Store, AlertCircle } from 'lucide-react';
import { superAdminApi, RestaurantData, GlobalStats } from '../../api/superAdmin';

export const Overview = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [recentRestaurants, setRecentRestaurants] = useState<RestaurantData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOverviewData = async () => {
      try {
        const [statsData, restData] = await Promise.all([
          superAdminApi.getStats(),
          superAdminApi.getRestaurants()
        ]);
        setStats(statsData);
        // Take the latest 4 restaurants
        setRecentRestaurants(restData.slice(0, 4));
      } catch (err) {
        console.error('Failed to load overview statistics:', err);
      } finally {
        setLoading(false);
      }
    };
    loadOverviewData();
  }, []);

  const getPlanName = (plan: string) => {
    switch (plan) {
      case 'trial': return 'Dùng Thử';
      case 'basic': return 'Cơ Bản';
      case 'premium': return 'Chuyên Nghiệp';
      default: return 'Dùng Thử';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return { text: 'Hoạt động', color: 'emerald' };
      case 'pending': return { text: 'Chờ duyệt', color: 'amber' };
      case 'inactive': return { text: 'Tạm ngưng', color: 'rose' };
      default: return { text: 'Chờ duyệt', color: 'amber' };
    }
  };

  const pendingCount = stats?.restaurants?.pending || 0;

  return (
    <div className="flex flex-col xl:flex-row gap-8 pb-10 font-sans">
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col space-y-8">
        
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none">Dashboard</h1>

        {/* Hello Banner */}
        <div className="bg-[#6956e5] rounded-3xl p-8 lg:p-10 shadow-lg text-white relative overflow-hidden flex flex-col md:flex-row items-center min-h-[220px]">
          <div className="z-10 flex-1 w-full text-left">
            <h2 className="text-[26px] font-bold mb-4">Xin chào {user?.name || 'Admin'}!</h2>
            <p className="text-[15px] text-white/90 mb-6 max-w-md leading-relaxed">
              {pendingCount > 0 
                ? `Hệ thống hiện tại đang có ${pendingCount} tài khoản đối tác nhà hàng mới đang chờ phê duyệt.`
                : 'Tất cả các tài khoản đối tác nhà hàng đã được xử lý và phê duyệt hoạt động.'
              }
              Hãy kiểm tra thông tin để họ có thể bắt đầu sử dụng QR Order.
            </p>
            <button 
              onClick={() => navigate('/super-admin/restaurants')}
              className="bg-[#ffb020] hover:bg-[#e09b1c] text-white font-bold px-8 py-3 rounded-full text-[14px] shadow-sm transition-colors transition-transform cursor-pointer"
            >
              Xử lý ngay
            </button>
          </div>
          <div className="hidden md:block w-[300px] h-[200px] absolute right-0 top-0 opacity-90">
             <svg viewBox="0 0 400 300" className="w-full h-full object-cover float-right transform translate-x-12">
               <circle cx="200" cy="150" r="100" fill="currentColor" className="text-[#5948c5]"/>
               <rect x="150" y="100" width="100" height="80" rx="4" fill="#a497f5"/>
               <circle cx="280" cy="180" r="30" fill="#fdb62b"/>
             </svg>
          </div>
        </div>

        {/* Recent Stores Table */}
        <div className="bg-transparent rounded-2xl w-full">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-[18px] font-bold text-gray-800">Đối tác đăng ký gần đây</h2>
            <button 
              onClick={() => navigate('/super-admin/restaurants')}
              className="bg-[#6956e5] text-white text-[13px] font-bold px-5 py-2 rounded-full hover:bg-[#5948c5] transition-colors cursor-pointer shadow-sm shadow-[#6956e5]/30"
            >
              Xem tất cả
            </button>
          </div>

          <div className="w-full flex flex-col space-y-4">
            <div className="grid grid-cols-[2fr_1.5fr_1.5fr] gap-4 px-6 text-[14px] font-bold text-gray-800 pb-2">
              <div>Tên đối tác</div>
              <div>Gói dịch vụ</div>
              <div>Trạng thái hoạt động</div>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm flex items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#6956e5]"></div>
              </div>
            ) : recentRestaurants.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm text-gray-400 font-medium">
                Chưa có nhà hàng đối tác nào trong hệ thống.
              </div>
            ) : (
              recentRestaurants.map((store, i) => {
                const statusInfo = getStatusLabel(store.status);
                return (
                  <div 
                    key={store.id || store._id} 
                    className="grid grid-cols-[2fr_1.5fr_1.5fr] gap-4 px-6 py-4 items-center bg-white rounded-2xl shadow-sm border border-transparent hover:border-gray-100 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 text-[#6956e5] flex items-center justify-center font-bold text-sm shrink-0">
                        {store.name?.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-[14px] text-gray-700">{store.name}</span>
                        <span className="text-[11px] text-gray-400 truncate max-w-xs">{store.address}</span>
                      </div>
                    </div>
                    <div>
                       <span className="inline-block px-3 py-1 bg-blue-50 text-blue-600 font-bold text-[11px] rounded-md">
                         {getPlanName(store.subscriptionPlan)}
                       </span>
                    </div>
                    <div className="flex items-center space-x-2">
                       <div className={`w-2 h-2 rounded-full ${
                         statusInfo.color === 'emerald' ? 'bg-emerald-500' :
                         statusInfo.color === 'amber' ? 'bg-amber-500' : 'bg-rose-500'
                       }`} />
                       <span className="font-bold text-[13px] text-gray-700">{statusInfo.text}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Right Sidebar Region */}
      <div className="w-full xl:w-[340px] flex-shrink-0 flex flex-col space-y-8 xl:mt-14">
         
         {/* Calendar Widget */}
         <div className="bg-white rounded-3xl p-6 shadow-sm flex flex-col">
           <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-[18px] text-gray-800">Tháng 5, 2026</h3>
           </div>
           
           <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-[#eef1fa] rounded-xl p-3 text-center cursor-pointer">
                 <div className="text-[12px] font-bold text-gray-400 mb-1">Từ ngày</div>
                 <div className="text-[13px] font-bold text-[#6956e5]">01. 05. 26</div>
              </div>
              <div className="bg-[#eef1fa] rounded-xl p-3 text-center cursor-pointer">
                 <div className="text-[12px] font-bold text-gray-400 mb-1">Tới ngày</div>
                 <div className="text-[13px] font-bold text-[#6956e5]">30. 05. 26</div>
              </div>
           </div>

           <div className="grid grid-cols-7 text-center text-[12px] font-bold text-gray-800 mb-4">
              <div>CN</div><div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div>
           </div>
           
           <div className="grid grid-cols-7 text-center text-[12px] font-bold text-gray-500 gap-y-4">
              {[...Array(30)].map((_, i) => {
                 const day = i + 1;
                 const isToday = day === 18;
                 const hasEvent = day === 21;
                 
                 return (
                   <div key={day} className="flex justify-center">
                     <span className={`w-7 h-7 flex items-center justify-center rounded-full cursor-pointer
                       ${isToday ? 'bg-[#6956e5] text-white shadow-md' : 'hover:bg-gray-100'}
                       ${hasEvent ? 'bg-[#ffb020] text-white' : ''}
                     `}>
                       {day}
                     </span>
                   </div>
                 )
              })}
           </div>
         </div>

         {/* Profile Card */}
         <div className="bg-white rounded-3xl p-8 shadow-sm flex flex-col items-center">
           <img src={user?.avatar} alt="" className="w-24 h-24 rounded-2xl object-cover mb-4 shadow-md bg-gray-50" />
           <h3 className="font-bold text-[18px] text-gray-900 mb-1">{user?.name || 'Admin'}</h3>
           <p className="text-[14px] text-gray-400 font-medium mb-6">Giám đốc Vận Hành</p>

           <div className="flex space-x-4 mb-8">
              <button className="w-10 h-10 rounded-full bg-[#f4f6fa] flex items-center justify-center text-[#6956e5] hover:bg-[#e6e9f5] transition-colors cursor-pointer">
                 <Phone className="w-4 h-4 fill-current" />
              </button>
              <button className="w-10 h-10 rounded-full bg-[#6956e5] flex items-center justify-center text-white shadow-md hover:bg-[#5948c5] transition-colors cursor-pointer">
                 <Mail className="w-4 h-4" />
              </button>
              <button className="w-10 h-10 rounded-full bg-[#f4f6fa] flex items-center justify-center text-[#6956e5] hover:bg-[#e6e9f5] transition-colors cursor-pointer">
                 <MessageSquare className="w-4 h-4 fill-current" />
              </button>
           </div>
           
           <div className="w-full flex flex-col space-y-4 border-t border-gray-100 pt-6">
              <div className="flex justify-between items-center text-[13px]">
                 <span className="font-bold text-gray-800">Công ty</span>
                 <span className="text-gray-400 font-medium">QROrder JSC.</span>
              </div>
              <div className="flex justify-between items-center text-[13px]">
                 <span className="font-bold text-gray-800">Tổng đối tác</span>
                 <span className="text-gray-400 font-medium">{stats?.restaurants?.total || 0} Cửa hàng</span>
              </div>
              <div className="flex justify-between items-center text-[13px]">
                 <span className="font-bold text-gray-800">Doanh thu SaaS</span>
                 <span className="text-emerald-600 font-extrabold">{stats?.saasRevenue ? stats.saasRevenue.toLocaleString('vi-VN') + '₫' : '0₫'}</span>
              </div>
           </div>
         </div>

      </div>
      
    </div>
  );
};

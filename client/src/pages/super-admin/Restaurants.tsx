import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Store, Check, Lock, Unlock, AlertCircle } from 'lucide-react';
import { superAdminApi, RestaurantData } from '../../api/superAdmin';

export const Restaurants = () => {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<RestaurantData[]>([]);
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRestaurants = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await superAdminApi.getRestaurants();
      setRestaurants(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể tải danh sách nhà hàng đối tác từ backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRestaurants();
  }, []);

  const handleApprove = async (id: string, name: string) => {
    try {
      await superAdminApi.approveRestaurant(id);
      alert(`Đã phê duyệt đối tác "${name}" hoạt động trên hệ thống!`);
      loadRestaurants();
    } catch (err: any) {
      alert(err.message || 'Phê duyệt thất bại');
    }
  };

  const handleSuspend = async (id: string, name: string) => {
    const reason = prompt(`Nhập lý do tạm ngưng hoạt động nhà hàng "${name}":`);
    if (reason === null) return; // User cancelled prompt
    
    try {
      await superAdminApi.suspendRestaurant(id, reason || 'Vi phạm điều khoản dịch vụ');
      alert(`Đã tạm ngưng hoạt động đối tác "${name}"!`);
      loadRestaurants();
    } catch (err: any) {
      alert(err.message || 'Khóa hoạt động thất bại');
    }
  };

  const handleUnsuspend = async (id: string, name: string) => {
    try {
      await superAdminApi.approveRestaurant(id);
      alert(`Đã mở khóa đối tác "${name}" hoạt động trở lại!`);
      loadRestaurants();
    } catch (err: any) {
      alert(err.message || 'Mở khóa thất bại');
    }
  };

  const getFilteredRestaurants = () => {
    return restaurants.filter(item => {
      let matchesTab = false;
      if (activeTab === 'Tất cả') {
        matchesTab = true;
      } else if (activeTab === 'Hoạt động') {
        matchesTab = item.status === 'active';
      } else if (activeTab === 'Chờ duyệt') {
        matchesTab = item.status === 'pending';
      } else if (activeTab === 'Tạm ngưng') {
        matchesTab = item.status === 'inactive';
      }

      const nameMatch = item.name?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
      const emailMatch = item.email?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
      const phoneMatch = item.phone?.includes(searchQuery) || false;

      return matchesTab && (nameMatch || emailMatch || phoneMatch);
    });
  };

  const getPlanName = (plan: string) => {
    switch (plan) {
      case 'trial': return 'Gói Dùng Thử';
      case 'basic': return 'Gói Cơ Bản';
      case 'premium': return 'Gói Chuyên Nghiệp';
      default: return 'Gói Dùng Thử';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Hoạt động';
      case 'pending': return 'Chờ duyệt';
      case 'inactive': return 'Tạm ngưng';
      default: return 'Chờ duyệt';
    }
  };

  const filteredRestaurants = getFilteredRestaurants();

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Nhà hàng đối tác</h1>
        <p className="text-[15px] text-gray-500 font-medium">Quản lý và giám sát {restaurants.length} nhà hàng trên hệ thống.</p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-2">
        <div className="flex space-x-8 border-b-0 border-gray-200">
          {['Tất cả', 'Hoạt động', 'Chờ duyệt', 'Tạm ngưng'].map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-2 text-[15px] font-medium transition-colors cursor-pointer ${
                  isActive 
                    ? 'text-gray-900 border-b-2 border-[#6956e5]' 
                    : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            )
          })}
        </div>

        <div className="flex items-center space-x-3 self-start">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white border-none rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6956e5] shadow-sm w-64 text-gray-700 placeholder-gray-400"
            />
          </div>
          <button className="bg-white p-2.5 rounded-xl shadow-sm hover:bg-gray-50 transition-colors text-gray-500 cursor-pointer">
            <Filter className="h-5 w-5" />
          </button>
          <button onClick={() => navigate('new')} className="bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm shadow-[#6956e5]/30 transition-colors cursor-pointer flex items-center">
            <Store className="h-4 w-4 mr-2" />
            Thêm nhà hàng
          </button>
        </div>
      </div>
      
      <div className="w-full relative rounded-2xl overflow-hidden mt-2">
        {/* Table Header */}
        <div className="grid grid-cols-[1.5fr_1.5fr_1.2fr_1.2fr_120px] gap-4 px-6 py-4 text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2 items-center bg-gray-50/50">
           <div>Nhà hàng & Email</div>
           <div>Liên hệ / Địa chỉ</div>
           <div>Gói dịch vụ</div>
           <div>Trạng thái</div>
           <div className="text-right">Thao tác</div>
         </div>

        {/* Table Body */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center items-center py-12 bg-white rounded-3xl border border-gray-100 shadow-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6956e5]"></div>
            </div>
          ) : filteredRestaurants.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center flex flex-col items-center justify-center min-h-[200px]">
              <Store className="h-10 w-10 text-gray-400 mb-3" />
              <p className="text-gray-500 font-semibold text-base">Chưa có nhà hàng đối tác nào phù hợp</p>
              <p className="text-gray-400 text-sm mt-1">Hãy đăng ký một đối tác mới hoặc kiểm tra lại bộ lọc tìm kiếm.</p>
            </div>
          ) : (
            filteredRestaurants.map((restaurant) => {
              const statusText = getStatusText(restaurant.status);
              return (
                <div 
                  key={restaurant.id || restaurant._id} 
                  className="grid grid-cols-[1.5fr_1.5fr_1.2fr_1.2fr_120px] gap-4 px-6 py-4 items-center rounded-2xl transition-all bg-white text-gray-600 hover:shadow-md border border-gray-100/50"
                >
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#6956e5] flex items-center justify-center font-extrabold shrink-0">
                      {restaurant.name?.charAt(0)}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[15px] font-bold text-gray-900">{restaurant.name}</span>
                      <span className="text-[12px] font-medium text-gray-500 mt-0.5">{restaurant.email || 'Không có email'}</span>
                    </div>
                  </div>

                  <div className="text-[13px] font-medium text-gray-600">
                    <div className="font-bold text-gray-800">{restaurant.phone || 'Không có SĐT'}</div>
                    <div className="text-[11px] text-gray-400 truncate max-w-xs mt-0.5">{restaurant.address}</div>
                  </div>
                  
                  <div>
                     <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${
                       restaurant.subscriptionPlan === 'premium' ? 'bg-purple-50 text-purple-600' :
                       restaurant.subscriptionPlan === 'basic' ? 'bg-blue-50 text-blue-600' :
                       'bg-gray-50 text-gray-500'
                     }`}>
                       {getPlanName(restaurant.subscriptionPlan)}
                     </span>
                  </div>

                  <div className="flex items-center">
                    <div className="flex items-center space-x-2">
                      <span className={`h-2 w-2 rounded-full ${
                        restaurant.status === 'pending' ? 'bg-amber-400' :
                        restaurant.status === 'active' ? 'bg-emerald-500' :
                        'bg-gray-400'
                      }`} />
                      <span className={`text-[13px] font-bold ${
                        restaurant.status === 'pending' ? 'text-amber-500' :
                        restaurant.status === 'active' ? 'text-emerald-500' :
                        'text-gray-500'
                      }`}>
                        {statusText}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-end items-center space-x-2">
                     {restaurant.status === 'pending' && (
                       <button 
                          onClick={() => handleApprove(restaurant.id || restaurant._id!, restaurant.name)}
                          className="p-2 rounded-lg transition-colors bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer"
                          title="Phê duyệt đối tác"
                       >
                          <Check className="h-4 w-4" />
                       </button>
                     )}
                     
                     {restaurant.status === 'active' && (
                       <button 
                          onClick={() => handleSuspend(restaurant.id || restaurant._id!, restaurant.name)}
                          className="p-2 rounded-lg transition-colors bg-amber-50 text-amber-600 hover:bg-amber-100 hover:text-amber-800 cursor-pointer"
                          title="Khóa hoạt động"
                       >
                          <Lock className="h-4 w-4" />
                       </button>
                     )}

                     {restaurant.status === 'inactive' && (
                       <button 
                          onClick={() => handleUnsuspend(restaurant.id || restaurant._id!, restaurant.name)}
                          className="p-2 rounded-lg transition-colors bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-800 cursor-pointer"
                          title="Mở khóa đối tác"
                       >
                          <Unlock className="h-4 w-4" />
                       </button>
                     )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between py-6 mt-4">
          <div className="text-[13px] font-medium text-gray-500">
            Hiển thị 1-{filteredRestaurants.length} trong {filteredRestaurants.length} đối tác
          </div>
        </div>
      </div>
    </div>
  );
};

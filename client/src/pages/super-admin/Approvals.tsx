import React, { useState, useEffect } from 'react';
import { Check, X, Store, Clock, User, Phone, MapPin, AlertCircle, Calendar } from 'lucide-react';
import { superAdminApi, RestaurantData } from '../../api/superAdmin';

export const Approvals = () => {
  const [pendingRestaurants, setPendingRestaurants] = useState<RestaurantData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadPendingRestaurants = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch only pending restaurants
      const data = await superAdminApi.getRestaurants({ status: 'pending' });
      setPendingRestaurants(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể tải danh sách nhà hàng đang chờ duyệt.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingRestaurants();
  }, []);

  const handleApprove = async (id: string, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn phê duyệt cho nhà hàng "${name}" hoạt động trên hệ thống?`)) {
      return;
    }
    
    setError('');
    setSuccessMsg('');
    try {
      await superAdminApi.approveRestaurant(id);
      setSuccessMsg(`Đã phê duyệt thành công nhà hàng "${name}"!`);
      // Auto dismiss success message
      setTimeout(() => setSuccessMsg(''), 5000);
      loadPendingRestaurants();
    } catch (err: any) {
      setError(err.message || 'Phê duyệt thất bại. Vui lòng thử lại.');
    }
  };

  const handleReject = async (id: string, name: string) => {
    const reason = prompt(`Nhập lý do từ chối/tạm ngưng hoạt động cho nhà hàng "${name}":`);
    if (reason === null) return; // User cancelled
    
    setError('');
    setSuccessMsg('');
    try {
      // Rejecting is done by putting them in inactive state with a reason
      await superAdminApi.suspendRestaurant(id, reason || 'Thông tin đăng ký không hợp lệ');
      setSuccessMsg(`Đã từ chối và tạm khóa hồ sơ của "${name}".`);
      setTimeout(() => setSuccessMsg(''), 5000);
      loadPendingRestaurants();
    } catch (err: any) {
      setError(err.message || 'Thao tác từ chối thất bại.');
    }
  };

  const getPlanBadgeStyles = (plan: string) => {
    switch (plan) {
      case 'premium':
        return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'basic':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      default:
        return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  const getPlanName = (plan: string) => {
    switch (plan) {
      case 'premium': return 'Gói Chuyên Nghiệp';
      case 'basic': return 'Gói Cơ Bản';
      default: return 'Gói Dùng Thử';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Chưa rõ';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="flex flex-col space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">
          Phê duyệt đối tác
        </h1>
        <p className="text-[15px] text-gray-500 font-medium">
          Xem xét thông tin đăng ký và phê duyệt quyền hoạt động của các nhà hàng mới.
        </p>
      </div>

      {/* Alert Banners */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center space-x-3 text-rose-800">
          <AlertCircle className="h-5 w-5 text-rose-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center space-x-3 text-emerald-800">
          <Check className="h-5 w-5 text-emerald-600 flex-shrink-0 bg-emerald-100 rounded-full p-0.5" />
          <p className="text-sm font-medium">{successMsg}</p>
        </div>
      )}

      {/* Cards list */}
      <div className="w-full">
        {loading ? (
          <div className="flex justify-center items-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex flex-col items-center space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#6956e5]"></div>
              <span className="text-sm text-gray-400 font-medium">Đang tải danh sách chờ duyệt...</span>
            </div>
          </div>
        ) : pendingRestaurants.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-16 text-center flex flex-col items-center justify-center min-h-[300px]">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6">
              <Check className="h-10 w-10 stroke-[2.5]" />
            </div>
            <p className="text-gray-900 font-bold text-xl">Tuyệt vời! Không còn hồ sơ chờ duyệt</p>
            <p className="text-gray-400 text-sm mt-2 max-w-sm">
              Tất cả các nhà hàng đăng ký đã được xử lý thành công. Hệ thống đang hoạt động ổn định.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {pendingRestaurants.map((restaurant) => (
              <div
                key={restaurant.id || restaurant._id}
                className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col justify-between"
              >
                {/* Upper portion */}
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-[#6956e5] flex items-center justify-center font-extrabold text-lg shrink-0">
                        {restaurant.name?.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 leading-tight">
                          {restaurant.name}
                        </h3>
                        <span className={`inline-flex mt-1.5 items-center px-2 py-0.5 rounded-md text-[11px] font-bold border border-solid capitalize w-fit leading-none ${getPlanBadgeStyles(restaurant.subscriptionPlan || 'trial')}`}>
                          {getPlanName(restaurant.subscriptionPlan || 'trial')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center text-[12px] text-amber-600 bg-amber-50 font-bold px-3 py-1.5 rounded-full space-x-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Chờ phê duyệt</span>
                    </div>
                  </div>

                  {/* Details block */}
                  <div className="space-y-3.5 my-5 border-t border-b border-gray-50 py-5">
                    <div className="flex items-center text-sm text-gray-600 space-x-3">
                      <User className="h-4.5 w-4.5 text-gray-400 shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[11px] text-gray-400 font-bold uppercase leading-none mb-0.5">Email quản trị</span>
                        <span className="font-semibold text-gray-800 leading-tight">{restaurant.email || 'Không có email'}</span>
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 space-x-3">
                      <Phone className="h-4.5 w-4.5 text-gray-400 shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[11px] text-gray-400 font-bold uppercase leading-none mb-0.5">Số điện thoại</span>
                        <span className="font-semibold text-gray-800 leading-tight">{restaurant.phone || 'Chưa cung cấp'}</span>
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 space-x-3">
                      <MapPin className="h-4.5 w-4.5 text-gray-400 shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[11px] text-gray-400 font-bold uppercase leading-none mb-0.5">Địa chỉ</span>
                        <span className="font-semibold text-gray-800 leading-tight break-all truncate-2-lines">{restaurant.address || 'Chưa cung cấp'}</span>
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-600 space-x-3">
                      <Calendar className="h-4.5 w-4.5 text-gray-400 shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[11px] text-gray-400 font-bold uppercase leading-none mb-0.5">Thời gian đăng ký</span>
                        <span className="font-semibold text-gray-800 leading-tight">
                          {formatDate((restaurant as any).createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-3 mt-2">
                  <button
                    onClick={() => handleApprove(restaurant.id || restaurant._id!, restaurant.name)}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm py-3 px-4 rounded-xl transition-colors cursor-pointer flex items-center justify-center space-x-2 shadow-sm shadow-emerald-500/20"
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" />
                    <span>Duyệt hoạt động</span>
                  </button>

                  <button
                    onClick={() => handleReject(restaurant.id || restaurant._id!, restaurant.name)}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-sm py-3 px-5 rounded-xl transition-colors cursor-pointer flex items-center justify-center space-x-2"
                    title="Từ chối yêu cầu"
                  >
                    <X className="h-4 w-4 stroke-[2.5]" />
                    <span>Từ chối</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

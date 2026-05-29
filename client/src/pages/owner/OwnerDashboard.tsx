import React, { useEffect, useState } from 'react';
import { statsApi, DashboardStats } from '../../api/stats';

export const OwnerDashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const data = await statsApi.getStats();
        setStats(data);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching dashboard stats:', err);
        setError('Không thể tải dữ liệu tổng quan. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(value);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Tổng quan của cửa hàng</h1>
          <p className="text-gray-500">Đang tải dữ liệu tổng quan...</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="h-4 w-2/3 rounded bg-gray-200 animate-pulse"></div>
              <div className="mt-4 h-8 w-1/2 rounded bg-gray-300 animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Tổng quan của cửa hàng</h1>
          <p className="text-gray-500">Theo dõi doanh thu và lượt đơn hàng hằng ngày của bạn.</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 shadow-sm">
          <p className="font-semibold">Đã xảy ra lỗi</p>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Tổng quan của cửa hàng</h1>
        <p className="text-gray-500">Theo dõi doanh thu và lượt đơn hàng hằng ngày của bạn.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Doanh thu hôm nay */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
          <div>
            <div className="text-sm font-medium text-gray-500">Doanh thu hôm nay</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">
              {stats ? formatCurrency(stats.revenue) : '0₫'}
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-green-600 font-medium">
            <span className="flex h-2 w-2 rounded-full bg-green-500 mr-2"></span>
            Dữ liệu thực tế từ hệ thống
          </div>
        </div>

        {/* Đơn hàng hôm nay */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
          <div>
            <div className="text-sm font-medium text-gray-500">Đơn hàng hôm nay</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">
              {stats ? stats.orderCount : 0}
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-blue-600 font-medium">
            <span className="flex h-2 w-2 rounded-full bg-blue-500 mr-2"></span>
            Đang hoạt động/hoàn thành
          </div>
        </div>

        {/* Bàn đang hoạt động */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
          <div>
            <div className="text-sm font-medium text-gray-500">Bàn đang hoạt động</div>
            <div className="mt-2 text-3xl font-bold text-indigo-600">
              {stats ? stats.activeTables : 0}
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-indigo-600 font-medium">
            <span className="flex h-2 w-2 rounded-full bg-indigo-500 mr-2"></span>
            Khách đang ăn tại bàn
          </div>
        </div>

        {/* Đơn hàng chờ xử lý */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-md">
          <div>
            <div className="text-sm font-medium text-gray-500">Đơn chờ duyệt & nấu</div>
            <div className="mt-2 text-3xl font-bold text-amber-600">
              {stats ? stats.pendingOrders : 0}
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-amber-600 font-medium">
            <span className="flex h-2 w-2 rounded-full bg-amber-500 mr-2"></span>
            Yêu cầu chế biến mới
          </div>
        </div>
      </div>
    </div>
  );
};


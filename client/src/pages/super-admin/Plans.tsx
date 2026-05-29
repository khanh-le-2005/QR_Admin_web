import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Check, 
  Plus, 
  Star, 
  Trash2, 
  CreditCard, 
  History, 
  Calendar, 
  Award,
  Store,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { superAdminApi, RestaurantData, SubscriptionPaymentData } from '../../api/superAdmin';

const DEFAULT_PLANS = [
  { 
    id: '1', 
    name: 'Cơ Bản', 
    price: 'Miễn phí', 
    period: '',
    limit: '1 Chi nhánh', 
    features: ['Thực đơn điện tử', 'Mã QR Order cơ bản', 'Thống kê ngày'],
    popular: false,
    color: 'gray'
  },
  { 
    id: '2', 
    name: 'Chuyên Nghiệp', 
    price: '499.000₫',
    period: '/tháng',
    limit: 'Lên tới 3 chi nhánh', 
    features: ['Đầy đủ tính năng Cơ bản', 'Thanh toán online (VNPay, Momo)', 'Quản lý nhân viên', 'Báo cáo doanh thu chi tiết'],
    popular: true,
    color: 'purple'
  },
  { 
    id: '3', 
    name: 'Nâng Cao (Chuỗi)', 
    price: '999.000₫',
    period: '/tháng',
    limit: 'Không giới hạn', 
    features: ['Đầy đủ tính năng Chuyên Nghiệp', 'Quản lý kho hàng', 'Tích hợp API ERP', 'Hỗ trợ kỹ thuật 24/7 ưu tiên'],
    popular: false,
    color: 'blue'
  },
];

export const Plans = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<any[]>(DEFAULT_PLANS);
  const [restaurants, setRestaurants] = useState<RestaurantData[]>([]);
  const [payments, setPayments] = useState<SubscriptionPaymentData[]>([]);
  const [activeTab, setActiveTab] = useState<'config' | 'subscriptions'>('config');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [monthsToExtend, setMonthsToExtend] = useState<number>(1);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [restData, payData] = await Promise.all([
        superAdminApi.getRestaurants(),
        superAdminApi.getPayments()
      ]);
      setRestaurants(restData);
      setPayments(payData);
    } catch (err: any) {
      console.error(err);
      setError('Không thể tải thông tin nhà hàng hoặc lịch sử đóng phí từ hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExtendSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurantId || !selectedPlanId || monthsToExtend <= 0) {
      alert('Vui lòng chọn đầy đủ nhà hàng, gói dịch vụ và số tháng gia hạn!');
      return;
    }

    const rest = restaurants.find(r => (r.id || r._id) === selectedRestaurantId);
    const pl = plans.find(p => p.id === selectedPlanId);

    if (!rest || !pl) return;

    // Determine plan type and price
    const planKey = selectedPlanId === '2' ? 'basic' : 'premium';
    const numericPrice = selectedPlanId === '2' ? 499000 : 999000;
    const totalAmount = numericPrice * monthsToExtend;

    try {
      setLoading(true);
      await superAdminApi.renewSubscription(selectedRestaurantId, {
        plan: planKey,
        durationMonths: monthsToExtend,
        amount: totalAmount,
        paymentMethod: 'transfer',
        notes: `Gia hạn gói ${pl.name} thủ công từ Super Admin`
      });

      alert(`Gia hạn thành công ${monthsToExtend} tháng gói "${pl.name}" cho nhà hàng "${rest.name}"!`);
      
      // Reset form & reload
      setSelectedRestaurantId('');
      setSelectedPlanId('');
      setMonthsToExtend(1);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Gia hạn gói dịch vụ thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-6 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Gói dịch vụ & Đăng ký</h1>
          <p className="text-[15px] text-gray-500 font-medium">Thiết lập các mốc chi phí, gia hạn thủ công và theo dõi nhật ký thanh toán.</p>
        </div>

        {activeTab === 'config' && (
          <div className="flex justify-start">
             <button onClick={() => navigate('new')} className="bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm shadow-[#6956e5]/30 transition-colors cursor-pointer flex items-center">
                <Plus className="h-4 w-4 mr-2" />
                Tạo gói mới
             </button>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Tabs Menu */}
      <div className="flex space-x-8 border-b border-gray-200/50 py-2">
        <button
          onClick={() => setActiveTab('config')}
          className={`pb-2 text-[15px] font-bold transition-colors cursor-pointer flex items-center space-x-2 ${
            activeTab === 'config' 
              ? 'text-gray-900 border-b-2 border-[#6956e5]' 
              : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <Award className="h-4 w-4" />
          <span>Cấu hình gói dịch vụ</span>
        </button>
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`pb-2 text-[15px] font-bold transition-colors cursor-pointer flex items-center space-x-2 ${
            activeTab === 'subscriptions' 
              ? 'text-gray-900 border-b-2 border-[#6956e5]' 
              : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          <span>Gia hạn & Thanh toán</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'config' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 mt-2">
          {plans.map((plan) => (
            <div 
              key={plan.id}
              className={`relative rounded-2xl p-8 flex flex-col transition-all duration-300 hover:-translate-y-1 bg-white border-2 hover:shadow-xl ${
                plan.popular ? 'border-purple-500 shadow-lg shadow-purple-500/10' : 'border-gray-100/80 shadow-sm'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-purple-500 text-white text-[11px] font-bold uppercase tracking-wider py-1 px-3 rounded-full flex items-center">
                  <Star className="h-3 w-3 mr-1 fill-white" />
                  Phổ biến nhất
                </div>
              )}
              
              <div className="mb-6">
                <h3 className={`text-xl font-bold mb-2 ${plan.popular ? 'text-purple-600' : 'text-gray-900'}`}>
                  {plan.name}
                </h3>
                <div className="flex items-baseline text-gray-900">
                  <span className="text-3xl font-extrabold tracking-tight">{plan.price}</span>
                  <span className="text-sm font-medium text-gray-500 ml-1">{plan.period}</span>
                </div>
                <p className="mt-3 text-[13px] font-semibold text-gray-500 px-3 py-1 bg-gray-50 rounded-lg inline-block">
                  {plan.limit}
                </p>
              </div>

              <ul className="flex-1 space-y-4 mb-8">
                {plan.features?.map((feature: string, idx: number) => (
                  <li key={idx} className="flex items-start">
                    <div className={`mt-0.5 mr-3 shrink-0 rounded-full p-0.5 ${plan.popular ? 'bg-purple-100 text-purple-600' : 'bg-green-100 text-green-600'}`}>
                      <Check className="h-3 w-3 stroke-[3px]" />
                    </div>
                    <span className="text-[14px] text-gray-600 font-medium">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="flex space-x-2">
                <button className={`flex-1 py-3 px-4 rounded-xl text-[14px] font-bold transition-colors cursor-pointer bg-gray-100 text-gray-700 hover:bg-gray-200`}>
                  Chỉnh sửa gói (Mặc định)
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-2 items-start">
          {/* Manual Subscription Extension Form */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50 lg:col-span-1">
            <div className="flex items-center space-x-2.5 mb-6">
              <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center text-[#6956e5]">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Gia hạn thủ công</h3>
                <p className="text-[12px] text-gray-400 font-medium">Kích hoạt & thêm thời gian sử dụng</p>
              </div>
            </div>

            <form onSubmit={handleExtendSubscription} className="space-y-5">
              <div>
                <label className="block text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2">Nhà hàng đối tác</label>
                <select
                  value={selectedRestaurantId}
                  onChange={(e) => setSelectedRestaurantId(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
                  required
                >
                  <option value="">-- Chọn nhà hàng --</option>
                  {restaurants.map((rest) => (
                    <option key={rest.id || rest._id} value={rest.id || rest._id}>
                      {rest.name} ({rest.email || 'Không có email'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2">Gói dịch vụ áp dụng</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
                  required
                >
                  <option value="">-- Chọn gói --</option>
                  {plans.filter(p => p.price !== 'Miễn phí').map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - {p.price}{p.period}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2">Thời gian gia hạn (tháng)</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={monthsToExtend}
                  onChange={(e) => setMonthsToExtend(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
                  required
                />
              </div>

              <div className="bg-[#eef1fa]/50 p-4 rounded-2xl flex flex-col space-y-2">
                <div className="flex justify-between items-center text-sm font-medium text-gray-500">
                  <span>Đơn giá gói:</span>
                  <span className="font-bold text-gray-800">
                    {plans.find(p => p.id === selectedPlanId)?.price || '0₫'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm font-medium text-gray-500">
                  <span>Thời gian:</span>
                  <span className="font-bold text-gray-800">{monthsToExtend} tháng</span>
                </div>
                <div className="border-t border-gray-200/50 my-1 pt-2 flex justify-between items-center text-sm">
                  <span className="font-bold text-gray-800">Tổng phí:</span>
                  <span className="font-extrabold text-[16px] text-emerald-600">
                    {(() => {
                      const pl = plans.find(p => p.id === selectedPlanId);
                      if (!pl || pl.price === 'Miễn phí') return 'Miễn phí';
                      const pNum = parseInt(pl.price.replace(/\D/g, '')) || 0;
                      return (pNum * monthsToExtend).toLocaleString('vi-VN') + '₫';
                    })()}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[14px] py-3.5 rounded-xl shadow-sm transition-colors cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>Xác nhận gia hạn</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Payment Log History Table */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50 lg:col-span-2 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Nhật ký thanh toán phí</h3>
                  <p className="text-[12px] text-gray-400 font-medium">Theo dõi phí thu từ các quán đối tác</p>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-400 bg-gray-50 py-1 px-3 rounded-full">
                {payments.length} Giao dịch
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-3">
                    <th className="pb-3 pr-2">Mã GD</th>
                    <th className="pb-3">Nhà hàng</th>
                    <th className="pb-3">Gói</th>
                    <th className="pb-3 text-center">Hạn</th>
                    <th className="pb-3 text-right">Tổng tiền</th>
                    <th className="pb-3 text-right pr-2">Ngày đóng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[14px] font-medium text-gray-600">
                  {loading && payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        Đang tải...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        Chưa có lịch sử thanh toán nào.
                      </td>
                    </tr>
                  ) : (
                    payments.map((pay) => {
                      const restName = typeof pay.restaurantId === 'object' && pay.restaurantId ? pay.restaurantId.name : 'Không xác định';
                      const planName = pay.plan === 'premium' ? 'Gói Nâng Cao' : 'Gói Chuyên Nghiệp';
                      const formattedAmount = pay.amount ? pay.amount.toLocaleString('vi-VN') + '₫' : '0₫';
                      const paymentDate = pay.createdAt ? new Date(pay.createdAt).toLocaleDateString('vi-VN') : 'N/A';
                      
                      return (
                        <tr key={pay.id || pay._id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 font-bold text-gray-800 pr-2">{(pay.id || pay._id || '').substring(0, 8)}</td>
                          <td className="py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-gray-900">{restName}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${
                              pay.plan === 'premium' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                            }`}>
                              {planName}
                            </span>
                          </td>
                          <td className="py-4 text-center font-bold text-gray-700">+{pay.durationMonths}T</td>
                          <td className="py-4 text-right font-extrabold text-emerald-600">{formattedAmount}</td>
                          <td className="py-4 text-right text-gray-400 pr-2">{paymentDate}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { 
  ChefHat, 
  Tv, 
  Volume2, 
  VolumeX, 
  CheckCircle, 
  RefreshCw, 
  AlertCircle, 
  Grid, 
  Layers, 
  Clock, 
  Utensils,
  ChevronDown,
  Sun,
  Moon,
  Loader2
} from 'lucide-react';
import { orderApi } from '../../api/order';

interface SelectedAddon {
  name: string;
  priceExtra: number;
}

interface SelectedOption {
  name: string;
  priceExtra: number;
}

interface OrderItem {
  _id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  status: 'pending_approval' | 'cooking' | 'ready' | 'served' | 'cancelled';
  selectedOption?: SelectedOption;
  selectedAddons?: SelectedAddon[];
  totalPrice: number;
}

interface Order {
  _id: string;
  orderCode?: string;
  tableId: string;
  tableName?: string;
  orderType: 'dine_in' | 'takeaway' | 'delivery';
  customerInfo?: {
    name: string;
    phone?: string;
  };
  items: OrderItem[];
  status: 'active' | 'completed' | 'cancelled';
  createdAt: string;
}

interface AggregatedItem {
  key: string;
  menuItemId: string;
  name: string;
  selectedOption?: SelectedOption;
  selectedAddons?: SelectedAddon[];
  totalQuantity: number;
  orderBreakdown: {
    orderId: string;
    orderCode: string;
    tableName: string;
    quantity: number;
    itemId: string;
    status: OrderItem['status'];
    createdAt: string;
  }[];
}

export const KitchenKDS = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'aggregated' | 'cards'>('aggregated');
  const [darkMode, setDarkMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(10);

  const prevItemCountRef = useRef<number>(0);

  // Play a procedurally generated kitchen alert beep using the Web Audio API
  const playAlertSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // First beep
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gain1.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.12);

      // Second beep (after a short delay)
      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880.00, audioCtx.currentTime); // A5
        gain2.gain.setValueAtTime(0.08, audioCtx.currentTime);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.15);
      }, 150);
      
    } catch (e) {
      console.error('Failed to play alert sound:', e);
    }
  };

  const loadKDSData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const activeOrders = await orderApi.getOrders();
      if (Array.isArray(activeOrders)) {
        setOrders(activeOrders);
        setLastUpdated(new Date());
        
        // Count total cooking/pending items to detect new orders
        const currentItemCount = activeOrders.reduce((sum, order) => {
          if (order.status !== 'active') return sum;
          const targetItems = order.items?.filter((item: any) => 
            item.status === 'pending_approval' || item.status === 'cooking'
          ) || [];
          return sum + targetItems.reduce((s: number, i: any) => s + i.quantity, 0);
        }, 0);

        if (currentItemCount > prevItemCountRef.current && prevItemCountRef.current > 0) {
          playAlertSound();
        }
        prevItemCountRef.current = currentItemCount;
      }
      setError('');
    } catch (err: any) {
      console.error(err);
      setError('Lỗi kết nối máy chủ khi tải dữ liệu bếp.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Poll orders
  useEffect(() => {
    loadKDSData();
    const interval = setInterval(() => {
      loadKDSData(true);
      setCountdown(10);
    }, 10000);

    return () => clearInterval(interval);
  }, [soundEnabled]);

  // Countdown timer for auto refresh
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 10));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleUpdateItemStatus = async (orderId: string, itemId: string, newStatus: 'pending' | 'cooking' | 'ready' | 'served' | 'cancelled') => {
    setActionLoading(`${orderId}-${itemId}`);
    try {
      await orderApi.updateItemStatus(orderId, itemId, newStatus);
      await loadKDSData(true);
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Cập nhật trạng thái món thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  // Aggregated calculations
  const aggregatedItems: AggregatedItem[] = React.useMemo(() => {
    const groups: Record<string, AggregatedItem> = {};

    orders.forEach(order => {
      if (order.status !== 'active') return;
      
      const activeItems = order.items?.filter(item => 
        item.status === 'pending_approval' || item.status === 'cooking'
      ) || [];

      activeItems.forEach(item => {
        const optionKey = item.selectedOption?.name || 'default';
        const addonsKey = item.selectedAddons?.map(a => a.name).sort().join(',') || 'none';
        const groupKey = `${item.menuItemId}-${optionKey}-${addonsKey}`;

        const displayName = order.orderType === 'dine_in'
          ? `Bàn ${order.tableName || order.tableId}`
          : (order.orderType === 'takeaway' ? 'Mang đi' : order.customerInfo?.name || 'Khách Kiosk');

        const breakdownEntry = {
          orderId: order._id,
          orderCode: order.orderCode || order._id.slice(-4),
          tableName: displayName,
          quantity: item.quantity,
          itemId: item._id,
          status: item.status,
          createdAt: order.createdAt
        };

        if (groups[groupKey]) {
          groups[groupKey].totalQuantity += item.quantity;
          groups[groupKey].orderBreakdown.push(breakdownEntry);
        } else {
          groups[groupKey] = {
            key: groupKey,
            menuItemId: item.menuItemId,
            name: item.name,
            selectedOption: item.selectedOption,
            selectedAddons: item.selectedAddons,
            totalQuantity: item.quantity,
            orderBreakdown: [breakdownEntry]
          };
        }
      });
    });

    // Sort aggregated items so that older orders (or items with pending status) are shown first
    return Object.values(groups).sort((a, b) => {
      // Find oldest order timestamp in the breakdown
      const oldestA = Math.min(...a.orderBreakdown.map(o => new Date(o.createdAt).getTime()));
      const oldestB = Math.min(...b.orderBreakdown.map(o => new Date(o.createdAt).getTime()));
      return oldestA - oldestB;
    });
  }, [orders]);

  const activeCards = React.useMemo(() => {
    return orders.filter(order => 
      order.status === 'active' && 
      order.items?.some(item => item.status === 'pending_approval' || item.status === 'cooking')
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [orders]);

  return (
    <div className={`min-h-screen p-6 rounded-3xl transition-colors duration-300 font-sans ${
      darkMode ? 'bg-[#0f172a] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Header */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b ${
        darkMode ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`p-3 rounded-2xl ${darkMode ? 'bg-indigo-900/40 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
            <ChefHat className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              MÀN HÌNH BẾP KDS
              <span className={`text-[10px] px-2 py-0.5 rounded font-black tracking-widest uppercase ${
                darkMode ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-red-100 text-red-700'
              }`}>
                Chuyên dụng
              </span>
            </h1>
            <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Giao diện tối ưu hóa cho hiển thị tivi, máy tính bảng lớn tại bếp.
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-3 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              soundEnabled 
                ? (darkMode ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' : 'bg-emerald-50 text-emerald-600 border-emerald-200')
                : (darkMode ? 'bg-slate-800/40 text-slate-400 border-slate-700/30' : 'bg-slate-100 text-slate-500 border-slate-200')
            }`}
            title={soundEnabled ? "Tắt âm báo món mới" : "Bật âm báo món mới"}
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>

          {/* Dark Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-3 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              darkMode 
                ? 'bg-slate-800 text-amber-400 border-slate-700' 
                : 'bg-white text-indigo-600 border-slate-200 shadow-sm'
            }`}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {/* Refresh Timer */}
          <div className={`flex items-center px-4 py-2.5 rounded-xl border text-xs font-bold ${
            darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600 shadow-sm'
          }`}>
            <RefreshCw className="h-4 w-4 mr-2 animate-spin-slow text-indigo-500" />
            Làm mới sau {countdown}s
          </div>

          <button
            onClick={() => loadKDSData()}
            className={`p-3 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              darkMode ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-500' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border-indigo-200'
            }`}
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          {/* View Mode Tabs */}
          <div className={`flex rounded-xl p-1 border ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200 shadow-inner'
          }`}>
            <button
              onClick={() => setViewMode('aggregated')}
              className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'aggregated'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : (darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              <Layers className="h-4 w-4 mr-2" />
              Gộp nhóm món ({aggregatedItems.length})
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : (darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              <Grid className="h-4 w-4 mr-2" />
              Theo bàn ({activeCards.length})
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-6 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl p-4 flex items-center space-x-3 text-sm">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="font-bold">{error}</p>
        </div>
      )}

      {/* Main KDS Board */}
      {loading ? (
        <div className="flex flex-col justify-center items-center h-96 space-y-4">
          <Loader2 className="h-10 w-10 text-indigo-500 animate-spin" />
          <p className={`text-sm font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Đang tải dữ liệu bếp...
          </p>
        </div>
      ) : viewMode === 'aggregated' ? (
        /* AGGREGATED VIEW (GỘP MÓN HÀNG LOẠT) */
        <div className="mt-8">
          {aggregatedItems.length === 0 ? (
            <div className={`rounded-3xl border-2 border-dashed p-20 text-center flex flex-col items-center justify-center min-h-[400px] ${
              darkMode ? 'border-slate-800 bg-slate-900/30' : 'border-slate-200 bg-white shadow-sm'
            }`}>
              <CheckCircle className="h-16 w-16 text-emerald-500 mb-4 animate-bounce" />
              <p className="font-black text-xl text-emerald-500 uppercase tracking-widest">Bếp sạch bóng!</p>
              <p className={`text-sm mt-2 max-w-md ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Không có món ăn nào đang chờ chế biến. Khi khách gọi món, danh sách gộp hàng loạt sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {aggregatedItems.map((group) => {
                const hasPending = group.orderBreakdown.some(b => b.status === 'pending_approval');
                return (
                  <div 
                    key={group.key}
                    className={`flex flex-col rounded-3xl border overflow-hidden shadow-lg transition-transform duration-200 hover:scale-[1.01] ${
                      darkMode 
                        ? 'bg-slate-900 border-slate-800 shadow-slate-950/50' 
                        : 'bg-white border-slate-200/80 shadow-slate-100'
                    }`}
                  >
                    {/* Header: Item Name and Aggregated Quantity */}
                    <div className={`p-5 flex justify-between items-start gap-4 border-b ${
                      hasPending 
                        ? (darkMode ? 'bg-amber-950/20 border-amber-900/30' : 'bg-amber-50/50 border-amber-100')
                        : (darkMode ? 'bg-slate-850 border-slate-800' : 'bg-slate-50/50 border-slate-150')
                    }`}>
                      <div className="flex-1">
                        <h3 className="text-xl font-black leading-tight tracking-tight uppercase">
                          {group.name}
                        </h3>
                        {/* Options / Addons */}
                        {(group.selectedOption || (group.selectedAddons && group.selectedAddons.length > 0)) && (
                          <div className="mt-2 space-y-1">
                            {group.selectedOption && (
                              <span className={`inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded mr-1.5 ${
                                darkMode ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-gray-700'
                              }`}>
                                Size: {group.selectedOption.name}
                              </span>
                            )}
                            {group.selectedAddons?.map((addon, index) => (
                              <span 
                                key={index}
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded mr-1.5 ${
                                  darkMode ? 'bg-indigo-950/40 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                                }`}
                              >
                                + {addon.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* Big quantity badge */}
                      <div className={`h-16 w-16 rounded-2xl flex flex-col items-center justify-center shadow-md shrink-0 border ${
                        hasPending
                          ? 'bg-amber-500 border-amber-400 text-white'
                          : 'bg-indigo-600 border-indigo-500 text-white'
                      }`}>
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-80 leading-none">TỔNG</span>
                        <span className="text-3xl font-black leading-none mt-1">{group.totalQuantity}</span>
                      </div>
                    </div>

                    {/* Breakdown List (Per table) */}
                    <div className="p-5 flex-1 space-y-3.5">
                      <div className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
                        darkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        Danh sách các bàn đặt:
                      </div>
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1 no-scrollbar">
                        {group.orderBreakdown.map((breakdown) => (
                          <div 
                            key={breakdown.itemId}
                            className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                              breakdown.status === 'pending_approval'
                                ? (darkMode ? 'bg-amber-950/15 border-amber-900/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')
                                : (darkMode ? 'bg-slate-800/40 border-slate-700/60' : 'bg-slate-50 border-slate-100')
                            }`}
                          >
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-sm">{breakdown.tableName}</span>
                              <span className={`text-xs font-black px-2 py-0.5 rounded-lg ${
                                breakdown.status === 'pending_approval' ? 'bg-amber-500/20' : 'bg-indigo-500/10 text-indigo-400'
                              }`}>
                                x{breakdown.quantity}
                              </span>
                            </div>

                            {/* Actions per item in breakdown */}
                            <div className="flex items-center space-x-2">
                              {breakdown.status === 'pending_approval' ? (
                                <button
                                  disabled={actionLoading !== null}
                                  onClick={() => handleUpdateItemStatus(breakdown.orderId, breakdown.itemId, 'cooking')}
                                  className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-xl cursor-pointer"
                                >
                                  Duyệt làm
                                </button>
                              ) : (
                                <button
                                  disabled={actionLoading !== null}
                                  onClick={() => handleUpdateItemStatus(breakdown.orderId, breakdown.itemId, 'served')}
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-xl flex items-center space-x-1 cursor-pointer"
                                >
                                  <span>Xong</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Batch Action Footer */}
                    <div className={`p-4 border-t ${
                      darkMode ? 'bg-slate-950/40 border-slate-800' : 'bg-gray-50/50 border-slate-200'
                    }`}>
                      {hasPending ? (
                        <button
                          disabled={actionLoading !== null}
                          onClick={async () => {
                            setActionLoading(`batch-${group.key}`);
                            try {
                              // Approve all pending items in this group
                              const pendingBreakdowns = group.orderBreakdown.filter(b => b.status === 'pending_approval');
                              await Promise.all(pendingBreakdowns.map(b => 
                                orderApi.updateItemStatus(b.orderId, b.itemId, 'cooking')
                              ));
                              await loadKDSData(true);
                            } catch (e) {
                              alert('Duyệt nhóm món thất bại');
                            } finally {
                              setActionLoading(null);
                            }
                          }}
                          className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer"
                        >
                          Duyệt chuẩn bị tất cả
                        </button>
                      ) : (
                        <button
                          disabled={actionLoading !== null}
                          onClick={async () => {
                            setActionLoading(`batch-${group.key}`);
                            try {
                              // Mark all cooking items in this group as served
                              const cookingBreakdowns = group.orderBreakdown.filter(b => b.status === 'cooking');
                              await Promise.all(cookingBreakdowns.map(b => 
                                orderApi.updateItemStatus(b.orderId, b.itemId, 'served')
                              ));
                              await loadKDSData(true);
                            } catch (e) {
                              alert('Hoàn thành nhóm món thất bại');
                            } finally {
                              setActionLoading(null);
                            }
                          }}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer"
                        >
                          Hoàn thành tất cả ({group.totalQuantity} phần)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* CARD VIEW (THEO BÀN TRUYỀN THỐNG) */
        <div className="mt-8">
          {activeCards.length === 0 ? (
            <div className={`rounded-3xl border-2 border-dashed p-20 text-center flex flex-col items-center justify-center min-h-[400px] ${
              darkMode ? 'border-slate-800 bg-slate-900/30' : 'border-slate-200 bg-white shadow-sm'
            }`}>
              <CheckCircle className="h-16 w-16 text-emerald-500 mb-4" />
              <p className="font-black text-xl text-emerald-500 uppercase tracking-widest">Không có đơn bếp!</p>
              <p className={`text-sm mt-2 max-w-md ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Toàn bộ đơn hàng đã được phục vụ xong. Màn hình bếp sẽ cập nhật tự động.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {activeCards.map((order) => {
                const pendingOrCookingItems = order.items?.filter(item => 
                  item.status === 'pending_approval' || item.status === 'cooking'
                ) || [];
                const elapsedMinutes = Math.floor(
                  (new Date().getTime() - new Date(order.createdAt).getTime()) / 60000
                );
                
                let timeColor = 'text-emerald-500';
                if (elapsedMinutes >= 15) timeColor = 'text-red-500 animate-pulse';
                else if (elapsedMinutes >= 8) timeColor = 'text-amber-500';

                return (
                  <div 
                    key={order._id}
                    className={`flex flex-col rounded-3xl border overflow-hidden shadow-lg ${
                      darkMode 
                        ? 'bg-slate-900 border-slate-800' 
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {/* Header */}
                    <div className={`p-4 border-b flex justify-between items-center ${
                      darkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div>
                        <div className="text-xs font-black uppercase tracking-widest text-indigo-500">
                          #{order.orderCode || order._id.slice(-4)}
                        </div>
                        <h3 className="text-lg font-black uppercase tracking-tight leading-none mt-1">
                          {order.orderType === 'dine_in' 
                            ? `Bàn ${order.tableName || order.tableId}` 
                            : (order.orderType === 'takeaway' ? 'Khách mang đi' : 'Giao hàng')}
                        </h3>
                      </div>
                      
                      {/* Timer */}
                      <div className="flex items-center space-x-1">
                        <Clock className={`h-4 w-4 ${timeColor}`} />
                        <span className={`text-sm font-black ${timeColor}`}>{elapsedMinutes} phút</span>
                      </div>
                    </div>

                    {/* Order Items list */}
                    <div className="p-4 flex-1 space-y-3">
                      {pendingOrCookingItems.map((item) => (
                        <div 
                          key={item._id}
                          className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 ${
                            item.status === 'pending_approval'
                              ? (darkMode ? 'bg-amber-950/15 border-amber-900/40' : 'bg-amber-50 border-amber-200')
                              : (darkMode ? 'bg-slate-800/40 border-slate-700/60' : 'bg-slate-50 border-slate-100')
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-bold text-sm">{item.name}</div>
                              {/* Option / Addons */}
                              {(item.selectedOption || (item.selectedAddons && item.selectedAddons.length > 0)) && (
                                <div className="text-[10px] text-gray-500 font-bold mt-1 space-y-0.5">
                                  {item.selectedOption && <div>• Size: {item.selectedOption.name}</div>}
                                  {item.selectedAddons && item.selectedAddons.length > 0 && (
                                    <div>• Thêm: {item.selectedAddons.map(a => a.name).join(', ')}</div>
                                  )}
                                </div>
                              )}
                            </div>
                            <span className={`text-sm font-black px-2.5 py-0.5 rounded-lg shrink-0 ${
                              item.status === 'pending_approval' ? 'bg-amber-500/20 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'
                            }`}>
                              x{item.quantity}
                            </span>
                          </div>

                          {/* Quick single item controls */}
                          <div className="flex items-center justify-end space-x-2 pt-1 border-t border-dashed border-gray-200/20">
                            {item.status === 'pending_approval' ? (
                              <button
                                disabled={actionLoading !== null}
                                onClick={() => handleUpdateItemStatus(order._id, item._id, 'cooking')}
                                className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg cursor-pointer"
                              >
                                Chấp nhận
                              </button>
                            ) : (
                              <button
                                disabled={actionLoading !== null}
                                onClick={() => handleUpdateItemStatus(order._id, item._id, 'served')}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg cursor-pointer"
                              >
                                Hoàn thành
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer: Approve All card action */}
                    {pendingOrCookingItems.some(i => i.status === 'pending_approval') && (
                      <div className="p-4 bg-slate-950/20 border-t border-slate-800">
                        <button
                          disabled={actionLoading !== null}
                          onClick={async () => {
                            setActionLoading(`all-${order._id}`);
                            try {
                              await orderApi.approveAllItems(order._id);
                              await loadKDSData(true);
                            } catch (e) {
                              alert('Duyệt tất cả món ăn thất bại');
                            } finally {
                              setActionLoading(null);
                            }
                          }}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer"
                        >
                          Duyệt toàn bộ đơn
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

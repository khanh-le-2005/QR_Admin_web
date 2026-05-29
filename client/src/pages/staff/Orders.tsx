import React, { useState, useEffect } from 'react';
import { Settings, ChevronDown, CalendarDays, MoreHorizontal, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { orderApi } from '../../api/order';

export const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('All orders'); // 'All orders', 'Dispatch', 'Pending', 'Completed'
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadOrders = async (showSilent = false) => {
    if (!showSilent) {
      setLoading(true);
    }
    setError('');
    try {
      if (activeTab === 'Completed') {
        const historyData = await orderApi.getHistory();
        if (historyData && Array.isArray(historyData.orders)) {
          setOrders(historyData.orders);
        } else {
          setOrders([]);
        }
      } else {
        const activeData = await orderApi.getOrders();
        if (Array.isArray(activeData)) {
          setOrders(activeData);
        } else {
          setOrders([]);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError('Không thể kết nối máy chủ để lấy danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // Tự động làm mới mỗi 15 giây
    const interval = setInterval(() => {
      loadOrders(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const handleApproveAll = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      await orderApi.approveAllItems(orderId);
      await loadOrders(true);
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Duyệt tất cả món thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateItemStatus = async (orderId: string, itemId: string, newStatus: 'pending' | 'cooking' | 'ready' | 'served' | 'cancelled') => {
    setActionLoading(`${orderId}-${itemId}`);
    try {
      await orderApi.updateItemStatus(orderId, itemId, newStatus);
      await loadOrders(true);
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Cập nhật trạng thái món thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCompleteOrder = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn hoàn thành đơn hàng này và dọn bàn?')) return;
    setActionLoading(orderId);
    try {
      await orderApi.completeOrder(orderId);
      await loadOrders(true);
      if (expandedOrderId === orderId) {
        setExpandedOrderId(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Hoàn thành đơn hàng thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn HỦY toàn bộ đơn hàng này?')) return;
    setActionLoading(orderId);
    try {
      await orderApi.deleteOrder(orderId);
      await loadOrders(true);
      if (expandedOrderId === orderId) {
        setExpandedOrderId(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Hủy đơn hàng thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const getFilteredOrders = () => {
    if (activeTab === 'Completed') {
      return orders;
    }
    
    return orders.filter(order => {
      const items = order.items || [];
      const hasPendingOrCooking = items.some((item: any) => 
        item.status === 'pending_approval' || item.status === 'cooking'
      );
      
      if (activeTab === 'Pending') {
        return hasPendingOrCooking;
      }
      
      if (activeTab === 'Dispatch') {
        return !hasPendingOrCooking && items.length > 0;
      }
      
      return true; // All orders
    });
  };

  const filteredOrders = getFilteredOrders();

  return (
    <div className="flex flex-col space-y-6 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Đơn hàng</h1>
          <p className="text-[15px] text-gray-500 font-medium">
            Tìm thấy {filteredOrders.length} đơn hàng {activeTab === 'Completed' ? 'lịch sử' : 'đang hoạt động'}
          </p>
        </div>
        <div className="flex space-x-2">
          <button 
            onClick={() => loadOrders()}
            disabled={loading}
            className="bg-white border text-gray-700 hover:bg-gray-50 border-gray-200 font-bold text-[13px] px-4 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer flex items-center disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-2">
        <div className="flex space-x-8 border-b-0 border-gray-200">
          {['Tất cả', 'Đang phục vụ', 'Chờ xử lý', 'Hoàn thành'].map((tab, idx) => {
            const mappedTabs = ['All orders', 'Dispatch', 'Pending', 'Completed'];
            const isActive = activeTab === mappedTabs[idx];
            return (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(mappedTabs[idx]);
                  setExpandedOrderId(null);
                }}
                className={`pb-2 text-[15px] font-bold transition-colors cursor-pointer ${
                  isActive 
                    ? 'text-gray-900 border-b-2 border-indigo-600' 
                    : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center space-x-3 text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col justify-center items-center h-64 bg-white rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Đang tải danh sách đơn hàng...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/60 shadow-sm p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
          <AlertCircle className="h-10 w-10 text-gray-400 mb-3" />
          <p className="text-gray-500 font-semibold text-lg">Chưa có đơn hàng nào</p>
          <p className="text-gray-400 text-sm mt-1 max-w-sm">
            Danh sách sẽ tự động cập nhật khi khách hàng quét mã QR và đặt món từ bàn ăn.
          </p>
        </div>
      ) : (
        <div className="w-full relative rounded-2xl overflow-hidden mt-4">
          {/* Table Header */}
          <div className="grid grid-cols-[100px_2fr_2fr_1.5fr_1.2fr_1.2fr_60px] gap-4 px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 items-center">
             <div>Mã Đơn</div>
             <div>Bàn / Tên Khách</div>
             <div>Thông tin phục vụ</div>
             <div>Thời gian</div>
             <div>Tổng tiền</div>
             <div>Trạng thái</div>
             <div></div>
          </div>

          {/* Table Body / Rows */}
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const isExpanded = expandedOrderId === order._id;
              const hasPendingOrCooking = order.items?.some((item: any) => 
                item.status === 'pending_approval' || item.status === 'cooking'
              );

              // Mapping info
              const displayName = order.orderType === 'dine_in' 
                ? `Bàn ${order.tableName || order.tableId}` 
                : (order.customerInfo?.name || 'Khách Kiosk');

              const displayService = order.orderType === 'dine_in' 
                ? 'Ăn tại chỗ' 
                : (order.orderType === 'takeaway' ? 'Mang đi' : order.customerInfo?.phone || 'Giao hàng');

              const displayDate = new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div key={order._id} className="flex flex-col">
                  <div 
                    onClick={() => setExpandedOrderId(isExpanded ? null : order._id)}
                    className={`grid grid-cols-[100px_2fr_2fr_1.5fr_1.2fr_1.2fr_60px] gap-4 px-6 py-4 items-center rounded-2xl transition-all cursor-pointer border ${
                      isExpanded 
                        ? 'bg-indigo-50 border-indigo-200 shadow-md scale-[1.01]' 
                        : 'bg-white border-gray-100 hover:shadow-md hover:border-gray-200 text-gray-600'
                    }`}
                  >
                    <div className="text-sm font-bold text-gray-900">
                      #{order.orderCode || order._id.slice(-4)}
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        order.orderType === 'dine_in' ? 'bg-indigo-100 text-indigo-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {order.orderType === 'dine_in' ? 'T' : 'K'}
                      </div>
                      <span className="text-[15px] font-bold text-gray-900">{displayName}</span>
                    </div>

                    <div className="text-sm font-medium text-gray-700">{displayService}</div>
                    
                    <div className="text-sm font-semibold text-gray-900">{displayDate}</div>
                    
                    <div className="text-sm font-bold text-gray-900">
                      {order.total?.toLocaleString('vi-VN')} đ
                    </div>

                    <div className="flex items-center">
                      <div className="flex items-center space-x-2">
                        <span className={`h-2 w-2 rounded-full ${
                          order.status === 'completed' ? 'bg-emerald-500' :
                          order.status === 'cancelled' ? 'bg-gray-400' :
                          hasPendingOrCooking ? 'bg-amber-500' : 'bg-blue-500'
                        }`} />
                        <span className={`text-[13px] font-bold ${
                          order.status === 'completed' ? 'text-emerald-500' :
                          order.status === 'cancelled' ? 'text-gray-500' :
                          hasPendingOrCooking ? 'text-amber-500' : 'text-blue-500'
                        }`}>
                          {order.status === 'completed' ? 'Đã hoàn thành' :
                           order.status === 'cancelled' ? 'Đã hủy' :
                           hasPendingOrCooking ? 'Chờ xử lý' : 'Đang phục vụ'}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-end pr-2">
                      <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180 text-indigo-600' : ''}`} />
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="bg-gray-50/80 rounded-2xl p-6 mt-1.5 border border-indigo-100/60 shadow-inner flex flex-col space-y-4 animate-in slide-in-from-top-2 duration-200">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-gray-200/60 gap-3">
                         <span className="font-bold text-gray-800 text-[15px]">Chi tiết món ăn ({order.items?.length || 0})</span>
                         <div className="flex items-center space-x-2">
                            {order.items?.some((i: any) => i.status === 'pending_approval') && (
                               <button
                                  disabled={actionLoading !== null}
                                  onClick={(e) => { e.stopPropagation(); handleApproveAll(order._id); }}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm disabled:opacity-50 cursor-pointer transition-colors"
                               >
                                  {actionLoading === order._id ? 'Đang duyệt...' : 'Duyệt tất cả'}
                               </button>
                            )}
                            {order.status === 'active' && (
                               <button
                                  disabled={actionLoading !== null}
                                  onClick={(e) => { e.stopPropagation(); handleCompleteOrder(order._id); }}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm disabled:opacity-50 cursor-pointer transition-colors"
                               >
                                  Thanh toán & Dọn bàn
                               </button>
                            )}
                            {order.status === 'active' && (
                               <button
                                  disabled={actionLoading !== null}
                                  onClick={(e) => { e.stopPropagation(); handleDeleteOrder(order._id); }}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs px-3.5 py-2 rounded-xl disabled:opacity-50 cursor-pointer transition-colors"
                               >
                                  Hủy đơn
                               </button>
                            )}
                         </div>
                      </div>
                      
                      <div className="space-y-3">
                         {order.items?.map((item: any) => (
                            <div key={item._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-xl border border-gray-100 shadow-sm gap-3">
                               <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                     <span className="font-bold text-[14px] text-gray-900">{item.name}</span>
                                     <span className="text-[12px] text-gray-500 font-bold bg-gray-100 px-2.5 py-0.5 rounded-lg">x{item.quantity}</span>
                                  </div>
                                  {/* Customizations */}
                                  {(item.selectedOption || (item.selectedAddons && item.selectedAddons.length > 0)) && (
                                     <div className="text-[12px] text-gray-500 font-medium mt-1 space-y-0.5">
                                        {item.selectedOption && (
                                           <div>Tùy chọn: {item.selectedOption.name} {item.selectedOption.priceExtra > 0 ? `(+${item.selectedOption.priceExtra.toLocaleString()}đ)` : ''}</div>
                                        )}
                                        {item.selectedAddons && item.selectedAddons.length > 0 && (
                                           <div>Thêm: {item.selectedAddons.map((a: any) => `${a.name} (+${a.priceExtra?.toLocaleString()}đ)`).join(', ')}</div>
                                        )}
                                     </div>
                                  )}
                               </div>
                               
                               <div className="text-left sm:text-left sm:px-6">
                                  <span className="text-[14px] text-gray-900 font-bold">{(item.totalPrice || 0).toLocaleString()} đ</span>
                                </div>
                               
                               <div className="flex items-center space-x-3 justify-end shrink-0">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                     item.status === 'pending_approval' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                                     item.status === 'cooking' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                                     item.status === 'served' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                                     item.status === 'cancelled' ? 'bg-rose-50 text-rose-600 border-rose-200' :
                                     'bg-gray-50 text-gray-500 border-gray-200'
                                  }`}>
                                     {item.status === 'pending_approval' ? 'Chờ duyệt' :
                                      item.status === 'cooking' ? 'Đang chế biến' :
                                      item.status === 'served' ? 'Đã phục vụ' :
                                      item.status === 'cancelled' ? 'Đã hủy' : item.status}
                                  </span>
                                  
                                  {order.status === 'active' && (
                                     <div className="flex items-center space-x-1">
                                        {item.status === 'pending_approval' && (
                                           <button
                                              disabled={actionLoading !== null}
                                              onClick={(e) => { e.stopPropagation(); handleUpdateItemStatus(order._id, item._id, 'cooking'); }}
                                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                           >
                                              Duyệt món
                                           </button>
                                        )}
                                        {item.status === 'cooking' && (
                                           <button
                                              disabled={actionLoading !== null}
                                              onClick={(e) => { e.stopPropagation(); handleUpdateItemStatus(order._id, item._id, 'served'); }}
                                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                           >
                                              Phục vụ
                                           </button>
                                        )}
                                        {item.status !== 'cancelled' && item.status !== 'served' && (
                                           <button
                                              disabled={actionLoading !== null}
                                              onClick={(e) => { e.stopPropagation(); handleUpdateItemStatus(order._id, item._id, 'cancelled'); }}
                                              className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                                           >
                                              Hủy món
                                           </button>
                                        )}
                                     </div>
                                  )}
                               </div>
                            </div>
                         ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  );
};

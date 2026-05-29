import React, { useState, useEffect } from 'react';
import { 
  Bell, Check, Trash2, 
  Store, CreditCard, AlertTriangle, FileText,
  ShoppingBag, BellRing, PackageOpen, Star, Reply, CheckCircle,
  XCircle, ArrowRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/notification';
import { superAdminApi } from '../api/superAdmin';

// Helper relative time formatter
const formatRelativeTime = (dateString?: string) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return 'Hôm qua';
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (e) {
    return dateString || '';
  }
};

const SuperAdminNotifications = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sa_read_notifications') || '[]');
    } catch {
      return [];
    }
  });
  const [deletedIds, setDeletedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sa_deleted_notifications') || '[]');
    } catch {
      return [];
    }
  });
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError('');

      const [pendingRests, payments, logs] = await Promise.all([
        superAdminApi.getRestaurants({ status: 'pending' }),
        superAdminApi.getPayments(),
        superAdminApi.getAuditLogs({ limit: 30 })
      ]);

      const mappedPending = pendingRests.map((r: any) => ({
        id: r.id || r._id,
        type: 'new_restaurant',
        title: 'Yêu cầu duyệt quán mới',
        message: `Quán "${r.name}" tại ${r.address || 'Chưa rõ địa chỉ'}. Người đại diện đăng ký: ${r.email || 'Chưa cung cấp'}.`,
        time: r.createdAt,
        read: false
      }));

      const mappedPayments = payments.map((p: any) => ({
        id: p.id || p._id,
        type: 'subscription',
        title: 'Gia hạn gói dịch vụ',
        message: `Nhà hàng đối tác "${p.restaurantId?.name || 'Nhà hàng'}" đã thanh toán ${p.amount.toLocaleString('vi-VN')}₫ cho gói ${p.plan === 'premium' ? 'Chuyên nghiệp' : 'Cơ bản'} (${p.durationMonths} tháng).`,
        time: p.createdAt,
        read: true
      }));

      const mappedLogs = (logs || []).map((l: any) => ({
        id: l.id || l._id,
        type: 'system_alert',
        title: `Hành động: ${l.action || 'Hệ thống'}`,
        message: `Tài khoản ${l.userName || 'Hệ thống'} (${l.userRole || 'Không rõ'}) đã thực hiện ${l.action} đối với tài nguyên ${l.resource}.`,
        time: l.createdAt,
        read: true
      }));

      // Merge and filter out deleted ones
      const combined = [...mappedPending, ...mappedPayments, ...mappedLogs]
        .filter(n => !deletedIds.includes(n.id))
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

      setNotifications(combined);
    } catch (err: any) {
      console.error(err);
      setError('Không thể kết nối API để tải thông báo hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [deletedIds]);

  const getFilteredNotifications = () => {
    return notifications.filter(n => {
      const isRead = n.read || readIds.includes(n.id);
      if (activeFilter === 'unread') return !isRead;
      if (activeFilter === 'restaurant') return n.type === 'new_restaurant';
      if (activeFilter === 'subscription') return n.type === 'subscription';
      if (activeFilter === 'system') return n.type === 'system_alert';
      return true;
    });
  };

  const unreadCount = notifications.filter(n => !(n.read || readIds.includes(n.id))).length;

  const markAllAsRead = () => {
    const allIds = [...readIds, ...notifications.map(n => n.id)];
    setReadIds(allIds);
    localStorage.setItem('sa_read_notifications', JSON.stringify(allIds));
  };

  const markAsRead = (id: string) => {
    if (!readIds.includes(id)) {
      const updated = [...readIds, id];
      setReadIds(updated);
      localStorage.setItem('sa_read_notifications', JSON.stringify(updated));
    }
  };

  const deleteNotification = (id: string) => {
    const updated = [...deletedIds, id];
    setDeletedIds(updated);
    localStorage.setItem('sa_deleted_notifications', JSON.stringify(updated));
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleAction = (action: string, id: string) => {
    markAsRead(id);
    switch(action) {
      case 'approve_restaurant':
      case 'reject_restaurant':
        navigate('/super-admin/approvals');
        break;
      case 'view_invoice':
        navigate('/super-admin/revenue');
        break;
      case 'check_logs':
        navigate('/super-admin/audit-logs');
        break;
    }
  };

  const filtered = getFilteredNotifications();

  return (
    <div className="flex flex-col space-y-6 pb-10 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Thông báo hệ thống</h1>
          <p className="text-[15px] text-gray-500 font-medium">Bạn có {unreadCount} thông báo chưa đọc.</p>
        </div>
        {unreadCount > 0 && (
          <button 
            onClick={markAllAsRead}
            className="flex items-center text-sm font-bold text-[#6956e5] hover:text-[#5948c5] bg-[#6956e5]/10 hover:bg-[#6956e5]/20 px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4 mr-2" /> Đánh dấu đã đọc tất cả
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'unread', label: 'Chưa đọc' },
              { id: 'restaurant', label: 'Duyệt quán' },
              { id: 'subscription', label: 'Giao dịch' },
              { id: 'system', label: 'Hệ thống' },
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
                  activeFilter === filter.id ? "bg-[#6956e5] text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center space-x-3 text-rose-800 mb-4">
            <AlertTriangle className="h-5 w-5 text-rose-600 flex-shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6956e5]"></div>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map(notif => {
              const isNotifRead = notif.read || readIds.includes(notif.id);
              return (
                <div key={notif.id} className={cn("flex items-start p-5 rounded-2xl border transition-all relative group", isNotifRead ? "bg-white border-gray-100" : "bg-[#6956e5]/[0.02] border-[#6956e5]/10")}>
                  {!isNotifRead && <span className="absolute top-5 left-2 block h-2 w-2 rounded-full bg-[#6956e5]" />}
                  
                  <div className={cn("h-12 w-12 rounded-full flex items-center justify-center mr-5 shrink-0", 
                    notif.type === 'new_restaurant' ? 'bg-blue-50 text-blue-500' :
                    notif.type === 'subscription' ? 'bg-emerald-50 text-emerald-500' :
                    'bg-red-50 text-red-500'
                  )}>
                    {notif.type === 'new_restaurant' && <Store className="h-6 w-6" />}
                    {notif.type === 'subscription' && <CreditCard className="h-6 w-6" />}
                    {notif.type === 'system_alert' && <AlertTriangle className="h-6 w-6" />}
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-10">
                    <h4 className={cn("text-[16px] mb-1", !isNotifRead ? "font-bold text-gray-900" : "font-medium text-gray-800")}>{notif.title}</h4>
                    <p className="text-[14px] text-gray-600 mb-2 leading-relaxed">{notif.message}</p>
                    
                    <div className="flex flex-wrap items-center gap-2 mt-3 mb-2">
                      {notif.type === 'new_restaurant' && (
                        <>
                          <button onClick={() => handleAction('approve_restaurant', notif.id)} className="flex items-center text-xs font-bold bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer">
                            <CheckCircle className="mr-1.5 h-3 w-3" /> Đi tới duyệt
                          </button>
                        </>
                      )}
                      {notif.type === 'subscription' && (
                        <button onClick={() => handleAction('view_invoice', notif.id)} className="flex items-center text-xs font-bold bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
                          <FileText className="mr-1.5 h-3 w-3" /> Xem doanh thu
                        </button>
                      )}
                      {notif.type === 'system_alert' && (
                        <button onClick={() => handleAction('check_logs', notif.id)} className="flex items-center text-xs font-bold bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
                          Kiểm tra Log <ArrowRight className="ml-1.5 h-3 w-3" />
                        </button>
                      )}
                    </div>
                    
                    <span className="text-[12px] font-bold text-gray-400">{formatRelativeTime(notif.time)}</span>
                  </div>

                  <div className="flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity absolute right-4 top-4">
                    {!isNotifRead && (
                      <button onClick={() => markAsRead(notif.id)} className="p-2 bg-white text-gray-500 hover:text-[#6956e5] hover:bg-[#6956e5]/10 rounded-lg shadow-sm border border-gray-100 transition-colors cursor-pointer" title="Đánh dấu đã đọc"><Check className="h-4 w-4" /></button>
                    )}
                    <button onClick={() => deleteNotification(notif.id)} className="p-2 bg-white text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg shadow-sm border border-gray-100 transition-colors cursor-pointer" title="Xóa thông báo"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center flex flex-col items-center justify-center">
              <div className="h-16 w-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mb-4"><Bell className="h-8 w-8" /></div>
              <h3 className="text-[16px] font-bold text-gray-900 mb-1">Không có thông báo</h3>
              <p className="text-[14px] text-gray-500">Bạn đã đọc tất cả thông báo.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const OwnerNotifications = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadOwnerNotifications = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await notificationApi.getNotifications();
      setNotifications(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể kết nối API để tải thông báo của nhà hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwnerNotifications();
  }, []);

  const getNotificationType = (notif: any) => {
    const title = notif.title?.toLowerCase() || '';
    
    if (title.includes('đơn hàng') || title.includes('order') || notif.type === 'success') {
      return 'new_order';
    }
    if (title.includes('phục vụ') || title.includes('gọi nước') || title.includes('bàn') || notif.type === 'warning') {
      return 'service_request';
    }
    if (title.includes('kho') || title.includes('hết hàng') || notif.type === 'error') {
      return 'inventory_alert';
    }
    if (title.includes('đánh giá') || title.includes('review')) {
      return 'new_review';
    }
    return 'info';
  };

  const getFilteredNotifications = () => {
    return notifications.filter(n => {
      if (activeFilter === 'unread') return !n.isRead;
      
      const type = getNotificationType(n);
      if (activeFilter === 'order') return type === 'new_order';
      if (activeFilter === 'service') return type === 'service_request';
      if (activeFilter === 'inventory') return type === 'inventory_alert';
      if (activeFilter === 'review') return type === 'new_review';
      return true;
    });
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAllAsRead = async () => {
    try {
      await notificationApi.markAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Lỗi đánh dấu đọc tất cả thông báo:', err);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead([id]);
      setNotifications(prev => prev.map(n => (n.id === id || n._id === id) ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Lỗi đánh dấu đọc thông báo:', err);
    }
  };

  const deleteNotification = async (id: string) => {
    // Client-side visual delete to keep interface snappy since backend API cleans up in bulk
    setNotifications(prev => prev.filter(n => (n.id || n._id) !== id));
  };

  const handleAction = (action: string, id: string) => {
    markAsRead(id);
    switch(action) {
      case 'view_order': 
        navigate('/owner/dashboard'); 
        break;
      case 'handle_service': 
        deleteNotification(id); 
        break;
      case 'restock': 
        navigate('/owner/inventory/import'); 
        break;
      case 'reply_review': 
        navigate('/owner/settings'); 
        break;
    }
  };

  const filtered = getFilteredNotifications();

  return (
    <div className="flex flex-col space-y-6 pb-10 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Thông báo vận hành</h1>
          <p className="text-[15px] text-gray-500 font-medium">Bạn có {unreadCount} thông báo chưa đọc.</p>
        </div>
        {unreadCount > 0 && (
          <button 
            onClick={markAllAsRead}
            className="flex items-center text-sm font-bold text-[#6956e5] hover:text-[#5948c5] bg-[#6956e5]/10 hover:bg-[#6956e5]/20 px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4 mr-2" /> Đánh dấu đã đọc tất cả
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'unread', label: 'Chưa đọc' },
              { id: 'order', label: 'Đơn hàng' },
              { id: 'service', label: 'Phục vụ' },
              { id: 'inventory', label: 'Kho hàng' },
              { id: 'review', label: 'Đánh giá' },
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
                  activeFilter === filter.id ? "bg-[#6956e5] text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center space-x-3 text-rose-800 mb-4">
            <AlertTriangle className="h-5 w-5 text-rose-600 flex-shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6956e5]"></div>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map(notif => {
              const type = getNotificationType(notif);
              const nid = notif.id || notif._id;
              return (
                <div key={nid} className={cn("flex items-start p-5 rounded-2xl border transition-all relative group", notif.isRead ? "bg-white border-gray-100" : "bg-[#6956e5]/[0.02] border-[#6956e5]/10")}>
                  {!notif.isRead && <span className="absolute top-5 left-2 block h-2 w-2 rounded-full bg-[#6956e5]" />}
                  
                  <div className={cn("h-12 w-12 rounded-full flex items-center justify-center mr-5 shrink-0", 
                    type === 'new_order' ? 'bg-[#6956e5]/10 text-[#6956e5]' :
                    type === 'service_request' ? 'bg-amber-50 text-amber-500' :
                    type === 'inventory_alert' ? 'bg-red-50 text-red-500' :
                    'bg-blue-50 text-blue-500'
                  )}>
                    {type === 'new_order' && <ShoppingBag className="h-6 w-6" />}
                    {type === 'service_request' && <BellRing className="h-6 w-6" />}
                    {type === 'inventory_alert' && <PackageOpen className="h-6 w-6" />}
                    {type === 'new_review' && <Star className="h-6 w-6" />}
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-10">
                    <h4 className={cn("text-[16px] mb-1", !notif.isRead ? "font-bold text-gray-900" : "font-medium text-gray-800")}>{notif.title}</h4>
                    <p className="text-[14px] text-gray-600 mb-2 leading-relaxed">{notif.message}</p>
                    
                    <div className="flex flex-wrap items-center gap-2 mt-3 mb-2">
                      {type === 'new_order' && (
                        <button onClick={() => handleAction('view_order', nid)} className="flex items-center text-xs font-bold bg-[#6956e5] text-white px-3 py-1.5 rounded-lg hover:bg-[#5948c5] transition-colors cursor-pointer shadow-sm">
                          Xem chi tiết đơn <ArrowRight className="ml-1.5 h-3 w-3" />
                        </button>
                      )}
                      {type === 'service_request' && (
                        <button onClick={() => handleAction('handle_service', nid)} className="flex items-center text-xs font-bold bg-emerald-500 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-600 transition-colors cursor-pointer shadow-sm">
                          <CheckCircle className="mr-1.5 h-3 w-3" /> Đã xử lý
                        </button>
                      )}
                      {type === 'inventory_alert' && (
                        <button onClick={() => handleAction('restock', nid)} className="flex items-center text-xs font-bold bg-white border border-red-200 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer">
                          <PackageOpen className="mr-1.5 h-3 w-3" /> Nhập thêm kho
                        </button>
                      )}
                      {type === 'new_review' && (
                        <button onClick={() => handleAction('reply_review', nid)} className="flex items-center text-xs font-bold bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
                          <Reply className="mr-1.5 h-3 w-3" /> Phản hồi khách
                        </button>
                      )}
                    </div>
                    
                    <span className="text-[12px] font-bold text-gray-400">{formatRelativeTime(notif.createdAt)}</span>
                  </div>

                  <div className="flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity absolute right-4 top-4">
                    {!notif.isRead && (
                      <button onClick={() => markAsRead(nid)} className="p-2 bg-white text-gray-500 hover:text-[#6956e5] hover:bg-[#6956e5]/10 rounded-lg shadow-sm border border-gray-100 transition-colors cursor-pointer" title="Đánh dấu đã đọc"><Check className="h-4 w-4" /></button>
                    )}
                    <button onClick={() => deleteNotification(nid)} className="p-2 bg-white text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg shadow-sm border border-gray-100 transition-colors cursor-pointer" title="Xóa thông báo"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center flex flex-col items-center justify-center">
              <div className="h-16 w-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mb-4"><Bell className="h-8 w-8" /></div>
              <h3 className="text-[16px] font-bold text-gray-900 mb-1">Không có thông báo</h3>
              <p className="text-[14px] text-gray-500">Bạn đã đọc tất cả thông báo.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Notifications = () => {
  const { user } = useAuth();

  if (user?.role === 'SUPER_ADMIN') {
    return <SuperAdminNotifications />;
  }

  // Mặc định cho OWNER và các role khác sẽ thấy thông báo vận hành quán
  return <OwnerNotifications />;
};

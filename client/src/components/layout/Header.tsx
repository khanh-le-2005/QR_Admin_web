import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Menu, Bell, Search, Mail, Info, ShoppingBag, BarChart3, Store, CreditCard, AlertTriangle, BellRing, PackageOpen } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  toggleSidebar: () => void;
  isSidebarOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({ toggleSidebar, isSidebarOpen }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = user?.role === 'SUPER_ADMIN' 
    ? [
        { id: 1, type: 'new_restaurant', title: 'Yêu cầu duyệt quán mới', message: 'Quán "Cà phê Gió" tại 123 Nguyễn Văn Linh.', time: '10 phút trước', read: false },
        { id: 2, type: 'subscription', title: 'Gia hạn gói dịch vụ', message: 'Nhà hàng "BBQ King" vừa thanh toán...', time: '1 giờ trước', read: false },
        { id: 3, type: 'system_alert', title: 'Cảnh báo hệ thống', message: 'Tải CPU Server đang ở mức 90%.', time: '2 giờ trước', read: true },
      ]
    : [
        { id: 1, type: 'new_order', title: 'Đơn hàng mới từ QR', message: 'Bàn 5 vừa đặt đơn hàng trị giá 250.000đ.', time: 'Vừa xong', read: false },
        { id: 2, type: 'service_request', title: 'Yêu cầu phục vụ', message: 'Khách tại Bàn 12 yêu cầu thanh toán hóa đơn.', time: '5 phút trước', read: false },
        { id: 3, type: 'inventory_alert', title: 'Cảnh báo hết kho', message: 'Sữa tươi không đường sắp hết.', time: '1 giờ trước', read: false },
      ];

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 flex h-24 w-full items-center justify-between border-none bg-transparent px-6 sm:px-8 lg:px-10">
      <div className="flex items-center md:hidden">
        <button
          onClick={toggleSidebar}
          className="mr-6 text-gray-500 hover:text-[#6956e5] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#6956e5]"
        >
          <span className="sr-only">Mở thanh bên</span>
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      
      <div className="hidden md:flex flex-col items-start justify-center">
        {/* Placeholder for Page Title (can be passed via context or state if needed, but keeping it simple here) */}
      </div>
      
      <div className="flex items-center space-x-6 shrink-0 ml-auto">
        <button className="text-gray-400 hover:text-[#6956e5] transition-colors p-2 rounded-full cursor-pointer">
           <Search className="h-5 w-5" />
        </button>
        <button className="text-gray-400 hover:text-[#6956e5] transition-colors p-2 rounded-full cursor-pointer">
           <Mail className="h-5 w-5" />
        </button>
        
        <div className="relative" ref={notifRef}>
          <button 
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className={cn(
              "text-gray-400 hover:text-[#6956e5] transition-colors p-2 rounded-full cursor-pointer relative",
              isNotifOpen && "text-[#6956e5] bg-[#6956e5]/10"
            )}
          >
             <Bell className="h-5 w-5" />
             {unreadCount > 0 && (
               <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-500 border border-white" />
             )}
          </button>
          
          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden z-50">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h3 className="text-[15px] font-bold text-gray-900">Thông báo</h3>
                <span className="text-[12px] font-bold text-[#6956e5] bg-[#6956e5]/10 px-2.5 py-1 rounded-md">
                  {unreadCount} mới
                </span>
              </div>
              <div className="max-h-[60vh] overflow-y-auto no-scrollbar">
                {notifications.map((notif) => (
                  <div 
                    key={notif.id} 
                    className={cn(
                      "flex items-start p-5 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer",
                      !notif.read && "bg-[#6956e5]/[0.02]"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 rounded-full flex items-center justify-center mr-4 shrink-0",
                      notif.type === 'new_restaurant' || notif.type === 'info' ? 'bg-blue-50 text-blue-500' :
                      notif.type === 'subscription' ? 'bg-emerald-50 text-emerald-500' :
                      notif.type === 'new_order' || notif.type === 'order' ? 'bg-[#6956e5]/10 text-[#6956e5]' :
                      notif.type === 'service_request' ? 'bg-amber-50 text-amber-500' :
                      'bg-red-50 text-red-500' // inventory_alert, system_alert, alert
                    )}>
                      {notif.type === 'new_restaurant' && <Store className="h-5 w-5" />}
                      {notif.type === 'subscription' && <CreditCard className="h-5 w-5" />}
                      {notif.type === 'system_alert' || notif.type === 'alert' && <AlertTriangle className="h-5 w-5" />}
                      {notif.type === 'new_order' || notif.type === 'order' && <ShoppingBag className="h-5 w-5" />}
                      {notif.type === 'service_request' && <BellRing className="h-5 w-5" />}
                      {notif.type === 'inventory_alert' && <PackageOpen className="h-5 w-5" />}
                      {notif.type === 'info' && <Info className="h-5 w-5" />}
                    </div>
                    <div>
                      <h4 className={cn("text-[14px] mb-0.5", !notif.read ? "font-bold text-gray-900" : "font-medium text-gray-700")}>
                        {notif.title}
                      </h4>
                      <p className="text-[13px] text-gray-500 leading-snug line-clamp-2">{notif.message}</p>
                      <span className="text-[11px] font-bold text-gray-400 mt-2 block">{notif.time}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 border-t border-gray-100 text-center">
                <button 
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate('/notifications');
                  }}
                  className="text-[13px] font-bold text-gray-500 hover:text-[#6956e5] transition-colors"
                >
                  Xem tất cả
                </button>
              </div>
            </div>
          )}
        </div>
        
        {user && (
          <div className="flex items-center pl-4 ml-2 space-x-3">
            <span className="text-[14px] font-bold text-gray-800 hidden sm:block">
              {user.name}
            </span>
            <img
              className="h-10 w-10 rounded-full border border-gray-200 object-cover bg-white"
              src={user.avatar}
              alt={user.name}
            />
          </div>
        )}
      </div>
    </header>
  );
};

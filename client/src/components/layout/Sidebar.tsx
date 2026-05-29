import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import { NavItem } from '../../types/navigation';
import { 
  Building2, 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  Package, 
  Coffee, 
  UtensilsCrossed, 
  Archive, 
  Tag, 
  UserCircle,
  Layers,
  LogOut,
  Bell,
  ChefHat,
  MessageSquare,
  Shield,
  Grid,
  CheckSquare,
  Calendar
} from 'lucide-react';

const navItems: NavItem[] = [
  // Shared Routes

  // Super Admin Routes
  { title: 'Tổng quan', path: '/super-admin/overview', icon: LayoutDashboard, roles: ['SUPER_ADMIN'] },
  { title: 'Nhà hàng', path: '/super-admin/restaurants', icon: Building2, roles: ['SUPER_ADMIN'] },
  { title: 'Phê duyệt đối tác', path: '/super-admin/approvals', icon: CheckSquare, roles: ['SUPER_ADMIN'] },
  { title: 'Tài khoản', path: '/super-admin/accounts', icon: Users, roles: ['SUPER_ADMIN'] },
  { title: 'Doanh thu & Hoa hồng', path: '/super-admin/revenue', icon: DollarSign, roles: ['SUPER_ADMIN'] },
  { title: 'Gói dịch vụ', path: '/super-admin/plans', icon: Package, roles: ['SUPER_ADMIN'] },
  { title: 'Hỗ trợ kỹ thuật', path: '/super-admin/tickets', icon: MessageSquare, roles: ['SUPER_ADMIN'] },
  { title: 'Nhật ký bảo mật', path: '/super-admin/audit-logs', icon: Shield, roles: ['SUPER_ADMIN'] },

  // Restaurant Owner Routes
  { title: 'Tổng quan', path: '/owner/dashboard', icon: LayoutDashboard, roles: ['RESTAURANT_OWNER'] },
  { title: 'Thực đơn', path: '/owner/menu', icon: UtensilsCrossed, roles: ['RESTAURANT_OWNER'] },
  { title: 'Thực đơn tuần', path: '/owner/weekly-menu', icon: Calendar, roles: ['RESTAURANT_OWNER'] },
  { title: 'Combo', path: '/owner/combos', icon: Layers, roles: ['RESTAURANT_OWNER'] },
  { title: 'Quản lý bàn', path: '/owner/tables', icon: Grid, roles: ['RESTAURANT_OWNER'] },
  { title: 'Kho hàng', path: '/owner/inventory', icon: Archive, roles: ['RESTAURANT_OWNER'] },
  { title: 'Khuyến mãi', path: '/owner/promotions', icon: Tag, roles: ['RESTAURANT_OWNER'] },
  { title: 'Nhân viên', path: '/owner/staff', icon: Users, roles: ['RESTAURANT_OWNER'] },
  { title: 'Màn hình Bếp (KDS)', path: '/owner/kds', icon: ChefHat, roles: ['RESTAURANT_OWNER'] },
  { title: 'Cài đặt quán', path: '/owner/settings', icon: Building2, roles: ['RESTAURANT_OWNER'] },
  { title: 'Thông báo', path: '/notifications', icon: Bell, roles: ['SUPER_ADMIN', 'RESTAURANT_OWNER', 'STAFF'] },

  // Staff Routes
  { title: 'Đơn hàng POS', path: '/staff/orders', icon: Coffee, roles: ['STAFF'] },
  { title: 'Màn hình Bếp (KDS)', path: '/staff/kds', icon: ChefHat, roles: ['STAFF'] },
  { title: 'Tình trạng món', path: '/staff/item-status', icon: UtensilsCrossed, roles: ['STAFF'] },
  { title: 'Hồ sơ', path: '/staff/profile', icon: UserCircle, roles: ['STAFF'] },
];

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const allowedNavItems = navItems.filter(item => user?.role && item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 md:hidden" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#6956e5] text-white transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:w-64",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-24 items-center px-8 font-bold text-xl tracking-tight text-white mb-2 gap-3">
          <div className="text-[#fdb62b] bg-white/10 p-1.5 rounded-lg">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M12 2C7.8 2 4 5.2 4 10c0 4.1 3.5 7.6 7 11.5 0.5 0.6 1.5 0.6 2 0 3.5-3.9 7-7.4 7-11.5 0-4.8-3.8-8-8-8zm0 11c-1.7 0-3-1.3-3-3s1.3-3 3-3 3 1.3 3 3-1.3 3-3 3z" />
            </svg>
          </div>
          <span>QROrder</span>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-2 no-scrollbar">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => cn(
                  "group flex items-center px-4 py-3.5 my-1 text-[14px] font-semibold transition-all duration-200 rounded-xl relative",
                  isActive
                    ? "text-[#6956e5] bg-white shadow-sm"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                )}
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setIsOpen(false);
                  }
                }}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn(
                      "mr-4 h-[20px] w-[20px] flex-shrink-0 stroke-[2.5px] transition-colors",
                      isActive ? "text-[#6956e5]" : "text-white/70 group-hover:text-white"
                    )} />
                    {item.title}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
        
        <div className="p-6 mt-auto">
          <div className="bg-white/10 rounded-2xl p-5 text-center relative overflow-hidden mb-4">
            <div className="text-[14px] font-bold text-white mb-1">Dùng bản Premium</div>
            <div className="text-[11px] text-white/70 mb-3">Mở khóa tính năng!</div>
            <div className="bg-white text-[#6956e5] text-xs font-bold py-2 px-4 rounded-xl inline-block cursor-pointer hover:bg-gray-50 transition-colors">
              Nâng cấp
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full group flex items-center justify-center px-4 py-3 text-[14px] font-semibold transition-all duration-200 rounded-xl text-white/70 hover:text-white hover:bg-white/10"
          >
            <LogOut className="mr-3 h-[18px] w-[18px] flex-shrink-0 stroke-[2.5px]" />
            Đăng xuất
          </button>
        </div>
      </div>
    </>
  );
};

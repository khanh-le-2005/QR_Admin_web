import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Settings, Shield, User, Trash2 } from 'lucide-react';

const DEFAULT_ACCOUNTS = [
  { id: '1', name: 'Quản trị viên 1', email: 'admin1@qrorder.com', role: 'Super Admin', status: 'Hoạt động', lastLogin: '2 giờ trước' },
  { id: '2', name: 'Hỗ trợ kỹ thuật', email: 'support@qrorder.com', role: 'Support', status: 'Hoạt động', lastLogin: '1 ngày trước' },
  { id: '3', name: 'Kế toán trưởng', email: 'finance@qrorder.com', role: 'Accounting', status: 'Ngoại tuyến', lastLogin: '3 ngày trước' },
  { id: '4', name: 'Quản trị viên 2', email: 'admin2@qrorder.com', role: 'Super Admin', status: 'Khóa', lastLogin: 'Tuần trước' },
];

export const Accounts = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('qr-ordering-accounts');
    if (stored) {
      try {
        setAccounts(JSON.parse(stored));
      } catch (e) {
        setAccounts(DEFAULT_ACCOUNTS);
        localStorage.setItem('qr-ordering-accounts', JSON.stringify(DEFAULT_ACCOUNTS));
      }
    } else {
      setAccounts(DEFAULT_ACCOUNTS);
      localStorage.setItem('qr-ordering-accounts', JSON.stringify(DEFAULT_ACCOUNTS));
    }
  }, []);

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa tài khoản "${name}" không?`)) return;
    const updated = accounts.filter(item => item.id !== id);
    setAccounts(updated);
    localStorage.setItem('qr-ordering-accounts', JSON.stringify(updated));
  };

  const getFilteredAccounts = () => {
    return accounts.filter(item => {
      const matchesTab = activeTab === 'Tất cả' || item.role === activeTab;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            item.email.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  };

  const filteredAccounts = getFilteredAccounts();

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Tài khoản quản trị</h1>
        <p className="text-[15px] text-gray-500 font-medium">Quản lý và phân quyền {accounts.length} tài khoản nội bộ.</p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-2">
        <div className="flex space-x-8 border-b-0 border-gray-200">
          {['Tất cả', 'Super Admin', 'Support', 'Accounting'].map((tab) => {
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
              placeholder="Tìm theo email..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white border-none rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6956e5] shadow-sm w-64 text-gray-700 placeholder-gray-400"
            />
          </div>
          <button onClick={() => navigate('new')} className="bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm shadow-[#6956e5]/30 transition-colors cursor-pointer flex items-center">
            <Shield className="h-4 w-4 mr-2" />
            Cấp tài khoản
          </button>
        </div>
      </div>
      
      <div className="w-full relative rounded-2xl overflow-hidden mt-2">
        {/* Table Header */}
        <div className="grid grid-cols-[2.5fr_1.5fr_1.5fr_1.5fr_80px] gap-4 px-6 py-4 text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2 items-center">
           <div>Thông tin</div>
           <div>Quyền hạn</div>
           <div>Hoạt động cuối</div>
           <div>Trạng thái</div>
           <div className="text-right">Thao tác</div>
        </div>

        {/* Table Body */}
        <div className="space-y-3">
          {filteredAccounts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center flex flex-col items-center justify-center min-h-[200px]">
              <User className="h-10 w-10 text-gray-400 mb-3" />
              <p className="text-gray-500 font-semibold text-base">Không tìm thấy tài khoản quản trị nào</p>
              <p className="text-gray-400 text-sm mt-1">Hãy thử cấp một tài khoản mới hoặc đổi lại từ khóa tìm kiếm.</p>
            </div>
          ) : (
            filteredAccounts.map((account) => {
              return (
                <div 
                  key={account.id} 
                  className="grid grid-cols-[2.5fr_1.5fr_1.5fr_1.5fr_80px] gap-4 px-6 py-4 items-center rounded-2xl transition-all bg-white text-gray-600 hover:shadow-md border border-gray-100/50"
                >
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0 border border-blue-100">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[15px] font-bold text-gray-900">{account.name}</span>
                      <span className="text-[12px] font-medium text-gray-500 mt-0.5">{account.email}</span>
                    </div>
                  </div>

                  <div>
                     <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${
                       account.role === 'Super Admin' ? 'bg-purple-50 text-purple-600' : 'bg-gray-100 text-gray-600'
                     }`}>
                       {account.role}
                     </span>
                  </div>

                  <div className="text-[13px] font-medium text-gray-500">{account.lastLogin}</div>

                  <div className="flex items-center">
                    <div className="flex items-center space-x-2">
                      <span className={`h-2 w-2 rounded-full ${
                        account.status === 'Ngoại tuyến' ? 'bg-gray-400' :
                        account.status === 'Hoạt động' ? 'bg-emerald-500' :
                        'bg-red-500'
                      }`} />
                      <span className={`text-[13px] font-bold ${
                        account.status === 'Ngoại tuyến' ? 'text-gray-500' :
                        account.status === 'Hoạt động' ? 'text-emerald-500' :
                        'text-red-500'
                      }`}>
                        {account.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-end pr-2">
                     <button 
                        onClick={() => handleDelete(account.id, account.name)}
                        className="p-2 rounded-lg transition-colors bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-700 cursor-pointer"
                        title="Xóa tài khoản"
                     >
                        <Trash2 className="h-4 w-4" />
                     </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  );
};

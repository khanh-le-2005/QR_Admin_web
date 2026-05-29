import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Plus, PackageOpen, AlertTriangle } from 'lucide-react';

const DEFAULT_INVENTORY = [
  { id: 'INV-001', name: 'Cà phê hạt Robusta', category: 'Nguyên liệu chính', stock: 15, unit: 'kg', threshold: 5 },
  { id: 'INV-002', name: 'Sữa tươi không đường', category: 'Pha chế', stock: 2, unit: 'thùng', threshold: 3 },
  { id: 'INV-003', name: 'Cốc nhựa 500ml', category: 'Vật tư', stock: 500, unit: 'cái', threshold: 200 },
  { id: 'INV-004', name: 'Siro đường đen', category: 'Pha chế', stock: 0, unit: 'chai', threshold: 2 },
];

export const Inventory = () => {
  const [inventory, setInventory] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem('qr-ordering-inventory');
    if (stored) {
      try {
        setInventory(JSON.parse(stored));
      } catch (e) {
        setInventory(DEFAULT_INVENTORY);
        localStorage.setItem('qr-ordering-inventory', JSON.stringify(DEFAULT_INVENTORY));
      }
    } else {
      setInventory(DEFAULT_INVENTORY);
      localStorage.setItem('qr-ordering-inventory', JSON.stringify(DEFAULT_INVENTORY));
    }
  }, []);

  const getStatus = (item: any) => {
    if (item.stock === 0) return 'Hết hàng';
    if (item.stock <= item.threshold) return 'Sắp hết';
    return 'Còn hàng';
  };

  // Tính toán động các chỉ số
  const totalItems = inventory.length;
  const alertItemsCount = inventory.filter(item => item.stock <= item.threshold).length;

  // Lọc theo tab danh mục và ô tìm kiếm
  const filteredInventory = inventory.filter(item => {
    const matchesTab = activeTab === 'Tất cả' || item.category === activeTab;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex flex-col space-y-6 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Kho hàng</h1>
          <p className="text-[15px] text-gray-500 font-medium">Quản lý nguyên vật liệu và nhận cảnh báo tồn kho.</p>
        </div>

        <div className="flex items-center space-x-3">
          <button onClick={() => navigate('new-ingredient')} className="bg-white border text-gray-700 hover:bg-gray-50 border-gray-200 font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer flex items-center">
             Thêm nguyên liệu
          </button>
          <button onClick={() => navigate('import')} className="bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm shadow-[#6956e5]/30 transition-colors cursor-pointer flex items-center">
            <Plus className="h-4 w-4 mr-2" />
            Nhập kho
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100/50 flex items-center">
          <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 mr-4">
            <PackageOpen className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[13px] font-bold text-gray-500 mb-1">Tổng mặt hàng trong kho</div>
            <div className="text-[24px] font-bold text-gray-900 leading-none">{totalItems}</div>
          </div>
        </div>
        <div className="bg-amber-50 rounded-3xl p-6 shadow-sm border border-amber-100/50 flex items-center">
          <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-500 mr-4">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-[13px] font-bold text-amber-700 mb-1">Cảnh báo sắp hết / Đã hết</div>
            <div className="flex items-baseline space-x-2">
               <span className="text-[24px] font-bold text-amber-600 leading-none">{alertItemsCount}</span>
               <span className="text-[13px] font-medium text-amber-700">mặt hàng</span>
            </div>
          </div>
        </div>
        <div className="bg-emerald-50 rounded-3xl p-6 shadow-sm border border-emerald-100/50 flex items-center">
          <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-500 mr-4">
            <span className="font-bold text-lg">¥</span>
          </div>
          <div>
            <div className="text-[13px] font-bold text-emerald-700 mb-1">Chi phí nhập kho (tháng này)</div>
            <div className="text-[24px] font-bold text-emerald-600 leading-none">12,450,000₫</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-2">
        <div className="flex space-x-8 border-b-0 border-gray-200">
          {['Tất cả', 'Nguyên liệu chính', 'Pha chế', 'Vật tư'].map((tab) => {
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
              placeholder="Tìm kiếm mặt hàng..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white border-none rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6956e5] shadow-sm w-64 text-gray-700 placeholder-gray-400"
            />
          </div>
          <button className="bg-white p-2.5 rounded-xl shadow-sm hover:bg-gray-50 transition-colors text-gray-500 cursor-pointer">
            <Filter className="h-5 w-5" />
          </button>
        </div>
      </div>
      
      <div className="w-full relative rounded-2xl overflow-hidden mt-2">
        {/* Table Header */}
        <div className="grid grid-cols-[1fr_2.5fr_1.5fr_1fr_1.5fr] gap-4 px-6 py-4 text-[13px] font-bold text-gray-500 uppercase tracking-wider mb-2 items-center">
           <div>Mã SKU</div>
           <div>Tên mặt hàng</div>
           <div>Danh mục</div>
           <div className="text-right">Tồn kho</div>
           <div className="text-right">Trạng thái</div>
        </div>

        {/* Table Body */}
        <div className="space-y-3">
          {filteredInventory.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center flex flex-col items-center justify-center min-h-[200px]">
              <PackageOpen className="h-10 w-10 text-gray-400 mb-3" />
              <p className="text-gray-500 font-semibold text-base">Không tìm thấy mặt hàng nào</p>
              <p className="text-gray-400 text-sm mt-1">
                Hãy thử thay đổi danh mục lọc hoặc từ khóa tìm kiếm, hoặc thêm nguyên liệu mới.
              </p>
            </div>
          ) : (
            filteredInventory.map((item) => {
              const status = getStatus(item);
              return (
                <div 
                  key={item.id} 
                  className="grid grid-cols-[1fr_2.5fr_1.5fr_1fr_1.5fr] gap-4 px-6 py-5 items-center rounded-2xl transition-all bg-white text-gray-600 hover:shadow-md border border-gray-100/50"
                >
                  <div className="text-sm font-bold text-gray-500">{item.id}</div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="flex flex-col">
                      <span className="text-[15px] font-bold text-gray-900">{item.name}</span>
                      <span className="text-[12px] font-medium text-gray-500 mt-0.5">Cảnh báo khi dưới {item.threshold} {item.unit}</span>
                    </div>
                  </div>

                  <div className="text-[14px] font-medium text-gray-600">{item.category}</div>
                  
                  <div className="text-right">
                     <span className="text-[15px] font-bold text-gray-900">{item.stock}</span>
                     <span className="text-[13px] text-gray-500 ml-1">{item.unit}</span>
                  </div>

                  <div className="flex justify-end">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${
                      status === 'Hết hàng' ? 'bg-red-50 text-red-600 border border-red-100' :
                      status === 'Sắp hết' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                      'bg-emerald-50 text-emerald-600 border border-emerald-100'
                    }`}>
                      {status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};


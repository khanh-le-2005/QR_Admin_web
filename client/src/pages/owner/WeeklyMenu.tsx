import React, { useEffect, useState } from 'react';
import { weeklyMenuApi, WeeklyMenuData } from '../../api/weeklyMenu';
import { menuApi, MenuItemData, CategoryData } from '../../api/menu';
import { 
  Plus, 
  Trash2, 
  Edit, 
  AlertCircle, 
  RefreshCw, 
  Calendar, 
  Check, 
  Clock, 
  Search, 
  ChevronRight,
  Sparkles,
  Info,
  X
} from 'lucide-react';

export const WeeklyMenu = () => {
  const [weeklyMenus, setWeeklyMenus] = useState<WeeklyMenuData[]>([]);
  const [activeMenu, setActiveMenu] = useState<WeeklyMenuData | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<WeeklyMenuData | null>(null);
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'draft' | 'active'>('draft');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Search & Filter in Item Selector
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [menus, items, cats, active] = await Promise.all([
        weeklyMenuApi.getWeeklyMenus(),
        menuApi.getMenuItems(),
        menuApi.getCategories(),
        weeklyMenuApi.getActiveWeeklyMenu()
      ]);
      setWeeklyMenus(menus);
      setMenuItems(items);
      setCategories(cats);
      setActiveMenu(active);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Không thể tải dữ liệu thực đơn tuần. Vui lòng kiểm tra kết nối backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingMenu(null);
    setTitle('');
    
    // Default dates: start of next week (Monday) to end of next week (Sunday)
    const now = new Date();
    const nextMon = new Date(now);
    nextMon.setDate(now.getDate() + ((1 + 7 - now.getDay()) % 7 || 7));
    const nextSun = new Date(nextMon);
    nextSun.setDate(nextMon.getDate() + 6);
    
    setTitle(`Thực đơn tuần từ ${nextMon.toLocaleDateString('vi-VN')}`);
    setStartDate(nextMon.toISOString().split('T')[0]);
    setEndDate(nextSun.toISOString().split('T')[0]);
    setStatus('active');
    setSelectedItemIds([]);
    setSearchQuery('');
    setSelectedCategoryFilter('all');
    setIsModalOpen(true);
  };

  const openEditModal = (menu: WeeklyMenuData) => {
    setEditingMenu(menu);
    setTitle(menu.title);
    setStartDate(new Date(menu.startDate).toISOString().split('T')[0]);
    setEndDate(new Date(menu.endDate).toISOString().split('T')[0]);
    setStatus(menu.status);
    
    // Extract item IDs
    const itemIds = menu.menuItems.map(item => typeof item === 'object' ? item._id || item.id : item);
    setSelectedItemIds(itemIds);
    setSearchQuery('');
    setSelectedCategoryFilter('all');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa thực đơn tuần này?')) return;
    try {
      await weeklyMenuApi.deleteWeeklyMenu(id);
      setWeeklyMenus(prev => prev.filter(m => (m._id || m.id) !== id));
      if (activeMenu && (activeMenu._id === id || activeMenu.id === id)) {
        setActiveMenu(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Xóa thực đơn tuần thất bại');
    }
  };

  const toggleItemSelection = (id: string) => {
    setSelectedItemIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const filtered = getFilteredMenuItems().map(item => item._id || item.id || '');
    setSelectedItemIds(prev => {
      const unique = new Set([...prev, ...filtered]);
      return Array.from(unique);
    });
  };

  const deselectAllFiltered = () => {
    const filteredIds = getFilteredMenuItems().map(item => item._id || item.id || '');
    setSelectedItemIds(prev => prev.filter(id => !filteredIds.includes(id)));
  };

  const getFilteredMenuItems = () => {
    return menuItems.filter(item => {
      const itemId = item._id || item.id;
      if (!itemId) return false;

      // Filter by search query
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));

      // Filter by category
      const itemCat = item.category;
      const itemCatId = typeof itemCat === 'object' && itemCat ? (itemCat.id || itemCat._id) : itemCat;
      const matchesCategory = selectedCategoryFilter === 'all' || itemCatId === selectedCategoryFilter;

      return matchesSearch && matchesCategory;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) {
      alert('Vui lòng điền đầy đủ thông tin Tên tuần, Ngày bắt đầu và Ngày kết thúc.');
      return;
    }
    if (selectedItemIds.length === 0) {
      alert('Vui lòng chọn ít nhất một món ăn cho thực đơn tuần.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<WeeklyMenuData> = {
        title,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        status,
        menuItems: selectedItemIds
      };

      if (editingMenu) {
        const id = editingMenu._id || editingMenu.id || '';
        await weeklyMenuApi.updateWeeklyMenu(id, payload);
      } else {
        await weeklyMenuApi.createWeeklyMenu(payload);
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error || 'Có lỗi xảy ra khi lưu thực đơn tuần');
    } finally {
      setSubmitting(false);
    }
  };

  // Helper date buttons
  const setDateRangeThisWeek = () => {
    const now = new Date();
    const currentDay = now.getDay();
    const distanceToMon = currentDay === 0 ? -6 : 1 - currentDay;
    const mon = new Date(now);
    mon.setDate(now.getDate() + distanceToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);

    setStartDate(mon.toISOString().split('T')[0]);
    setEndDate(sun.toISOString().split('T')[0]);
    setTitle(`Thực đơn tuần này từ ${mon.toLocaleDateString('vi-VN')}`);
  };

  const setDateRangeNextWeek = () => {
    const now = new Date();
    const currentDay = now.getDay();
    const distanceToNextMon = currentDay === 0 ? 1 : 8 - currentDay;
    const nextMon = new Date(now);
    nextMon.setDate(now.getDate() + distanceToNextMon);
    const nextSun = new Date(nextMon);
    nextSun.setDate(nextMon.getDate() + 6);

    setStartDate(nextMon.toISOString().split('T')[0]);
    setEndDate(nextSun.toISOString().split('T')[0]);
    setTitle(`Thực đơn tuần tới từ ${nextMon.toLocaleDateString('vi-VN')}`);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Calendar className="h-6 w-6 text-indigo-600 stroke-[2.5px]" />
            Thực đơn tuần
          </h1>
          <p className="text-gray-500 text-sm">Lên lịch các món ăn được phép xuất bán theo từng khung thời gian tuần.</p>
        </div>
        <div className="mt-4 sm:ml-4 sm:mt-0 flex space-x-2">
          <button
            onClick={loadData}
            className="inline-flex items-center rounded-md bg-white border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-2" />
            Lên lịch tuần
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Active Week Highlight Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-700 rounded-2xl shadow-md p-6 text-white transition-all hover:shadow-lg">
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-12 -translate-y-6">
          <Sparkles className="w-64 h-64" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Thực đơn đang áp dụng hôm nay
            </span>
            {activeMenu ? (
              <>
                <h2 className="text-2xl font-bold">{activeMenu.title}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-indigo-100">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Từ: {formatDate(activeMenu.startDate)} - Đến: {formatDate(activeMenu.endDate)}
                  </span>
                  <span className="h-4 w-px bg-white/20 hidden sm:inline"></span>
                  <span>Đã chọn: {activeMenu.menuItems?.length || 0} món</span>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">Không có thực đơn nào đang hoạt động hôm nay</h2>
                <p className="text-sm text-indigo-100 max-w-lg">
                  Khi không có thực đơn tuần nào active trong khoảng ngày hôm nay, hệ thống khách hàng quét QR sẽ không thấy món ăn nào hoặc báo lỗi. Hãy lên lịch hoặc xuất bản một thực đơn tuần ngay!
                </p>
              </>
            )}
          </div>
          {activeMenu && (
            <button
              onClick={() => openEditModal(activeMenu)}
              className="flex-shrink-0 inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-md hover:bg-indigo-50 transition-all transform active:scale-95 cursor-pointer"
            >
              Xem & Sửa nhanh
            </button>
          )}
        </div>
      </div>

      {/* Main List Table */}
      {loading ? (
        <div className="flex justify-center items-center h-48 bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : weeklyMenus.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4 stroke-[1.5]" />
          <h3 className="text-lg font-bold text-gray-900 mb-1">Chưa có thực đơn tuần nào được lên lịch</h3>
          <p className="text-gray-500 text-sm max-w-sm mx-auto mb-6">
            Bắt đầu tạo các nhóm món ăn được phép bán theo tuần để quản lý thực đơn hiệu quả hơn.
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 cursor-pointer"
          >
            Lên lịch thực đơn tuần đầu tiên
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tên thực đơn tuần</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Ngày áp dụng</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Món mở bán</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {weeklyMenus.map(menu => {
                const id = menu._id || menu.id || '';
                const isActiveDate = new Date(menu.startDate) <= new Date() && new Date(menu.endDate) >= new Date();
                
                return (
                  <tr key={id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">{menu.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(menu.startDate)} - {formatDate(menu.endDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg text-xs">
                        {menu.menuItems?.length || 0} món
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          menu.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {menu.status === 'active' ? 'Đã kích hoạt' : 'Bản nháp'}
                        </span>
                        
                        {isActiveDate && menu.status === 'active' && (
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Đang chạy
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <button 
                        onClick={() => openEditModal(menu)}
                        className="text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer inline-flex items-center p-1"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(id)}
                        className="text-gray-500 hover:text-rose-600 transition-colors cursor-pointer inline-flex items-center p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* scheduling modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 transition-all">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-55">
              <h3 className="text-lg font-bold text-gray-900">
                {editingMenu ? 'Cập nhật Thực đơn Tuần' : 'Tạo mới Thực đơn Tuần'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col md:flex-row gap-6">
              {/* Form Settings */}
              <div className="md:w-1/3 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Tên thực đơn tuần</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="ví dụ: Thực đơn Tuần 1 - Tháng 4"
                    className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Ngày Bắt đầu</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Ngày Kết thúc</label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={setDateRangeThisWeek}
                    className="flex-1 text-xs py-1.5 px-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    Tuần này
                  </button>
                  <button
                    type="button"
                    onClick={setDateRangeNextWeek}
                    className="flex-1 text-xs py-1.5 px-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    Tuần tới
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Trạng thái xuất bản</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'draft' | 'active')}
                    className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="active">Kích hoạt bán (Active)</option>
                    <option value="draft">Bản nháp lưu trữ (Draft)</option>
                  </select>
                </div>

                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-800 font-bold text-sm">
                    <Info className="w-4 h-4 text-indigo-600" />
                    <span>Lưu ý Multi-tenant</span>
                  </div>
                  <p className="text-xs text-indigo-600 leading-relaxed">
                    Hệ thống sẽ chỉ cho phép bán những món đã tích chọn trong khoảng thời gian áp dụng của thực đơn này.
                  </p>
                </div>
              </div>

              {/* Item Selector Section */}
              <div className="flex-1 flex flex-col min-h-[400px] md:min-h-0 border border-gray-200 rounded-2xl overflow-hidden bg-gray-50">
                {/* Search & Filter Header */}
                <div className="p-4 bg-white border-b border-gray-200 space-y-3">
                  <div className="text-sm font-bold text-gray-700 flex justify-between items-center">
                    <span>Chọn món ăn áp dụng ({selectedItemIds.length} món đã chọn)</span>
                    <div className="space-x-2">
                      <button
                        type="button"
                        onClick={selectAllFiltered}
                        className="text-xs text-indigo-600 hover:underline font-bold"
                      >
                        Chọn hết kết quả
                      </button>
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={deselectAllFiltered}
                        className="text-xs text-rose-600 hover:underline font-bold"
                      >
                        Bỏ chọn kết quả
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm món ăn..."
                        className="w-full rounded-xl border border-gray-300 pl-10 pr-4 py-2 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <select
                      value={selectedCategoryFilter}
                      onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                      className="rounded-xl border border-gray-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    >
                      <option value="all">Tất cả danh mục</option>
                      {categories.map(c => (
                        <option key={c._id || c.id} value={c._id || c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Items List Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {getFilteredMenuItems().length === 0 ? (
                    <div className="text-center py-12 text-gray-500 text-sm">
                      Không tìm thấy món ăn nào khớp với điều kiện lọc.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {getFilteredMenuItems().map(item => {
                        const itemId = item._id || item.id || '';
                        const isChecked = selectedItemIds.includes(itemId);
                        const catObj = typeof item.category === 'object' ? (item.category as any) : null;
                        const itemCatId = catObj ? (catObj.id || catObj._id) : item.category;
                        const catName = catObj ? catObj.name : categories.find(c => (c.id || c._id) === itemCatId)?.name || 'Chưa phân loại';

                        return (
                          <div 
                            key={itemId}
                            onClick={() => toggleItemSelection(itemId)}
                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer select-none transition-all ${
                              isChecked
                                ? 'bg-indigo-50 border-indigo-300 shadow-sm shadow-indigo-600/5'
                                : 'bg-white border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all ${
                              isChecked
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-gray-300 bg-white'
                            }`}>
                              {isChecked && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-900 truncate">{item.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] bg-indigo-50/50 text-indigo-600 px-1.5 py-0.5 rounded font-medium">
                                  {catName}
                                </span>
                                <span className="text-[10px] font-bold text-gray-500">
                                  {item.price.toLocaleString('vi-VN')} đ
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </form>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end space-x-3 bg-gray-50">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-all disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting ? 'Đang lưu...' : 'Lưu lại'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

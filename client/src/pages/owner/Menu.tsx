import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { menuApi, MenuItemData, CategoryData } from '../../api/menu';
import { Plus, Trash2, Edit, AlertCircle, RefreshCw } from 'lucide-react';

export const Menu = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<MenuItemData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [menuData, catData] = await Promise.all([
        menuApi.getMenuItems(),
        menuApi.getCategories()
      ]);
      setItems(menuData);
      setCategories(catData);
    } catch (err: any) {
      console.error(err);
      setError('Không thể kết nối API. Vui lòng kiểm tra lại backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa món này?')) return;
    try {
      await menuApi.deleteMenuItem(id);
      setItems(prev => prev.filter(item => item._id !== id));
    } catch (err: any) {
      alert(err.message || 'Xóa món thất bại');
    }
  };

  const filteredItems = selectedCategory === 'all'
    ? items
    : items.filter(item => {
        // Handle if category is object or id string
        const catId = typeof item.category === 'object' ? (item.category as any)._id : item.category;
        return catId === selectedCategory;
      });

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Quản lý thực đơn</h1>
          <p className="text-gray-500 text-sm">Thêm, sửa, hoặc xóa các món ăn và danh mục của nhà hàng.</p>
        </div>
        <div className="mt-4 sm:ml-4 sm:mt-0 flex space-x-2">
          <button
            onClick={loadData}
            className="inline-flex items-center rounded-md bg-white border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigate('new')}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm món
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 pb-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/30'
              : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Tất cả ({items.length})
        </button>
        {categories.map(cat => {
          const catIdVal = cat.id || cat._id;
          const catCount = items.filter(item => {
            const itemCat = item.category;
            const itemCatId = typeof itemCat === 'object' && itemCat ? (itemCat.id || itemCat._id) : itemCat;
            return itemCatId === catIdVal;
          }).length;
          
          return (
            <button
              key={catIdVal}
              onClick={() => setSelectedCategory(catIdVal || 'all')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                selectedCategory === catIdVal
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/30'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {cat.name} ({catCount})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-48 bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <p className="text-gray-500 font-medium">Chưa có món ăn nào trong danh mục này.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tên món</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Danh mục</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Giá bán</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredItems.map(item => {
                const catObj = typeof item.category === 'object' ? (item.category as any) : null;
                const itemCatId = catObj ? (catObj.id || catObj._id) : item.category;
                const catName = catObj ? catObj.name : categories.find(c => (c.id || c._id) === itemCatId)?.name || 'Chưa phân loại';
                
                const itemId = item.id || item._id;
                return (
                  <tr key={itemId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm font-bold text-gray-900">{item.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {catName}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                      {item.price.toLocaleString('vi-VN')} VNĐ
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.isAvailable !== false
                          ? 'bg-green-50 text-green-700'
                          : 'bg-red-50 text-red-700'
                      }`}>
                        {item.isAvailable !== false ? 'Đang bán' : 'Hết hàng'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <button className="text-gray-500 hover:text-indigo-600 transition-colors cursor-pointer inline-flex items-center">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(itemId!)}
                        className="text-gray-500 hover:text-rose-600 transition-colors cursor-pointer inline-flex items-center"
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
    </div>
  );
};

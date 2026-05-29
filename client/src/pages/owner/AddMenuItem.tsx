import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, AlertCircle, Sparkles, Check, Plus, Trash2 } from 'lucide-react';
import { menuApi, CategoryData } from '../../api/menu';

export const AddMenuItem = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [suggestions, setSuggestions] = useState<Array<{ id: number; name: string }>>([]);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [searchingSuggestions, setSearchingSuggestions] = useState(false);

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryLoading, setNewCategoryLoading] = useState(false);
  const [newCategoryError, setNewCategoryError] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [options, setOptions] = useState<Array<{ name: string; priceExtra: number }>>([]);
  const [addons, setAddons] = useState<Array<{ name: string; priceExtra: number }>>([]);

  const addOptionRow = () => {
    setOptions(prev => [...prev, { name: '', priceExtra: 0 }]);
  };

  const removeOptionRow = (index: number) => {
    setOptions(prev => prev.filter((_, i) => i !== index));
  };

  const updateOptionRow = (index: number, field: 'name' | 'priceExtra', value: any) => {
    setOptions(prev => prev.map((opt, i) => {
      if (i === index) {
        return {
          ...opt,
          [field]: field === 'priceExtra' ? (value === '' ? 0 : Number(value)) : value
        };
      }
      return opt;
    }));
  };

  const addAddonRow = () => {
    setAddons(prev => [...prev, { name: '', priceExtra: 0 }]);
  };

  const removeAddonRow = (index: number) => {
    setAddons(prev => prev.filter((_, i) => i !== index));
  };

  const updateAddonRow = (index: number, field: 'name' | 'priceExtra', value: any) => {
    setAddons(prev => prev.map((add, i) => {
      if (i === index) {
        return {
          ...add,
          [field]: field === 'priceExtra' ? (value === '' ? 0 : Number(value)) : value
        };
      }
      return add;
    }));
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    setNewCategoryLoading(true);
    setNewCategoryError('');
    try {
      const newCat = await menuApi.createCategory({ name: newCategoryName.trim() });
      setCategories(prev => [...prev, newCat]);
      setCategory(newCat.id || newCat._id || '');
      setNewCategoryName('');
      setShowAddCategoryModal(false);
    } catch (err: any) {
      console.error(err);
      setNewCategoryError(err.response?.data?.error?.message || (typeof err.response?.data?.error === 'string' ? err.response.data.error : null) || err.message || 'Tạo danh mục thất bại.');
    } finally {
      setNewCategoryLoading(false);
    }
  };

  useEffect(() => {
    menuApi.getCategories()
      .then(data => {
        setCategories(data);
        if (data.length > 0) {
          setCategory(data[0].id || data[0]._id || '');
        }
      })
      .catch(err => {
        console.error(err);
        setError('Không tải được danh sách danh mục.');
      });
  }, []);

  // Debounced search for images based on name input
  useEffect(() => {
    if (!name.trim()) {
      setSuggestions([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchingSuggestions(true);
      try {
        const response = await menuApi.suggestImages(name);
        if (response && response.success && Array.isArray(response.data)) {
          setSuggestions(response.data);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error('Error fetching image suggestions:', err);
        setSuggestions([]);
      } finally {
        setSearchingSuggestions(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [name]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setSelectedImageId(null); // Clear selected suggested image because user chose a file
    }
  };

  const handleSelectSuggestion = (id: number) => {
    setSelectedImageId(id);
    setImageFile(null); // Clear manual file upload
    setImagePreview(`http://localhost:3000/api/images/${id}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) {
      setError('Vui lòng chọn danh mục.');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      // Send json text as "data" key as backend supports JSON.parse(req.body.data)
      const itemData = {
        name,
        price: Number(price),
        category,
        description,
        isAvailable: true,
        images: selectedImageId ? [String(selectedImageId)] : [],
        options: options.filter(o => o.name.trim() !== ''),
        addons: addons.filter(a => a.name.trim() !== '')
      };
      
      formData.append('data', JSON.stringify(itemData));
      if (imageFile) {
        // Backend expects 'images' key as array in menuRoutes
        formData.append('images', imageFile);
      }

      await menuApi.createMenuItem(formData);
      navigate('/owner/menu');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error?.message || (typeof err.response?.data?.error === 'string' ? err.response.data.error : null) || err.message || 'Thêm món ăn thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer text-gray-500 hover:text-gray-900 bg-white shadow-sm border border-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-[22px] font-bold text-gray-800 tracking-tight leading-none mb-1">Thêm món mới</h1>
          <p className="text-[13px] text-gray-500 font-medium">Bổ sung món ăn hoặc đồ uống mới vào thực đơn của bạn.</p>
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800 max-w-3xl">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-gray-100/50 p-6 sm:p-8 max-w-3xl">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Tên món</label>
              <input 
                type="text" 
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors bg-white font-medium text-gray-700" 
                placeholder="Ví dụ: Cà phê sữa đá" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required 
              />
            </div>
            
            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Giá bán (VNĐ)</label>
              <input 
                type="number" 
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors bg-white font-medium text-gray-700" 
                placeholder="0" 
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required 
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Danh mục</label>
              <div className="flex space-x-2">
                <select 
                  className="flex-1 border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors bg-white font-medium text-gray-600 cursor-pointer"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  <option value="" disabled>-- Chọn danh mục --</option>
                  {categories.map(cat => (
                    <option key={cat.id || cat._id} value={cat.id || cat._id}>{cat.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(true)}
                  className="px-3 py-2.5 text-sm font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                  title="Thêm danh mục mới"
                >
                  <Plus className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Hình ảnh món ăn</label>
              <div className="flex items-center space-x-6">
                <div className="h-24 w-24 rounded-lg bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <Upload className="h-6 w-6 text-gray-400" />
                  )}
                </div>
                <div>
                  <input 
                    type="file" 
                    id="menu-image" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  <label htmlFor="menu-image" className="px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg transition-colors cursor-pointer inline-block">
                    Chọn ảnh
                  </label>
                  <p className="text-[11px] text-gray-400 mt-1.5 font-medium">Hỗ trợ các định dạng PNG, JPG, JPEG kích thước nhỏ hơn 5MB</p>
                </div>
              </div>
            </div>

            {/* Gợi ý hình ảnh dựa trên tên món */}
            {name.trim() && (suggestions.length > 0 || searchingSuggestions) && (
              <div className="col-span-1 md:col-span-2 bg-slate-50/70 border border-slate-100 rounded-xl p-4 animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[12px] font-bold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
                    Gợi ý hình ảnh cho "{name}"
                  </span>
                  {searchingSuggestions && (
                    <span className="text-[11px] text-slate-400 font-medium animate-pulse">Đang tìm kiếm...</span>
                  )}
                </div>
                
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200">
                  {suggestions.map((suggestion) => {
                    const isSelected = selectedImageId === suggestion.id;
                    const imgUrl = `http://localhost:3000/api/images/${suggestion.id}`;
                    return (
                      <button
                        key={suggestion.id}
                        type="button"
                        onClick={() => handleSelectSuggestion(suggestion.id)}
                        className={`flex-shrink-0 group relative cursor-pointer text-left focus:outline-none transition-all duration-200 ${
                          isSelected 
                            ? 'ring-2 ring-indigo-600 ring-offset-2 scale-[0.96]' 
                            : 'hover:scale-[1.02]'
                        }`}
                      >
                        <div className="h-16 w-16 rounded-lg overflow-hidden border border-slate-200 bg-white relative shadow-sm">
                          <img 
                            src={imgUrl} 
                            alt={suggestion.name} 
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-indigo-600/10 flex items-center justify-center backdrop-blur-[1px]">
                              <div className="bg-indigo-600 text-white rounded-full p-0.5 shadow-sm">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="w-16 mt-1.5 text-center">
                          <p className="text-[9px] text-slate-500 font-bold truncate block" title={suggestion.name}>
                            {suggestion.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                  {!searchingSuggestions && suggestions.length === 0 && (
                    <span className="text-[11px] text-slate-400 font-medium py-1">Không tìm thấy hình ảnh phù hợp. Bạn có thể tự tải ảnh lên ở trên.</span>
                  )}
                </div>
              </div>
            )}

            {/* Tùy chọn (Options) */}
            <div className="col-span-1 md:col-span-2 border-t border-gray-100 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-gray-800">Tùy chọn nâng cao (Options)</h3>
                  <p className="text-[11px] text-gray-400 font-medium">Ví dụ: Size M, Size L, ít đường, nhiều đá...</p>
                </div>
                <button
                  type="button"
                  onClick={addOptionRow}
                  className="px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer flex items-center space-x-1"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  <span>Thêm tùy chọn</span>
                </button>
              </div>

              {options.length > 0 ? (
                <div className="space-y-3">
                  {options.map((option, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <input
                        type="text"
                        placeholder="Tên tùy chọn (VD: Size L)"
                        value={option.name}
                        onChange={(e) => updateOptionRow(index, 'name', e.target.value)}
                        className="flex-1 border-2 border-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-medium text-gray-700 bg-white"
                        required
                      />
                      <div className="relative w-40">
                        <input
                          type="number"
                          placeholder="Giá cộng thêm"
                          value={option.priceExtra || ''}
                          onChange={(e) => updateOptionRow(index, 'priceExtra', e.target.value)}
                          className="w-full border-2 border-gray-100 rounded-lg pl-3 pr-12 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-medium text-gray-700 bg-white"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">VNĐ</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeOptionRow(index)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-100 text-xs text-gray-400 font-semibold">
                  Chưa cấu hình tùy chọn nào cho món ăn này.
                </div>
              )}
            </div>

            {/* Món phụ / Topping (Add-ons) */}
            <div className="col-span-1 md:col-span-2 border-t border-gray-100 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-gray-800">Món phụ / Topping (Add-ons)</h3>
                  <p className="text-[11px] text-gray-400 font-medium">Khách có thể chọn nhiều món ăn kèm (Ví dụ: Trân châu, Trứng ốp la, Thạch dừa...)</p>
                </div>
                <button
                  type="button"
                  onClick={addAddonRow}
                  className="px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer flex items-center space-x-1"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  <span>Thêm topping/món phụ</span>
                </button>
              </div>

              {addons.length > 0 ? (
                <div className="space-y-3">
                  {addons.map((addon, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <input
                        type="text"
                        placeholder="Tên topping / món phụ (VD: Trân châu đen)"
                        value={addon.name}
                        onChange={(e) => updateAddonRow(index, 'name', e.target.value)}
                        className="flex-1 border-2 border-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-medium text-gray-700 bg-white"
                        required
                      />
                      <div className="relative w-40">
                        <input
                          type="number"
                          placeholder="Giá cộng thêm"
                          value={addon.priceExtra || ''}
                          onChange={(e) => updateAddonRow(index, 'priceExtra', e.target.value)}
                          className="w-full border-2 border-gray-100 rounded-lg pl-3 pr-12 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-medium text-gray-700 bg-white"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">VNĐ</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAddonRow(index)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-100 text-xs text-gray-400 font-semibold">
                  Chưa cấu hình món phụ / topping nào cho món ăn này.
                </div>
              )}
            </div>

            <div className="col-span-1 md:col-span-2 border-t border-gray-100 pt-6">
              <label className="block text-[13px] font-bold text-gray-700 mb-2">Mô tả món ăn</label>
              <textarea 
                rows={3} 
                className="w-full border-2 border-gray-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors bg-white font-medium text-gray-700" 
                placeholder="Nhập mô tả chi tiết về thành phần, hương vị..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-gray-100">
            <button type="button" onClick={() => navigate(-1)} className="px-5 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">Hủy</button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 text-[13px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-600/30 transition-colors cursor-pointer disabled:opacity-50">
              {loading ? 'Đang lưu...' : 'Lưu món'}
            </button>
          </div>
        </form>
      </div>

      {/* Modal thêm danh mục mới */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-md mx-4 animate-in scale-in duration-200">
            <h3 className="text-[17px] font-bold text-gray-900 mb-1">Thêm danh mục mới</h3>
            <p className="text-[12px] text-gray-400 font-semibold mb-4">Nhập tên danh mục để phân loại món ăn trong thực đơn.</p>
            
            {newCategoryError && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center space-x-2 text-amber-800 text-xs font-semibold mb-4">
                <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                <span>{newCategoryError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Tên danh mục</label>
                <input 
                  type="text" 
                  className="w-full border-2 border-gray-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors bg-white font-medium text-gray-700" 
                  placeholder="Ví dụ: Cà phê, Nước ép..." 
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  autoFocus
                  required 
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2.5">
                <button 
                  type="button" 
                  onClick={() => {
                    setShowAddCategoryModal(false);
                    setNewCategoryName('');
                    setNewCategoryError('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={newCategoryLoading}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {newCategoryLoading ? 'Đang tạo...' : 'Tạo danh mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

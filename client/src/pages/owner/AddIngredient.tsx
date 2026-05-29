import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, X } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  { id: 'Nguyên liệu chính', name: 'Nguyên liệu chính' },
  { id: 'Pha chế', name: 'Pha chế' },
  { id: 'Vật tư', name: 'Vật tư' }
];

export const AddIngredient = () => {
  const navigate = useNavigate();

  const [categories, setCategories] = useState<{ id: string; name: string; }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // State cho form nguyên liệu
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [threshold, setThreshold] = useState(5);

  useEffect(() => {
    const storedCats = localStorage.getItem('qr-ordering-ingredient-categories');
    if (storedCats) {
      try {
        setCategories(JSON.parse(storedCats));
      } catch (e) {
        setCategories(DEFAULT_CATEGORIES);
        localStorage.setItem('qr-ordering-ingredient-categories', JSON.stringify(DEFAULT_CATEGORIES));
      }
    } else {
      setCategories(DEFAULT_CATEGORIES);
      localStorage.setItem('qr-ordering-ingredient-categories', JSON.stringify(DEFAULT_CATEGORIES));
    }
  }, []);

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    const catName = newCategoryName.trim();
    const newCat = {
      id: catName,
      name: catName
    };
    
    // Kiểm tra trùng lặp
    if (categories.some(c => c.name.toLowerCase() === catName.toLowerCase())) {
      alert('Nhóm nguyên liệu này đã tồn tại!');
      return;
    }

    const updatedCats = [...categories, newCat];
    setCategories(updatedCats);
    localStorage.setItem('qr-ordering-ingredient-categories', JSON.stringify(updatedCats));
    setSelectedCategory(newCat.id);
    setIsAddingCategory(false);
    setNewCategoryName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !selectedCategory || !unit) {
      alert('Vui lòng điền đầy đủ các thông tin bắt buộc!');
      return;
    }

    // Đọc tồn kho hiện tại
    let currentInventory = [];
    const storedInv = localStorage.getItem('qr-ordering-inventory');
    if (storedInv) {
      try {
        currentInventory = JSON.parse(storedInv);
      } catch (err) {
        currentInventory = [];
      }
    }

    // Sinh mã SKU ngẫu nhiên không trùng lặp
    let newSku = '';
    let isUnique = false;
    while (!isUnique) {
      const randNum = Math.floor(100 + Math.random() * 900);
      newSku = `INV-${randNum}`;
      isUnique = !currentInventory.some((item: any) => item.id === newSku);
    }

    const newIngredient = {
      id: newSku,
      name: name.trim(),
      category: selectedCategory, // Đã đồng bộ ID với Name
      stock: 0, // Mặc định khi thêm mới tồn kho bằng 0
      unit: unit,
      threshold: Number(threshold)
    };

    const updatedInv = [newIngredient, ...currentInventory];
    localStorage.setItem('qr-ordering-inventory', JSON.stringify(updatedInv));

    alert('Thêm nguyên liệu mới thành công!');
    navigate(-1);
  };

  return (
    <div className="flex flex-col space-y-6 pb-10 max-w-4xl mx-auto">
      <div className="flex items-center space-x-4 mb-2">
        <button 
          type="button"
          onClick={() => navigate(-1)} 
          className="p-2 bg-white rounded-full hover:bg-gray-50 transition-colors shadow-sm text-gray-500 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Thêm nguyên liệu mới</h1>
          <p className="text-[15px] text-gray-500 font-medium">Tạo danh mục nguyên vật liệu để theo dõi số lượng tồn kho.</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100/50">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Tên nguyên liệu <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Thịt bò phi lê, Sữa tươi tiệt trùng..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[14px] font-bold text-gray-700">Nhóm nguyên liệu <span className="text-red-500">*</span></label>
                {!isAddingCategory && (
                  <button 
                    type="button" 
                    onClick={() => setIsAddingCategory(true)} 
                    className="text-[#6956e5] text-[12px] font-bold flex items-center hover:text-[#5948c5] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Thêm nhóm mới
                  </button>
                )}
              </div>
              
              {isAddingCategory ? (
                <div className="flex items-center space-x-2">
                  <input 
                    type="text" 
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Tên nhóm mới..."
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
                    autoFocus
                  />
                  <button 
                    type="button" 
                    onClick={handleAddCategory}
                    className="px-4 py-3 bg-[#6956e5] hover:bg-[#5948c5] text-white rounded-xl text-[13px] font-bold transition-colors cursor-pointer"
                  >
                    Lưu
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }}
                    className="p-3 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-xl transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <select 
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors appearance-none"
                    required
                  >
                    <option value="">-- Chọn nhóm --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                    <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                      <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Đơn vị tính <span className="text-red-500">*</span></label>
              <div className="relative">
                <select 
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors appearance-none"
                  required
                >
                  <option value="">-- Chọn đơn vị --</option>
                  <option value="kg">Cân nặng (kg)</option>
                  <option value="g">Cân nặng (g)</option>
                  <option value="lít">Thể tích (lít)</option>
                  <option value="ml">Thể tích (ml)</option>
                  <option value="thùng">Thùng / Hộp</option>
                  <option value="cái">Cái / Chiếc</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                  <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-bold text-gray-700">Hạn mức tối thiểu <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                placeholder="VD: 5"
                min="0"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6956e5]/50 focus:border-[#6956e5] text-gray-900 font-medium transition-colors"
                required
              />
              <p className="text-[12px] text-gray-500 mt-1">Hệ thống sẽ cảnh báo khi tồn kho nhỏ hơn số này.</p>
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <button 
              type="button"
              onClick={() => navigate(-1)} 
              className="mr-3 px-6 py-3 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button 
              type="submit"
              className="px-6 py-3 rounded-xl font-bold text-white bg-[#6956e5] hover:bg-[#5948c5] transition-colors shadow-sm shadow-[#6956e5]/30 flex items-center cursor-pointer"
            >
              <Save className="h-4 w-4 mr-2" />
              Lưu nguyên liệu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

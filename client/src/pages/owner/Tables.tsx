import React, { useState, useEffect } from 'react';
import { tableApi, TableData } from '../../api/table';
import { QRCodeCanvas } from 'qrcode.react';
import { 
  Plus, 
  Trash2, 
  Download, 
  Coffee, 
  Monitor, 
  Check, 
  X, 
  QrCode, 
  Info,
  Search,
  Filter
} from 'lucide-react';

export const Tables = () => {
  const [tables, setTables] = useState<TableData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'empty' | 'occupied'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'physical' | 'virtual'>('all');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTables = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await tableApi.getTables();
      setTables(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể lấy danh sách bàn. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleStatusToggle = async (id: string, currentStatus: 'empty' | 'occupied') => {
    const nextStatus = currentStatus === 'empty' ? 'occupied' : 'empty';
    try {
      await tableApi.updateTable(id, { status: nextStatus });
      setTables(prev => prev.map(t => (t.id === id || t._id === id) ? { ...t, status: nextStatus } : t));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Không thể cập nhật trạng thái bàn');
    }
  };

  const handleDeleteTable = async (id: string, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bàn "${name}" không?`)) return;
    try {
      await tableApi.deleteTable(id);
      setTables(prev => prev.filter(t => t.id !== id && t._id !== id));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Không thể xóa bàn');
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    if (!newTableName.trim()) {
      setModalError('Vui lòng nhập tên bàn!');
      return;
    }

    setSubmitting(true);
    try {
      const created = await tableApi.createTable({
        name: newTableName.trim(),
        isVirtual: false
      });
      setTables(prev => [...prev, created]);
      
      // Reset & close
      setNewTableName('');
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setModalError(err.response?.data?.error || 'Không thể tạo bàn mới');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadQRCode = (tableSlug: string, tableName: string) => {
    const canvas = document.getElementById(`qr-${tableSlug}`) as HTMLCanvasElement;
    if (!canvas) {
      alert("Không tìm thấy mã QR để tải về");
      return;
    }
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `QRCode-${tableName.replace(/\s+/g, "_")}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter Tables
  const filteredTables = tables.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    
    let matchesType = true;
    if (typeFilter === 'physical') matchesType = !t.isVirtual;
    if (typeFilter === 'virtual') matchesType = !!t.isVirtual;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  // Calculate statistics
  const totalTables = tables.length;
  const occupiedTables = tables.filter(t => t.status === 'occupied').length;
  const emptyTables = tables.filter(t => t.status === 'empty').length;
  const virtualTablesCount = tables.filter(t => t.isVirtual).length;

  return (
    <div className="flex flex-col space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Quản lý Bàn & Vùng ngồi</h1>
          <p className="text-[15px] text-gray-500 font-medium">Thiết lập bàn ăn, quản lý trạng thái chỗ ngồi và tải QR code để in dán.</p>
        </div>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-[#6956e5] hover:bg-[#5948c5] text-white font-bold text-[13px] px-5 py-2.5 rounded-xl shadow-sm shadow-[#6956e5]/30 transition-colors cursor-pointer flex items-center self-start"
        >
          <Plus className="h-4 w-4 mr-2" />
          Thêm bàn mới
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="h-12 w-12 rounded-xl bg-purple-50 text-[#6956e5] flex items-center justify-center shrink-0">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tổng số bàn</div>
            <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{totalTables}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bàn trống</div>
            <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{emptyTables}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <X className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bàn đang bận</div>
            <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{occupiedTables}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Monitor className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bàn ảo / Kiosk</div>
            <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{virtualTablesCount}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100/50 flex flex-col lg:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="w-full lg:w-96 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo tên bàn..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
          />
        </div>

        {/* Filter select inputs */}
        <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-3 self-start lg:self-center">
          
          <div className="flex items-center space-x-2">
            <span className="text-[12px] font-bold text-gray-400 uppercase">Trạng thái</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 bg-gray-50 border border-transparent rounded-lg text-xs font-bold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
            >
              <option value="all">Tất cả</option>
              <option value="empty">Bàn trống</option>
              <option value="occupied">Đang bận</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-[12px] font-bold text-gray-400 uppercase">Phân loại</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-3 py-2 bg-gray-50 border border-transparent rounded-lg text-xs font-bold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
            >
              <option value="all">Tất cả</option>
              <option value="physical">Bàn vật lý</option>
              <option value="virtual">Bàn ảo (Kiosk/Counter)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error / Loading State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm font-bold text-red-500 flex items-center">
          <Info className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100/50 flex flex-col justify-center items-center min-h-[300px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6956e5]" />
          <p className="text-gray-500 font-semibold text-sm mt-3">Đang tải danh sách bàn ăn...</p>
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100/50 flex flex-col justify-center items-center min-h-[300px]">
          <QrCode className="h-12 w-12 text-gray-300 mb-3" />
          <p className="text-gray-500 font-semibold text-base">Chưa có bàn nào</p>
          <p className="text-gray-400 text-sm mt-1">Vui lòng nhấp vào nút "Thêm bàn mới" ở góc trên bên phải để bắt đầu thiết lập.</p>
        </div>
      ) : (
        /* Tables Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredTables.map((table, idx) => {
            const qrUrl = `${window.location.origin}/customer/menu?table=${table.slug}`;
            const isOccupied = table.status === 'occupied';

            return (
              <div 
                key={table.id || table._id || table.slug || idx}
                className="bg-white rounded-3xl border border-gray-100/70 p-5 shadow-sm hover:shadow-md transition-all flex flex-col items-center relative overflow-hidden"
              >
                
                {/* Type Badge */}
                <span className={`absolute top-4 left-4 inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                  table.isVirtual 
                    ? 'bg-purple-50 text-purple-600' 
                    : 'bg-blue-50 text-blue-600'
                }`}>
                  {table.isVirtual ? 'Kiosk / Quầy' : 'Bàn Vật Lý'}
                </span>

                {/* Status Toggle Pin */}
                <button
                  onClick={() => handleStatusToggle((table.id || table._id)!, table.status!)}
                  className={`absolute top-4 right-4 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    isOccupied 
                      ? 'bg-amber-50 text-amber-500 hover:bg-amber-100' 
                      : 'bg-emerald-50 text-emerald-500 hover:bg-emerald-100'
                  }`}
                  title="Nhấn để đổi trạng thái"
                >
                  <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isOccupied ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  {isOccupied ? 'Có khách' : 'Bàn trống'}
                </button>

                {/* QR Code Canvas (Hidden from layout, used for download API) */}
                <div className="hidden">
                  <QRCodeCanvas
                    id={`qr-${table.slug}`}
                    value={qrUrl}
                    size={256}
                    level="H"
                    includeMargin={true}
                  />
                </div>

                {/* QR Render Preview */}
                <div className="mt-8 mb-4 p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-center shadow-inner">
                  <QRCodeCanvas
                    value={qrUrl}
                    size={110}
                    level="M"
                    includeMargin={false}
                  />
                </div>

                {/* Table details */}
                <h3 className="text-[17px] font-extrabold text-gray-900 text-center mb-1">{table.name}</h3>
                <p className="text-[11px] font-bold text-gray-400 tracking-wider mb-6 truncate max-w-full">
                  slug: /{table.slug}
                </p>

                {/* Card Actions */}
                <div className="w-full flex space-x-2 mt-auto border-t border-gray-100 pt-4">
                  <button
                    onClick={() => downloadQRCode(table.slug!, table.name)}
                    className="flex-1 py-2 px-3 bg-[#6956e5] hover:bg-[#5948c5] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center space-x-1.5 shadow-sm shadow-[#6956e5]/10"
                    title="Tải ảnh QR code để in"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải QR</span>
                  </button>
                  
                  <button
                    onClick={() => handleDeleteTable((table.id || table._id)!, table.name)}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-xl transition-colors cursor-pointer"
                    title="Xóa bàn"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Table Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-600 bg-opacity-50">
          <div className="bg-white rounded-3xl p-6 shadow-xl w-full max-w-md border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Tạo bàn ăn mới</h3>
            
            <form onSubmit={handleCreateTable} className="space-y-4">
              {modalError && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs font-bold text-red-500">
                  {modalError}
                </div>
              )}
              
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tên bàn / Ký hiệu</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Bàn 01, Kiosk 03..."
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
                  required
                />
              </div>


              <div className="flex space-x-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setNewTableName('');
                    setModalError('');
                  }}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-[#6956e5] hover:bg-[#5948c5] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Đang tạo...' : 'Xác nhận tạo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

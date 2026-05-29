import React, { useState, useEffect } from 'react';
import { Search, Filter, Shield, Terminal, AlertCircle } from 'lucide-react';
import { superAdminApi, AuditLogEntry } from '../../api/superAdmin';

export const AuditLog = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('Tất cả');
  const [selectedRole, setSelectedRole] = useState<string>('Tất cả');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      // Query with a large limit to allow rich sorting & filtering in frontend
      const data = await superAdminApi.getAuditLogs({ limit: 200 });
      setLogs(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể tải nhật ký hoạt động bảo mật từ backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const getLogType = (resource: string) => {
    switch (resource) {
      case 'MenuItem': return 'Giá cả';
      case 'Order':
      case 'Payment': return 'Đơn hàng';
      case 'Restaurant':
      case 'User': return 'Tài khoản';
      case 'SupportTicket': return 'Bảo mật';
      default: return 'Hệ thống';
    }
  };

  const getActionText = (log: AuditLogEntry) => {
    switch (log.action) {
      case 'CREATE_SUPPORT_TICKET':
        return `Tạo yêu cầu hỗ trợ mới: "${log.details?.title || ''}"`;
      case 'REPLY_SUPPORT_TICKET':
        return `Gửi phản hồi yêu cầu hỗ trợ (ID: ${log.resourceId})`;
      case 'UPDATE_SUPPORT_TICKET_STATUS':
        return `Cập nhật trạng thái yêu cầu hỗ trợ (ID: ${log.resourceId}) thành ${log.details?.status || ''}`;
      case 'CREATE_MENU_ITEM':
        return `Thêm món ăn mới: "${log.details?.name || ''}"`;
      case 'UPDATE_MENU_ITEM':
        return `Cập nhật thông tin món ăn: "${log.details?.name || ''}"`;
      case 'DELETE_MENU_ITEM':
        return `Xóa món ăn (ID: ${log.resourceId})`;
      case 'RENEW_SUBSCRIPTION':
        return `Gia hạn gói dịch vụ cho đối tác (ID: ${log.resourceId})`;
      case 'APPROVE_RESTAURANT':
        return `Phê duyệt hoạt động cho đối tác (ID: ${log.resourceId})`;
      case 'SUSPEND_RESTAURANT':
        return `Tạm ngưng hoạt động đối tác (ID: ${log.resourceId}). Lý do: ${log.details?.reason || 'Không rõ lý do'}`;
      default:
        return log.action;
    }
  };

  const getFilteredLogs = () => {
    return logs.filter(log => {
      const actionText = getActionText(log);
      const userName = log.userName || 'Hệ thống';
      const ip = log.ipAddress || 'System';
      const type = getLogType(log.resource);
      const role = log.userRole || 'SYSTEM';

      const matchesSearch = actionText.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            ip.includes(searchQuery);
      
      const matchesType = selectedType === 'Tất cả' || type === selectedType;
      const matchesRole = selectedRole === 'Tất cả' || role === selectedRole;
      
      return matchesSearch && matchesType && matchesRole;
    });
  };

  const filteredLogs = getFilteredLogs();

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'Giá cả': return 'bg-amber-50 text-amber-600 border border-amber-100';
      case 'Đơn hàng': return 'bg-blue-50 text-blue-600 border border-blue-100';
      case 'Tài khoản': return 'bg-purple-50 text-purple-600 border border-purple-100';
      case 'Hệ thống': return 'bg-gray-50 text-gray-600 border border-gray-100';
      case 'Bảo mật': return 'bg-red-50 text-red-600 border border-red-100';
      default: return 'bg-gray-50 text-gray-600';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'super_admin': return 'Chủ nền tảng';
      case 'admin': return 'Chủ nhà hàng';
      case 'staff': return 'Nhân viên';
      case 'SYSTEM': return 'Hệ thống';
      default: return role;
    }
  };

  const formatTimestamp = (createdAt: string) => {
    if (!createdAt) return 'N/A';
    const date = new Date(createdAt);
    return date.toLocaleString('vi-VN');
  };

  return (
    <div className="flex flex-col space-y-6">
      <div className="flex flex-col">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Nhật ký bảo mật (Audit Logs)</h1>
        <p className="text-[15px] text-gray-500 font-medium">Giám sát và kiểm tra lịch sử thao tác nhạy cảm của toàn bộ người dùng trên hệ thống.</p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Filter Controls Bar */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100/50 flex flex-col md:flex-row md:items-center gap-4">
        
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm hành động, IP, người dùng..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700 placeholder-gray-400"
          />
        </div>

        {/* Type Filter */}
        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-[13px] font-bold text-gray-400 uppercase tracking-wider">Mảng nghiệp vụ</span>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2.5 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
          >
            <option value="Tất cả">Tất cả mảng</option>
            <option value="Giá cả">Giá cả</option>
            <option value="Đơn hàng">Đơn hàng</option>
            <option value="Tài khoản">Tài khoản</option>
            <option value="Hệ thống">Hệ thống</option>
            <option value="Bảo mật">Bảo mật</option>
          </select>
        </div>

        {/* Role Filter */}
        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-[13px] font-bold text-gray-400 uppercase tracking-wider">Vai trò</span>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="px-4 py-2.5 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
          >
            <option value="Tất cả">Tất cả vai trò</option>
            <option value="super_admin">Chủ nền tảng</option>
            <option value="admin">Chủ nhà hàng</option>
            <option value="staff">Nhân viên</option>
            <option value="SYSTEM">Hệ thống</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100/50 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5 text-[#6956e5]" />
            <h3 className="text-base font-bold text-gray-900">Danh sách nhật ký hoạt động</h3>
          </div>
          <span className="text-xs font-bold text-gray-400 bg-gray-50 py-1 px-3 rounded-full">
            {filteredLogs.length} Dòng logs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 bg-gray-50/20">
                <th className="py-3.5 px-6">Thời gian</th>
                <th className="py-3.5 px-4">Địa chỉ IP</th>
                <th className="py-3.5 px-4">Người dùng</th>
                <th className="py-3.5 px-4">Phân loại</th>
                <th className="py-3.5 px-6">Thao tác/Hành động nhạy cảm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[13.5px] font-medium text-gray-600">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    Đang tải nhật ký...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    <Terminal className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                    Không tìm thấy hoạt động nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const type = getLogType(log.resource);
                  const role = log.userRole || 'SYSTEM';
                  return (
                    <tr key={log.id || log._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4.5 px-6 font-semibold text-gray-500 whitespace-nowrap">
                        {formatTimestamp(log.createdAt)}
                      </td>
                      <td className="py-4.5 px-4 font-bold text-gray-900 whitespace-nowrap">
                        {log.ipAddress || 'System'}
                      </td>
                      <td className="py-4.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-900">{log.userName || 'Hệ thống'}</span>
                          <span className="text-[11px] text-gray-400 mt-0.5">{getRoleLabel(role)}</span>
                        </div>
                      </td>
                      <td className="py-4.5 px-4 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${getTypeBadgeColor(type)}`}>
                          {type}
                        </span>
                      </td>
                      <td className="py-4.5 px-6 font-bold text-gray-800 leading-relaxed min-w-[320px]">
                        {getActionText(log)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="bg-gray-50/50 py-4 px-6 border-t border-gray-100 text-[12px] text-gray-400 font-medium flex justify-between items-center">
          <span>Hệ thống lưu trữ tự động tối đa 10,000 dòng logs thao tác nhạy cảm.</span>
          <span className="font-bold text-gray-500">Mã hóa SHA-256</span>
        </div>
      </div>
    </div>
  );
};

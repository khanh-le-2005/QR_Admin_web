import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userApi, UserData } from '../../api/user';
import { Plus, Trash2, Shield, User, RefreshCw, AlertCircle } from 'lucide-react';

export const Staff = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStaff = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userApi.getStaffList();
      if (data.success && Array.isArray(data.data)) {
        setUsers(data.data);
      }
    } catch (err: any) {
      console.error(err);
      setError('Không thể lấy danh sách nhân viên.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) return;
    try {
      await userApi.deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id && u._id !== id));
    } catch (err: any) {
      alert(err.message || 'Xóa nhân viên thất bại');
    }
  };

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Quản lý nhân sự</h1>
          <p className="text-gray-500 text-sm">Quản lý nhân viên nhà hàng và phân quyền truy cập hệ thống.</p>
        </div>
        <div className="mt-4 sm:ml-4 sm:mt-0 flex space-x-2">
          <button
            onClick={loadStaff}
            className="inline-flex items-center rounded-md bg-white border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigate('new')}
            className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-2" />
            Thêm nhân viên
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center space-x-3 text-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-48 bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : users.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <p className="text-gray-500 font-medium">Chưa có nhân viên nào.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Họ và tên</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Vai trò</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((u, idx) => (
                <tr key={u.id || u._id || idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div className="bg-indigo-50 p-2 rounded-full text-indigo-600">
                        <User className="h-4 w-4" />
                      </div>
                      <div className="text-sm font-bold text-gray-900">{u.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">
                    {u.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center space-x-1 rounded-md px-2.5 py-0.5 text-xs font-bold ${
                      u.role === 'admin' 
                        ? 'bg-purple-50 text-purple-700 border border-purple-100' 
                        : u.role === 'chef'
                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                        : u.role === 'customer'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : 'bg-blue-50 text-blue-700 border border-blue-100'
                    }`}>
                      <Shield className="h-3 w-3" />
                      <span>
                        {u.role === 'admin' ? 'Chủ quán (Admin)' : 
                         u.role === 'chef' ? 'Đầu bếp' : 
                         u.role === 'customer' ? 'Khách hàng (Customer)' : 
                         'Nhân viên (Staff)'}
                      </span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleDelete((u.id || u._id)!)}
                      className="text-gray-500 hover:text-rose-600 transition-colors cursor-pointer inline-flex items-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

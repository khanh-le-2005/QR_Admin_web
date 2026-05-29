import api from './index';

export interface WeeklyMenuData {
  _id?: string;
  id?: string;
  title: string;
  startDate: string;
  endDate: string;
  menuItems: string[] | any[];
  status: 'draft' | 'active';
  createdAt?: string;
  updatedAt?: string;
}

export const weeklyMenuApi = {
  // Lấy danh sách thực đơn tuần
  getWeeklyMenus: async () => {
    const response = await api.get('/weekly-menu');
    return response.data;
  },

  // Lấy chi tiết thực đơn tuần theo ID
  getWeeklyMenuById: async (id: string) => {
    const response = await api.get(`/weekly-menu/${id}`);
    return response.data;
  },

  // Tạo thực đơn tuần mới
  createWeeklyMenu: async (data: Partial<WeeklyMenuData>) => {
    const response = await api.post('/weekly-menu', data);
    return response.data;
  },

  // Cập nhật thực đơn tuần
  updateWeeklyMenu: async (id: string, data: Partial<WeeklyMenuData>) => {
    const response = await api.put(`/weekly-menu/${id}`, data);
    return response.data;
  },

  // Xóa thực đơn tuần
  deleteWeeklyMenu: async (id: string) => {
    const response = await api.delete(`/weekly-menu/${id}`);
    return response.data;
  },

  // Lấy thực đơn tuần hiện tại đang hoạt động
  getActiveWeeklyMenu: async () => {
    const response = await api.get('/weekly-menu/active');
    return response.data;
  },

  // Xuất bản nhanh thực đơn tuần từ danh sách ID món ăn
  publishWeekly: async (itemIds: string[]) => {
    const response = await api.patch('/menu/publish-weekly', { itemIds });
    return response.data;
  }
};

import api from './index';

export interface MenuItemData {
  _id?: string;
  id?: string;
  name: string;
  price: number;
  category: any;
  description?: string;
  isAvailable?: boolean;
}

export interface CategoryData {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
}

export const menuApi = {
  // Menu Items
  getMenuItems: async () => {
    const response = await api.get('/menu');
    return response.data;
  },

  getMenuItemById: async (id: string) => {
    const response = await api.get(`/menu/${id}`);
    return response.data;
  },

  createMenuItem: async (data: FormData | MenuItemData) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const response = await api.post('/menu', data, { headers });
    return response.data;
  },

  updateMenuItem: async (id: string, data: FormData | Partial<MenuItemData>) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const response = await api.put(`/menu/${id}`, data, { headers });
    return response.data;
  },

  deleteMenuItem: async (id: string) => {
    const response = await api.delete(`/menu/${id}`);
    return response.data;
  },

  publishWeekly: async () => {
    const response = await api.patch('/menu/publish-weekly');
    return response.data;
  },

  suggestImages: async (keyword: string) => {
    const response = await api.get<{ success: boolean; data: Array<{ id: number; name: string }> }>('/images/suggest', {
      params: { keyword }
    });
    return response.data;
  },

  // Categories
  getCategories: async () => {
    const response = await api.get('/categories');
    return response.data;
  },

  getCategoryById: async (id: string) => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
  },

  createCategory: async (data: FormData | CategoryData) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const response = await api.post('/categories', data, { headers });
    return response.data;
  },

  updateCategory: async (id: string, data: FormData | Partial<CategoryData>) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const response = await api.put(`/categories/${id}`, data, { headers });
    return response.data;
  },

  deleteCategory: async (id: string) => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  }
};

import api from './index';
import { RegisterParams } from './auth';

export interface UserData {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'chef' | 'customer' | string;
  password?: string;
}

export const userApi = {
  getAllUsers: async () => {
    const response = await api.get('/users');
    return response.data;
  },

  createUser: async (data: UserData) => {
    const response = await api.post('/users', data);
    return response.data;
  },

  updateUser: async (id: string, data: Partial<UserData>) => {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },

  deleteUser: async (id: string) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  getStaffList: async () => {
    const response = await api.get('/staff');
    return response.data;
  },

  createStaff: async (data: UserData) => {
    const response = await api.post('/staff', data);
    return response.data;
  }
};

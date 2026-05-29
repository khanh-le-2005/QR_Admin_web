import api from './index';

export interface LoginParams {
  email: string;
  password?: string;
}

export interface RegisterParams {
  email: string;
  password?: string;
  name: string;
  role?: 'admin' | 'staff' | 'chef';
}

export interface RegisterRestaurantParams {
  restaurantName: string;
  address?: string;
  phoneNumber?: string;
  email: string;
  password?: string;
  name: string;
}

export const authApi = {
  login: async (params: LoginParams) => {
    const response = await api.post('/auth/login', params);
    return response.data;
  },

  register: async (params: RegisterParams) => {
    const response = await api.post('/auth/register', params);
    return response.data;
  },

  registerRestaurant: async (params: RegisterRestaurantParams) => {
    const response = await api.post('/auth/register-restaurant', params);
    return response.data;
  },

  verifyEmail: async (email: string, code: string) => {
    const response = await api.post('/auth/verify-email', { email, code });
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  verifyForgotPassword: async (email: string, code: string) => {
    const response = await api.post('/auth/verify-forgot-password', { email, code });
    return response.data;
  },

  resetPassword: async (params: any) => {
    const response = await api.post('/auth/reset-password', params);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  }
};

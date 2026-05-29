import api from './index';

export interface DbNotification {
  id: string;
  _id?: string;
  restaurantId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  target: 'staff' | 'kitchen' | 'all';
  orderId?: any;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export const notificationApi = {
  getNotifications: async (params?: { target?: string; isRead?: boolean }) => {
    const response = await api.get<{ success: boolean; data: DbNotification[] }>('/notifications', { params });
    return response.data.data;
  },

  markAsRead: async (notificationIds?: string[]) => {
    const response = await api.put<{ success: boolean; message: string }>('/notifications/mark-read', { notificationIds });
    return response.data;
  },

  clearNotifications: async (onlyRead?: boolean) => {
    const response = await api.delete<{ success: boolean; message: string }>('/notifications', {
      params: { onlyRead }
    });
    return response.data;
  }
};

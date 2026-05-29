import api from './index';

export interface OrderItemStatusUpdate {
  status: 'pending' | 'cooking' | 'ready' | 'served' | 'cancelled';
}

export const orderApi = {
  getOrders: async () => {
    const response = await api.get('/orders');
    return response.data;
  },

  getOrderById: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  updateOrder: async (id: string, data: any) => {
    const response = await api.put(`/orders/${id}`, data);
    return response.data;
  },

  completeOrder: async (id: string) => {
    const response = await api.post(`/orders/${id}/complete`);
    return response.data;
  },

  approveAllItems: async (sessionId: string) => {
    const response = await api.put(`/orders/${sessionId}/approve-all`);
    return response.data;
  },

  updateItemStatus: async (sessionId: string, itemId: string, status: 'pending' | 'cooking' | 'ready' | 'served' | 'cancelled') => {
    const response = await api.put(`/orders/${sessionId}/item/${itemId}/status`, { status });
    return response.data;
  },

  adminUpdateItemQuantity: async (sessionId: string, itemId: string, quantity: number) => {
    const response = await api.put(`/orders/${sessionId}/item/${itemId}/admin-quantity`, { quantity });
    return response.data;
  },

  deleteOrder: async (id: string) => {
    const response = await api.delete(`/orders/${id}`);
    return response.data;
  },

  getHistory: async () => {
    const response = await api.get('/orders/history/all');
    return response.data;
  },

  getKitchenOrders: async () => {
    const response = await api.get('/orders/kitchen/active');
    return response.data;
  }
};

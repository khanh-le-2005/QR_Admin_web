import api from './index';

export interface RestaurantData {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  logo?: string;
  address: string;
  phone?: string;
  email?: string;
  status: 'active' | 'inactive' | 'pending';
  subscriptionPlan: 'trial' | 'basic' | 'premium';
  subscriptionStatus: 'active' | 'expired';
  expiredAt?: string;
}

export interface GlobalStats {
  restaurants: {
    active: number;
    pending: number;
    inactive: number;
    total: number;
  };
  orders: {
    totalCount: number;
    totalRevenue: number;
  };
  saasRevenue: number;
}

export interface SupportTicketReply {
  senderId: string;
  senderName: string;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  _id?: string;
  title: string;
  description: string;
  imageUrl?: string;
  status: 'pending' | 'in_progress' | 'completed';
  category: 'billing' | 'technical' | 'bug' | 'other';
  priority: 'low' | 'medium' | 'high';
  restaurantId: {
    id: string;
    _id?: string;
    name: string;
  } | any;
  userId: {
    id: string;
    _id?: string;
    name: string;
    email: string;
    role: string;
  } | any;
  replies: SupportTicketReply[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  _id?: string;
  restaurantId?: string;
  userId?: string;
  userName?: string;
  userRole?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface SubscriptionPaymentData {
  id: string;
  _id?: string;
  restaurantId: {
    id: string;
    _id?: string;
    name: string;
  } | any;
  amount: number;
  plan: 'basic' | 'premium';
  durationMonths: number;
  paymentMethod: string;
  transactionId?: string;
  notes?: string;
  createdAt: string;
}

export const superAdminApi = {
  // Restaurants
  getRestaurants: async (params?: { status?: string; subscriptionPlan?: string }) => {
    const response = await api.get<{ success: boolean; data: RestaurantData[] }>('/super-admin/restaurants', { params });
    return response.data.data;
  },

  approveRestaurant: async (id: string) => {
    const response = await api.put<{ success: boolean; data: RestaurantData }>(`/super-admin/restaurants/${id}/approve`);
    return response.data.data;
  },

  suspendRestaurant: async (id: string, reason?: string) => {
    const response = await api.put<{ success: boolean; data: RestaurantData }>(`/super-admin/restaurants/${id}/suspend`, { reason });
    return response.data.data;
  },

  renewSubscription: async (id: string, data: { plan: 'basic' | 'premium'; durationMonths: number; amount: number; paymentMethod?: string; transactionId?: string; notes?: string }) => {
    const response = await api.post<{ success: boolean; data: any }>(`/super-admin/restaurants/${id}/subscription`, data);
    return response.data.data;
  },

  getStats: async () => {
    const response = await api.get<{ success: boolean; data: GlobalStats }>('/super-admin/stats');
    return response.data.data;
  },

  // Subscription Payments
  getPayments: async () => {
    const response = await api.get<{ success: boolean; data: SubscriptionPaymentData[] }>('/super-admin/payments');
    return response.data.data;
  },

  // Support Tickets
  getTickets: async (params?: { status?: string; category?: string }) => {
    const response = await api.get<{ success: boolean; data: SupportTicket[] }>('/support-tickets', { params });
    return response.data.data;
  },

  replyTicket: async (id: string, message: string, status?: string) => {
    const response = await api.post<{ success: boolean; data: any }>(`/support-tickets/${id}/reply`, { message, status });
    return response.data.data;
  },

  updateTicketStatus: async (id: string, status: 'pending' | 'in_progress' | 'completed') => {
    const response = await api.put<{ success: boolean; data: any }>(`/support-tickets/${id}/status`, { status });
    return response.data.data;
  },

  // Audit Logs
  getAuditLogs: async (params?: { page?: number; limit?: number; userId?: string; action?: string; resource?: string }) => {
    const response = await api.get<{ success: boolean; data: AuditLogEntry[]; pagination: any }>('/audit-logs', { params });
    return response.data.data;
  }
};

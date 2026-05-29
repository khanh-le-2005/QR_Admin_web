import api from './index';

export interface DashboardStats {
  revenue: number;
  orderCount: number;
  activeTables: number;
  pendingOrders: number;
  dailyRevenue: { name: string; value: number }[];
  topItems: { name: string; sales: number; trend: string }[];
  monthlyRevenue: { name: string; value: number }[];
  categoryData: { name: string; value: number }[];
  orderTypeData: { name: string; value: number }[];
  paymentMethodData: { name: string; value: number }[];
  averageOrderValue: number;
  averageServiceTime: number;
  returnRate: number;
}

export const statsApi = {
  getStats: async (): Promise<DashboardStats> => {
    const response = await api.get('/stats');
    return response.data;
  },
};

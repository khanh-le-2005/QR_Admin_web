import api from './index';

export interface TableData {
  id?: string;
  _id?: string;
  name: string;
  slug?: string;
  status?: 'empty' | 'occupied';
  isVirtual?: boolean;
}

export const tableApi = {
  getTables: async () => {
    const response = await api.get('/tables');
    return response.data;
  },
  
  createTable: async (data: TableData) => {
    const response = await api.post('/tables', data);
    return response.data;
  },
  
  updateTable: async (id: string, data: Partial<TableData>) => {
    const response = await api.put(`/tables/${id}`, data);
    return response.data;
  },
  
  deleteTable: async (id: string) => {
    const response = await api.delete(`/tables/${id}`);
    return response.data;
  }
};

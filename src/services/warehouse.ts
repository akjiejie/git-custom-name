import api from './api'
import type { Warehouse } from '@/types'

export const warehouseApi = {
  getAll: () => api.get<Warehouse[]>('/warehouses'),

  getByType: (type: string) => api.get<Warehouse[]>(`/warehouses/type/${type}`),

  getById: (id: number) => api.get<Warehouse>(`/warehouses/${id}`),

  create: (warehouse: Omit<Warehouse, 'id' | 'createdAt' | 'updatedAt'>) =>
    api.post<Warehouse>('/warehouses', warehouse),

  update: (id: number, warehouse: Omit<Warehouse, 'id' | 'createdAt' | 'updatedAt'>) =>
    api.put<Warehouse>(`/warehouses/${id}`, warehouse),

  delete: (id: number) => api.delete(`/warehouses/${id}`),
}

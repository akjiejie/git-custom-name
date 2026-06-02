import api from './api'
import type { Supplier } from '../types'

export const supplierApi = {
  getSuppliers: () => api.get<Supplier[]>('/suppliers'),
  getSupplier: (id: number) => api.get<Supplier>(`/suppliers/${id}`),
  createSupplier: (data: Partial<Supplier>) => api.post<Supplier>('/suppliers', data),
  updateSupplier: (id: number, data: Partial<Supplier>) => api.put<Supplier>(`/suppliers/${id}`, data),
  deleteSupplier: (id: number) => api.delete(`/suppliers/${id}`),
  searchSuppliers: (keyword: string) => api.get<Supplier[]>(`/suppliers/search?keyword=${keyword}`),
}

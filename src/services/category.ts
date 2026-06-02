import api from './api'
import type { MaterialCategory } from '../types'

export const categoryApi = {
  getCategories: () => api.get<MaterialCategory[]>('/categories'),
  getCategory: (id: number) => api.get<MaterialCategory>(`/categories/${id}`),
  createCategory: (data: Partial<MaterialCategory>) => api.post<MaterialCategory>('/categories', data),
  updateCategory: (id: number, data: Partial<MaterialCategory>) => api.put<MaterialCategory>(`/categories/${id}`, data),
  deleteCategory: (id: number) => api.delete(`/categories/${id}`),
  getCategoryTree: () => api.get<MaterialCategory[]>('/categories/tree'),
  searchCategories: (keyword: string) => api.get<MaterialCategory[]>(`/categories/search?keyword=${keyword}`),
}

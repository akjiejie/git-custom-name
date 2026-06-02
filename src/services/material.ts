import api from './api'
import type { Material } from '../types'

export const materialApi = {
  getMaterials: () => api.get<Material[]>('/materials'),
  getMaterial: (id: number) => api.get<Material>(`/materials/${id}`),
  createMaterial: (data: Partial<Material>) => api.post<Material>('/materials', data),
  updateMaterial: (id: number, data: Partial<Material>) => api.put<Material>(`/materials/${id}`, data),
  deleteMaterial: (id: number) => api.delete(`/materials/${id}`),
  searchMaterials: (keyword: string) => api.get<Material[]>(`/materials/search?keyword=${keyword}`),
  uploadPhoto: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<string>('/materials/upload-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
}

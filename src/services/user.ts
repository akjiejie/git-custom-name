import api from './api'
import type { User } from '../types'

export const userApi = {
  getUsers: () => api.get<User[]>('/users'),
  getUser: (id: number) => api.get<User>(`/users/${id}`),
  createUser: (data: Partial<User>) => api.post<User>('/users', data),
  updateUser: (id: number, data: Partial<User>) => api.put<User>(`/users/${id}`, data),
  deleteUser: (id: number) => api.delete(`/users/${id}`),
  changePassword: (id: number, oldPassword: string, newPassword: string) =>
    api.post(`/users/${id}/change-password`, { oldPassword, newPassword }),
  resetPassword: (id: number) => api.post(`/users/${id}/reset-password`),
  searchUsers: (keyword: string) => api.get<User[]>(`/users/search?keyword=${keyword}`),
  updateUserStatus: (id: number, status: 'ACTIVE' | 'INACTIVE') =>
    api.put(`/users/${id}/status`, { status }),
}

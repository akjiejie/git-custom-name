import api from './api'
import type { InboundRecord } from '../types'

interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export const inboundApi = {
  getInboundRecords: () => api.get<ApiResponse<InboundRecord[]>>('/inbound'),
  getInboundRecord: (id: number) => api.get<ApiResponse<InboundRecord>>(`/inbound/${id}`),
  createInboundRecord: (data: Partial<InboundRecord>) => api.post<ApiResponse<InboundRecord>>('/inbound', data),
  updateInboundRecord: (id: number, data: Partial<InboundRecord>) => api.put<ApiResponse<InboundRecord>>(`/inbound/${id}`, data),
  deleteInboundRecord: (id: number) => api.delete<ApiResponse<void>>(`/inbound/${id}`),
  approveInbound: (id: number) => api.post<ApiResponse<InboundRecord>>(`/inbound/${id}/approve`),
  rejectInbound: (id: number) => api.post<ApiResponse<InboundRecord>>(`/inbound/${id}/reject`),
}

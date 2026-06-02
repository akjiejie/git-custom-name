import api from './api'
import type { OutboundRecord } from '../types'

export const outboundApi = {
  getOutboundRecords: () => api.get<OutboundRecord[]>('/outbound'),
  getOutboundRecord: (id: number) => api.get<OutboundRecord>(`/outbound/${id}`),
  createOutboundRecord: (data: Partial<OutboundRecord>) => api.post<OutboundRecord>('/outbound', data),
  updateOutboundRecord: (id: number, data: Partial<OutboundRecord>) => api.put<OutboundRecord>(`/outbound/${id}`, data),
  deleteOutboundRecord: (id: number) => api.delete(`/outbound/${id}`),
  approveOutbound: (id: number) => api.post(`/outbound/${id}/approve`),
  rejectOutbound: (id: number) => api.post(`/outbound/${id}/reject`),
}

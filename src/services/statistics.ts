import api from './api'
import type { Statistics } from '../types'

export const statisticsApi = {
  getStatistics: () => api.get<Statistics>('/statistics'),
  getInboundTrend: (days: number = 30) => api.get(`/statistics/inbound-trend?days=${days}`),
  getOutboundTrend: (days: number = 30) => api.get(`/statistics/outbound-trend?days=${days}`),
  getMaterialDistribution: () => api.get('/statistics/material-distribution'),
  getSupplierRanking: () => api.get('/statistics/supplier-ranking'),
}

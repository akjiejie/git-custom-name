import api from './api'

export interface OperationLog {
  id: number
  userId: number
  username: string
  module: string
  action: string
  targetType: string
  targetId: number
  targetName: string
  details: string
  previousData: string
  newData: string
  ipAddress: string
  userAgent: string
  result: string
  errorMessage: string
  createdAt: string
}

export interface OperationLogPage {
  content: OperationLog[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export const operationLogApi = {
  getLogs: (params?: {
    module?: string
    action?: string
    username?: string
    startDate?: string
    endDate?: string
    page?: number
    size?: number
  }) => {
    const searchParams = new URLSearchParams()
    if (params?.module) searchParams.append('module', params.module)
    if (params?.action) searchParams.append('action', params.action)
    if (params?.username) searchParams.append('username', params.username)
    if (params?.startDate) searchParams.append('startDate', params.startDate)
    if (params?.endDate) searchParams.append('endDate', params.endDate)
    if (params?.page !== undefined) searchParams.append('page', String(params.page))
    if (params?.size !== undefined) searchParams.append('size', String(params.size))

    return api.get<OperationLogPage>(`/operation-logs?${searchParams.toString()}`)
  },

  getLogById: (id: number) => api.get<OperationLog>(`/operation-logs/${id}`),

  rollbackLog: (id: number) => api.post(`/operation-logs/${id}/rollback`),

  getRecentLogs: (limit?: number) => {
    const searchParams = new URLSearchParams()
    if (limit !== undefined) searchParams.append('limit', String(limit))
    return api.get<OperationLog[]>(`/operation-logs/recent?${searchParams.toString()}`)
  },
}

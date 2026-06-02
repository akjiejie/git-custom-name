import api from './api'

interface Notification {
  id: number
  senderId: number
  receiverId: number
  title: string
  content: string
  type: string
  status: string
  readAt: string | null
  createdAt: string
  updatedAt: string
}

interface CreateNotificationRequest {
  receiverId: number
  title: string
  content: string
  type: string
}

const notificationService = {
  createNotification: async (notification: CreateNotificationRequest) => {
    const response = await api.post('/notifications', notification)
    return response.data
  },

  getSentNotifications: async () => {
    const response = await api.get('/notifications/sent')
    return response.data
  },

  getReceivedNotifications: async () => {
    const response = await api.get('/notifications/received')
    return response.data
  },

  getUnreadNotifications: async () => {
    const response = await api.get('/notifications/unread')
    return response.data
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread/count')
    return response.data
  },

  markAsRead: async (id: number) => {
    const response = await api.put(`/notifications/${id}/read`)
    return response.data
  },

  deleteNotification: async (id: number) => {
    const response = await api.delete(`/notifications/${id}`)
    return response.data
  },
}

export default notificationService
export type { Notification, CreateNotificationRequest }
import api from './api'

export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),

  register: (userData: any) =>
    api.post('/auth/register', userData),

  logout: () =>
    api.post('/auth/logout'),

  getUserInfo: () =>
    api.get('/auth/me'),

  refreshToken: () =>
    api.post('/auth/refresh'),
}
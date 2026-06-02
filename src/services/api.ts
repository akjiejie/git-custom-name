import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    console.log('API Request - Token:', token ? token.substring(0, 20) + '...' : 'null')
    console.log('API Request - URL:', config.url)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('API Request Error:', error)
    return Promise.reject(error)
  },
)

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response)

    // 如果是 blob 类型的响应，直接返回
    if (response.config.responseType === 'blob') {
      return response
    }

    const responseData = response.data

    if (responseData && typeof responseData === 'object' && 'code' in responseData) {
      if (responseData.code === 200) {
        return response
      } else {
        return Promise.reject(new Error(responseData.message || '请求失败'))
      }
    }

    return response
  },
  (error) => {
    console.error('API Error:', error)
    console.error('API Error Response:', error.response)

    // 特别处理 403 权限不足错误
    if (error.response?.status === 403) {
      const errorMessage = error.response.data?.message || '权限不足，无法执行此操作'
      return Promise.reject(new Error(errorMessage))
    }

    return Promise.reject(error)
  },
)

export default api

export const demandPredictionApi = {
  getPredictions: () => api.get('/demand-prediction'),
}

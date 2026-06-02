import { defineStore } from 'pinia'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '../services/auth'
import api from '../services/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<any>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const permissions = ref<string[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const router = useRouter()

  // 自动登出相关
  let logoutTimer: number | null = null
  const INACTIVITY_TIMEOUT = 30 * 60 * 1000 // 30分钟

  const isAuthenticated = computed(() => !!token.value)

  // 检查用户是否有管理权限
  const isManager = computed(() => {
    return user.value?.role === 'MANAGER' || user.value?.role === 'ADMIN'
  })

  // 检查用户是否有权限
  const hasPermission = (permissionCode: string) => {
    // 管理员拥有所有权限
    if (user.value?.role === 'ADMIN') {
      return true
    }
    return permissions.value.includes(permissionCode)
  }

  const loadUserPermissions = async () => {
    if (!user.value?.id) return
    try {
      const response = await api.get(`/user-permissions/user/${user.value.id}`)
      const userPermissions = response.data.data
      // 提取权限代码
      const permissionCodes = userPermissions
        .map((up: any) => up.permission?.code)
        .filter((code: any) => code)
      permissions.value = permissionCodes
      localStorage.setItem('permissions', JSON.stringify(permissionCodes))
    } catch (error) {
      console.error('加载用户权限失败:', error)
      permissions.value = []
    }
  }

  const login = async (username: string, password: string) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await authApi.login(username, password)
      const response = apiResponse.data.data

      token.value = response.token
      user.value = response.user
      localStorage.setItem('token', response.token)
      localStorage.setItem('user', JSON.stringify(response.user))

      // 加载用户权限
      await loadUserPermissions()

      // 登录成功后启动自动登出定时器
      startLogoutTimer()

      return response
    } catch (err: any) {
      // 处理401错误，显示友好的提示信息
      if (err.response?.status === 401) {
        error.value = '密码错误，请重新输入'
      } else {
        error.value = err.response?.data?.message || '登录失败'
      }
      throw new Error(error.value)
    } finally {
      loading.value = false
    }
  }

  const register = async (userData: any) => {
    loading.value = true
    error.value = null
    try {
      const response = await authApi.register(userData)
      return response.data.data
    } catch (err: any) {
      // 处理注册错误，显示友好的提示信息
      const errorMessage = err.response?.data?.message || '注册失败'

      // 检查错误信息中是否包含特定关键词，返回更友好的提示
      if (errorMessage.includes('邮箱') || errorMessage.includes('email')) {
        error.value = '该邮箱已被注册'
      } else if (errorMessage.includes('用户名') || errorMessage.includes('username')) {
        error.value = '该用户名已被注册'
      } else {
        error.value = errorMessage
      }

      throw new Error(error.value)
    } finally {
      loading.value = false
    }
  }

  // 重置自动登出定时器
  const resetLogoutTimer = () => {
    if (logoutTimer) {
      clearTimeout(logoutTimer)
    }

    logoutTimer = window.setTimeout(() => {
      logout()
      // 可以在这里添加一个提示，告知用户因长时间无操作已自动登出
      alert('因长时间无操作，您已被自动登出')
    }, INACTIVITY_TIMEOUT)
  }

  // 启动自动登出定时器
  const startLogoutTimer = () => {
    resetLogoutTimer()

    // 监听用户操作，重置定时器
    const resetTimerOnActivity = () => resetLogoutTimer()

    window.addEventListener('mousemove', resetTimerOnActivity)
    window.addEventListener('keydown', resetTimerOnActivity)
    window.addEventListener('click', resetTimerOnActivity)
    window.addEventListener('scroll', resetTimerOnActivity)

    // 存储监听器引用，以便后续清除
    return resetTimerOnActivity
  }

  // 清除自动登出定时器
  const clearLogoutTimer = () => {
    if (logoutTimer) {
      clearTimeout(logoutTimer)
      logoutTimer = null
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    clearLogoutTimer()
    // 跳转到登录页面
    router.push('/login')
  }

  const checkAuth = () => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    const storedPermissions = localStorage.getItem('permissions')
    if (storedToken && storedUser && storedUser !== 'undefined') {
      token.value = storedToken
      try {
        user.value = JSON.parse(storedUser)
        // 加载存储的权限
        if (storedPermissions) {
          permissions.value = JSON.parse(storedPermissions)
        }
        // 如果用户已登录，启动自动登出定时器
        startLogoutTimer()
      } catch (e) {
        console.error('解析用户信息失败:', e)
        user.value = null
        permissions.value = []
        localStorage.removeItem('user')
        localStorage.removeItem('permissions')
      }
    }
  }

  const getUserInfo = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await authApi.getUserInfo()
      user.value = apiResponse.data.data
      localStorage.setItem('user', JSON.stringify(apiResponse.data.data))

      // 加载用户权限
      await loadUserPermissions()

      return apiResponse.data.data
    } catch (err: any) {
      error.value = err.response?.data?.message || '获取用户信息失败'
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    token,
    permissions,
    loading,
    error,
    isAuthenticated,
    isManager,
    hasPermission,
    login,
    register,
    logout,
    checkAuth,
    getUserInfo,
    loadUserPermissions,
    startLogoutTimer,
    clearLogoutTimer,
  }
})

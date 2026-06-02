import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '../types'
import { userApi } from '../services/user'

export const useUserStore = defineStore('user', () => {
  const users = ref<User[]>([])
  const currentUser = ref<User | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const totalUsers = computed(() => users.value.length)
  const activeUsers = computed(() => users.value.filter((u) => u.status === 'active'))
  const adminUsers = computed(() => users.value.filter((u) => u.role === 'admin'))

  const fetchUsers = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await userApi.getUsers()
      users.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取用户列表失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const fetchCurrentUser = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await userApi.getUser(1)
      currentUser.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取当前用户信息失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const addUser = async (user: Partial<User>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await userApi.createUser(user)
      const newUser = apiResponse.data.data
      users.value.push(newUser)
      return newUser
    } catch (err) {
      error.value = '添加用户失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateUser = async (id: number, user: Partial<User>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await userApi.updateUser(id, user)
      const updatedUser = apiResponse.data.data
      const index = users.value.findIndex((u) => u.id === id)
      if (index !== -1) {
        users.value[index] = updatedUser
      }
      if (currentUser.value?.id === id) {
        currentUser.value = updatedUser
      }
      return updatedUser
    } catch (err) {
      error.value = '更新用户失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteUser = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await userApi.deleteUser(id)
      users.value = users.value.filter((u) => u.id !== id)
    } catch (err) {
      error.value = '删除用户失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const searchUsers = async (keyword: string) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await userApi.searchUsers(keyword)
      users.value = apiResponse.data.data
    } catch (err) {
      error.value = '搜索用户失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const changePassword = async (id: number, oldPassword: string, newPassword: string) => {
    loading.value = true
    error.value = null
    try {
      await userApi.changePassword(id, oldPassword, newPassword)
    } catch (err) {
      error.value = '修改密码失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const resetPassword = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await userApi.resetPassword(id)
    } catch (err) {
      error.value = '重置密码失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateUserStatus = async (id: number, status: 'ACTIVE' | 'INACTIVE') => {
    loading.value = true
    error.value = null
    try {
      await userApi.updateUserStatus(id, status)
      const user = users.value.find((u) => u.id === id)
      if (user) {
        user.status = status
      }
    } catch (err) {
      error.value = '更新用户状态失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const getUserById = (id: number) => {
    return users.value.find((u) => u.id === id)
  }

  const getUsersByRole = (role: string) => {
    return users.value.filter((u) => u.role === role)
  }

  return {
    users,
    currentUser,
    loading,
    error,
    totalUsers,
    activeUsers,
    adminUsers,
    fetchUsers,
    fetchCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    searchUsers,
    changePassword,
    resetPassword,
    updateUserStatus,
    getUserById,
    getUsersByRole,
  }
})

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { MaterialCategory } from '../types'
import { categoryApi } from '../services/category'

export const useCategoryStore = defineStore('category', () => {
  const categories = ref<MaterialCategory[]>([])
  const categoryTree = ref<MaterialCategory[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const totalCategories = computed(() => categories.value.length)
  const activeCategories = computed(() => categories.value.filter((c) => c.status === 'ACTIVE'))

  const fetchCategories = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await categoryApi.getCategories()
      categories.value = apiResponse.data.data
    } catch (err: any) {
      error.value = '获取分类列表失败'
      console.error('获取分类数据失败:', err)
    } finally {
      loading.value = false
    }
  }

  const fetchCategoryTree = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await categoryApi.getCategoryTree()
      categoryTree.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取分类树失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const addCategory = async (category: Partial<MaterialCategory>) => {
    loading.value = true
    error.value = null
    try {
      console.log('准备新增分类，发送的数据:', category)
      const apiResponse = await categoryApi.createCategory(category)
      console.log('新增分类响应:', apiResponse)
      const newCategory = apiResponse.data.data
      categories.value.push(newCategory)
      return newCategory
    } catch (err: any) {
      error.value = '添加分类失败'
      console.error('添加分类失败:', err)
      console.error('错误详情:', err.response?.data)
      console.error('错误状态:', err.response?.status)
      console.error('错误消息:', err.message)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateCategory = async (id: number, category: Partial<MaterialCategory>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await categoryApi.updateCategory(id, category)
      const updatedCategory = apiResponse.data.data
      const index = categories.value.findIndex((c) => c.id === id)
      if (index !== -1) {
        categories.value[index] = updatedCategory
      }
      return updatedCategory
    } catch (err) {
      error.value = '更新分类失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteCategory = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await categoryApi.deleteCategory(id)
      categories.value = categories.value.filter((c) => c.id !== id)
    } catch (err) {
      error.value = '删除分类失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const searchCategories = async (keyword: string) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await categoryApi.searchCategories(keyword)
      categories.value = apiResponse.data.data
    } catch (err) {
      error.value = '搜索分类失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const getCategoryById = (id: number) => {
    return categories.value.find((c) => c.id === id)
  }

  const getChildrenCategories = (parentId: number) => {
    return categories.value.filter((c) => c.parentId === parentId)
  }

  return {
    categories,
    categoryTree,
    loading,
    error,
    totalCategories,
    activeCategories,
    fetchCategories,
    fetchCategoryTree,
    addCategory,
    updateCategory,
    deleteCategory,
    searchCategories,
    getCategoryById,
    getChildrenCategories,
  }
})

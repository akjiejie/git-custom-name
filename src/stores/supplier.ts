import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Supplier } from '../types'
import { supplierApi } from '../services/supplier'

export const useSupplierStore = defineStore('supplier', () => {
  const suppliers = ref<Supplier[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchSuppliers = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await supplierApi.getSuppliers()
      // 处理不同格式的响应
      suppliers.value = apiResponse.data?.data || apiResponse.data || []
    } catch (err: any) {
      error.value = '获取供应商列表失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const addSupplier = async (supplier: Partial<Supplier>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await supplierApi.createSupplier(supplier)
      // 处理不同格式的响应
      const newSupplier = apiResponse.data?.data || apiResponse.data
      suppliers.value.push(newSupplier)
      return newSupplier
    } catch (err) {
      error.value = '添加供应商失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateSupplier = async (id: number, supplier: Partial<Supplier>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await supplierApi.updateSupplier(id, supplier)
      // 处理不同格式的响应
      const updatedSupplier = apiResponse.data?.data || apiResponse.data
      const index = suppliers.value.findIndex((s) => s.id === id)
      if (index !== -1) {
        suppliers.value[index] = updatedSupplier
      }
      return updatedSupplier
    } catch (err) {
      error.value = '更新供应商失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteSupplier = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await supplierApi.deleteSupplier(id)
      suppliers.value = suppliers.value.filter((s) => s.id !== id)
    } catch (err) {
      error.value = '删除供应商失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const searchSuppliers = async (keyword: string) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await supplierApi.searchSuppliers(keyword)
      // 处理不同格式的响应
      suppliers.value = apiResponse.data?.data || apiResponse.data || []
    } catch (err) {
      error.value = '搜索供应商失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  return {
    suppliers,
    loading,
    error,
    fetchSuppliers,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    searchSuppliers,
  }
})

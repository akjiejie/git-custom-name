import { defineStore } from 'pinia'
import { ref } from 'vue'
import { warehouseApi } from '@/services/warehouse'
import type { Warehouse } from '@/types'

export const useWarehouseStore = defineStore('warehouse', () => {
  const warehouses = ref<Warehouse[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchWarehouses = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await warehouseApi.getAll()
      warehouses.value = apiResponse.data.data
    } catch (err: any) {
      error.value = err.message || '获取库房信息失败'
      console.error('Failed to fetch warehouses:', err)
    } finally {
      loading.value = false
    }
  }

  const createWarehouse = async (warehouse: Omit<Warehouse, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const apiResponse = await warehouseApi.create(warehouse)
      warehouses.value.push(apiResponse.data.data)
      return apiResponse.data.data
    } catch (err: any) {
      error.value = err.message || '创建库房信息失败'
      throw err
    }
  }

  const updateWarehouse = async (id: number, warehouse: Omit<Warehouse, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const apiResponse = await warehouseApi.update(id, warehouse)
      const index = warehouses.value.findIndex(w => w.id === id)
      if (index !== -1) {
        warehouses.value[index] = apiResponse.data.data
      }
      return apiResponse.data.data
    } catch (err: any) {
      error.value = err.message || '更新库房信息失败'
      throw err
    }
  }

  const deleteWarehouse = async (id: number) => {
    try {
      await warehouseApi.delete(id)
      warehouses.value = warehouses.value.filter(w => w.id !== id)
    } catch (err: any) {
      error.value = err.message || '删除库房信息失败'
      throw err
    }
  }

  return {
    warehouses,
    loading,
    error,
    fetchWarehouses,
    createWarehouse,
    updateWarehouse,
    deleteWarehouse,
  }
})

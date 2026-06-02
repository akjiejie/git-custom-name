import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Inventory } from '../types'
import { inventoryApi } from '../services/inventory'

export const useInventoryStore = defineStore('inventory', () => {
  const inventory = ref<Inventory[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchInventory = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inventoryApi.getInventory()
      inventory.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取库存信息失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const updateLocation = async (id: number, location: string) => {
    loading.value = true
    error.value = null
    try {
      await inventoryApi.updateInventoryLocation(id, location)
      const item = inventory.value.find((i) => i.id === id)
      if (item) {
        item.location = location
      }
    } catch (err) {
      error.value = '更新库存位置失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateWarehouse = async (id: number, warehouseId: number, warehouseName: string) => {
    loading.value = true
    error.value = null
    try {
      await inventoryApi.updateInventoryWarehouse(id, warehouseId, warehouseName)
      const item = inventory.value.find((i) => i.id === id)
      if (item) {
        item.warehouseId = warehouseId
        item.warehouseName = warehouseName
        item.location = warehouseName
      }
    } catch (err) {
      error.value = '更新库存库房失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const getLowStockItems = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inventoryApi.getLowStockItems()
      inventory.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取低库存物品失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  return {
    inventory,
    loading,
    error,
    fetchInventory,
    updateLocation,
    updateWarehouse,
    getLowStockItems,
  }
})

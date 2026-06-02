import api from './api'
import type { Inventory } from '../types'

export const inventoryApi = {
  getInventory: () => api.get<Inventory[]>('/inventory'),
  getInventoryItem: (id: number) => api.get<Inventory>(`/inventory/${id}`),
  updateInventoryLocation: (id: number, location: string) => api.put(`/inventory/${id}/location`, { location }),
  updateInventoryWarehouse: (id: number, warehouseId: number, warehouseName: string) => 
    api.put(`/inventory/${id}/warehouse`, { warehouseId, warehouseName }),
  getLowStockItems: () => api.get<Inventory[]>('/inventory/low-stock'),
  getInventoryByMaterial: (materialId: number) => api.get<Inventory>(`/inventory/material/${materialId}`),
}

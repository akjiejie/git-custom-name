export interface MaterialCategory {
  id: number
  code: string
  name: string
  description?: string
  parentId?: number
  level: number
  sortOrder: number
  status: 'ACTIVE' | 'INACTIVE'
  createdAt: string
  updatedAt: string
}

export interface Material {
  id: number
  code: string
  name: string
  categoryId: number
  categoryName?: string
  childCategoryId?: number
  specification: string
  unit: string
  price: number
  supplierId: number
  supplierName?: string
  minStock: number
  description?: string
  photo?: string
  createdAt: string
  updatedAt: string
}

export interface InboundRecord {
  id: number
  inboundOrderNo: string
  materialId: number
  materialName: string
  materialCode?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  supplierId: number
  supplierName: string
  warehouseId?: number
  warehouseName?: string
  batchNumber: string
  inboundDate: string
  operator: string
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
  remark?: string
}

export interface OutboundRecord {
  id: number
  outboundOrderNo: string
  materialId: number
  materialName: string
  materialCode?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  recipient: string
  warehouseId?: number
  warehouseName?: string
  batchNumber: string
  outboundDate: string
  operator: string
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
  remark?: string
}

export interface Inventory {
  id: number
  materialId: number
  materialName?: string
  materialCode?: string
  quantity: number
  unit: string
  location: string
  warehouseId?: number
  warehouseName?: string
  lastInboundDate: string
  lastOutboundDate: string
}

export interface Supplier {
  id: number
  code: string
  name: string
  contact: string
  phone: string
  email: string
  address: string
  status: 'ACTIVE' | 'INACTIVE'
  rating: number
  createdAt: string
  updatedAt: string
}

export interface User {
  id: number
  username: string
  password?: string
  name: string
  email: string
  phone: string
  role: 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'VIEWER'
  department: string
  status: 'ACTIVE' | 'INACTIVE'
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface Statistics {
  totalMaterials: number
  totalInventory: number
  totalSuppliers: number
  monthlyInbound: number
  monthlyOutbound: number
  lowStockMaterials: number
}

export interface Warehouse {
  id: number
  name: string
  type: 'STORAGE' | 'STACK'
  area?: number
  bearingWeight?: number
  remark?: string
  createdAt: string
  updatedAt: string
}

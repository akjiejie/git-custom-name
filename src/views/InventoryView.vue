<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useInventoryStore } from '@/stores/inventory'
import { useMaterialStore } from '@/stores/material'
import { useWarehouseStore } from '@/stores/warehouse'
import type { Inventory } from '@/types'
import type { Material } from '@/types'
import type { Warehouse } from '@/types'

const inventoryStore = useInventoryStore()
const materialStore = useMaterialStore()
const warehouseStore = useWarehouseStore()
const dialog = ref(false)
const dialogLocation = ref(false)
const dialogWarehouse = ref(false)
const search = ref('')
const headers = ref([
  { title: '库存ID', key: 'id', align: 'start' },
  { title: '物料编码', key: 'materialCode', align: 'start' },
  { title: '物料名称', key: 'materialName', align: 'start' },
  { title: '数量', key: 'quantity', align: 'start' },
  { title: '单位', key: 'unit', align: 'start' },
  { title: '存放库房', key: 'warehouseName', align: 'start' },
  { title: '最后入库日期', key: 'lastInboundDate', align: 'start' },
  { title: '最后出库日期', key: 'lastOutboundDate', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const warehouseHeaders = ref([
  { title: '库房ID', key: 'id', align: 'start' },
  { title: '库房名称', key: 'name', align: 'start' },
  { title: '类型', key: 'type', align: 'start' },
  { title: '面积(㎡)', key: 'area', align: 'start' },
  { title: '承重(吨)', key: 'bearingWeight', align: 'start' },
  { title: '备注', key: 'remark', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const selectedItem = ref<Inventory | null>(null)
const selectedWarehouseIds = ref<number[]>([])

const warehouseForm = ref<Partial<Warehouse>>({
  name: '',
  type: 'STORAGE',
  area: undefined,
  bearingWeight: undefined,
  remark: '',
})

const isEditingWarehouse = ref(false)
const editingWarehouseId = ref<number | null>(null)

const loadData = async () => {
  await inventoryStore.fetchInventory()
  await materialStore.fetchMaterials()
  await warehouseStore.fetchWarehouses()
}

onMounted(async () => {
  await loadData()
})

onActivated(async () => {
  await loadData()
})

const showLocationDialog = (item: Inventory) => {
  selectedItem.value = item
  selectedWarehouseIds.value = []
  if (item.warehouseName) {
    const warehouseNames = item.warehouseName.split('，').map((name) => name.trim())
    for (const name of warehouseNames) {
      const warehouse = warehouseStore.warehouses.find((w) => w.name === name)
      if (warehouse) {
        selectedWarehouseIds.value.push(warehouse.id)
      }
    }
  }
  dialogLocation.value = true
}

const updateLocation = async () => {
  if (selectedItem.value) {
    const selectedWarehouses = warehouseStore.warehouses.filter((w) =>
      selectedWarehouseIds.value.includes(w.id),
    )
    const warehouseNames = selectedWarehouses.map((w) => w.name).join('，')
    const warehouseId = selectedWarehouses.length > 0 ? selectedWarehouses[0].id : undefined

    await inventoryStore.updateWarehouse(selectedItem.value.id, warehouseId, warehouseNames)

    dialogLocation.value = false
    selectedItem.value = null
    selectedWarehouseIds.value = []
  }
}

const closeLocationDialog = () => {
  dialogLocation.value = false
  selectedItem.value = null
  selectedWarehouseIds.value = []
}

const openWarehouseDialog = async () => {
  await warehouseStore.fetchWarehouses()
  dialogWarehouse.value = true
}

const closeWarehouseDialog = () => {
  dialogWarehouse.value = false
  resetWarehouseForm()
}

const resetWarehouseForm = () => {
  warehouseForm.value = {
    name: '',
    type: 'STORAGE',
    area: undefined,
    bearingWeight: undefined,
    remark: '',
  }
  isEditingWarehouse.value = false
  editingWarehouseId.value = null
}

const saveWarehouse = async () => {
  if (!warehouseForm.value.name) {
    alert('请输入库房名称')
    return
  }

  const data = {
    name: warehouseForm.value.name,
    type: warehouseForm.value.type || 'STORAGE',
    area: warehouseForm.value.area ? Number(warehouseForm.value.area) : undefined,
    bearingWeight: warehouseForm.value.bearingWeight
      ? Number(warehouseForm.value.bearingWeight)
      : undefined,
    remark: warehouseForm.value.remark || undefined,
  }

  try {
    if (isEditingWarehouse.value && editingWarehouseId.value) {
      await warehouseStore.updateWarehouse(editingWarehouseId.value, data)
    } else {
      await warehouseStore.createWarehouse(data)
    }
    resetWarehouseForm()
  } catch (err: any) {
    console.error('保存库房信息失败:', err)
    if (err?.response?.status === 403) {
      alert('权限不足，仅管理员可执行此操作')
    } else {
      alert(err.message || '保存失败')
    }
  }
}

const editWarehouse = (warehouse: Warehouse) => {
  warehouseForm.value = {
    name: warehouse.name,
    type: warehouse.type,
    area: warehouse.area,
    bearingWeight: warehouse.bearingWeight,
    remark: warehouse.remark,
  }
  isEditingWarehouse.value = true
  editingWarehouseId.value = warehouse.id
}

const deleteWarehouse = async (id: number) => {
  if (confirm('确定要删除该库房信息吗？')) {
    try {
      await warehouseStore.deleteWarehouse(id)
    } catch (err: any) {
      console.error('删除库房信息失败:', err)
      if (err?.response?.status === 403) {
        alert('权限不足，仅管理员可执行此操作')
      } else {
        alert(err.message || '删除失败')
      }
    }
  }
}

const getWarehouseTypeText = (type: string) => {
  return type === 'STORAGE' ? '存储库房' : '堆料场'
}

const getWarehouseTypeColor = (type: string) => {
  return type === 'STORAGE' ? 'primary' : 'success'
}

const getStockStatus = (item: Inventory) => {
  // 找到对应的物料，获取其最低库存值
  const material = materialStore.materials.find((m) => m.id === item.materialId)
  const minStock = material?.minStock || 10 // 默认最低库存为10

  if (item.quantity === 0) return { color: 'error', text: '无库存' }
  if (item.quantity < minStock) return { color: 'warning', text: '低库存' }
  return { color: 'success', text: '正常' }
}

const storageWarehouseOptions = computed(() => {
  return warehouseStore.warehouses
    .filter((w) => w.type === 'STORAGE')
    .map((w) => ({
      title: w.name,
      value: w.id,
    }))
})

const filteredInventory = computed(() => {
  if (!search.value) return inventoryStore.inventory
  return inventoryStore.inventory.filter(
    (item) =>
      (item.materialName && item.materialName.toLowerCase().includes(search.value.toLowerCase())) ||
      (item.materialCode && item.materialCode.toLowerCase().includes(search.value.toLowerCase())),
  )
})

const totalQuantity = computed(() => {
  return inventoryStore.inventory.reduce((sum, item) => sum + item.quantity, 0)
})

const lowStockCount = computed(() => {
  return inventoryStore.inventory.filter((item) => {
    const material = materialStore.materials.find((m) => m.id === item.materialId)
    const minStock = material?.minStock || 10
    return item.quantity < minStock
  }).length
})
</script>

<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title class="d-flex align-center pa-4">
            <span class="text-h5">库存管理</span>
            <v-spacer></v-spacer>
            <v-btn color="info" variant="outlined" class="mr-4" @click="openWarehouseDialog">
              <v-icon start>mdi-warehouse</v-icon>
              库房信息
            </v-btn>
            <v-text-field
              v-model="search"
              append-inner-icon="mdi-magnify"
              label="搜索"
              single-line
              hide-details
              variant="outlined"
              density="compact"
              style="max-width: 300px"
            ></v-text-field>
          </v-card-title>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="3">
        <v-card color="primary" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ inventoryStore.inventory.length }}</div>
              <div class="text-subtitle-1">物料种类</div>
            </div>
            <v-icon size="64">mdi-package-variant</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card color="success" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalQuantity }}</div>
              <div class="text-subtitle-1">总库存量</div>
            </div>
            <v-icon size="64">mdi-warehouse</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card color="warning" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ lowStockCount }}</div>
              <div class="text-subtitle-1">低库存</div>
            </div>
            <v-icon size="64">mdi-alert</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card color="error" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">
                {{ inventoryStore.inventory.filter((i) => i.quantity === 0).length }}
              </div>
              <div class="text-subtitle-1">无库存</div>
            </div>
            <v-icon size="64">mdi-alert-circle</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-card>
      <v-data-table
        :headers="headers"
        :items="filteredInventory"
        :loading="inventoryStore.loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.quantity="{ item }">
          <v-chip :color="getStockStatus(item).color" size="small">
            {{ item.quantity }} {{ item.unit }}
          </v-chip>
        </template>
        <template v-slot:item.warehouseName="{ item }">
          <template v-if="item.warehouseName">
            <div class="d-flex flex-wrap gap-1">
              <v-chip
                v-for="(name, index) in item.warehouseName.split('，')"
                :key="index"
                size="small"
                color="primary"
                variant="outlined"
              >
                {{ name.trim() }}
              </v-chip>
            </div>
          </template>
          <span v-else>-</span>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn size="small" color="primary" variant="text" @click="showLocationDialog(item)">
            <v-icon start>mdi-warehouse</v-icon>
            更新库房
          </v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialogLocation" max-width="500px">
      <v-card>
        <v-card-title>
          <span class="text-h5">更新存放库房</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12">
                <div class="mb-2"><strong>物料名称：</strong>{{ selectedItem?.materialName }}</div>
                <div class="mb-4">
                  <strong>当前库房：</strong>{{ selectedItem?.warehouseName || '-' }}
                </div>
                <v-select
                  v-model="selectedWarehouseIds"
                  :items="storageWarehouseOptions"
                  label="选择库房（可多选，存储库房）"
                  variant="outlined"
                  multiple
                  chips
                ></v-select>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeLocationDialog">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="updateLocation">保存</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogWarehouse" max-width="900px">
      <v-card>
        <v-card-title>
          <span class="text-h5">库房信息管理</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="warehouseForm.name"
                  label="库房名称"
                  variant="outlined"
                  :rules="[(v) => !!v || '请输入库房名称']"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-model="warehouseForm.type"
                  :items="[
                    { title: '存储库房', value: 'STORAGE' },
                    { title: '堆料场', value: 'STACK' },
                  ]"
                  item-title="title"
                  item-value="value"
                  label="库房类型"
                  variant="outlined"
                ></v-select>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="warehouseForm.area"
                  label="面积(㎡)"
                  type="number"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="warehouseForm.bearingWeight"
                  label="承重(吨)"
                  type="number"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="warehouseForm.remark"
                  label="备注"
                  variant="outlined"
                ></v-text-field>
              </v-col>
            </v-row>
            <v-row>
              <v-col cols="12" class="d-flex justify-end">
                <v-btn color="secondary" variant="text" class="mr-2" @click="resetWarehouseForm">
                  重置
                </v-btn>
                <v-btn color="primary" @click="saveWarehouse">
                  {{ isEditingWarehouse ? '更新' : '新增' }}
                </v-btn>
              </v-col>
            </v-row>
            <v-divider class="my-4"></v-divider>
            <v-data-table
              :headers="warehouseHeaders"
              :items="warehouseStore.warehouses"
              :loading="warehouseStore.loading"
              item-value="id"
              density="compact"
              :footer-props="{
                itemsPerPageText: '每页条数',
                pageText: '{0} - {1} 共 {2} 条',
              }"
            >
              <template v-slot:item.type="{ item }">
                <v-chip :color="getWarehouseTypeColor(item.type)" size="small">
                  {{ getWarehouseTypeText(item.type) }}
                </v-chip>
              </template>
              <template v-slot:item.area="{ item }">
                {{ item.area ? item.area + ' ㎡' : '-' }}
              </template>
              <template v-slot:item.bearingWeight="{ item }">
                {{ item.bearingWeight ? item.bearingWeight + ' 吨' : '-' }}
              </template>
              <template v-slot:item.actions="{ item }">
                <v-btn size="small" color="primary" variant="text" @click="editWarehouse(item)">
                  <v-icon size="small">mdi-pencil</v-icon>
                </v-btn>
                <v-btn size="small" color="error" variant="text" @click="deleteWarehouse(item.id)">
                  <v-icon size="small">mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-data-table>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeWarehouseDialog">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.v-container {
  max-width: 1400px;
}
</style>

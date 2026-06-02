<script setup lang="ts">
import { ref, computed, onMounted, onActivated, watch } from 'vue'
import { useOutboundStore } from '@/stores/outbound'
import { useInventoryStore } from '@/stores/inventory'
import { useMaterialStore } from '@/stores/material'
import { useWarehouseStore } from '@/stores/warehouse'
import { useAuthStore } from '@/stores/auth'
import { useInboundStore } from '@/stores/inbound'
import { exportApi, downloadFile } from '@/services/export'
import type { OutboundRecord } from '@/types'
import type { Inventory } from '@/types'
import type { Material } from '@/types'

const outboundStore = useOutboundStore()
const inventoryStore = useInventoryStore()
const materialStore = useMaterialStore()
const warehouseStore = useWarehouseStore()
const authStore = useAuthStore()
const inboundStore = useInboundStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const dialogExport = ref(false)
const search = ref('')
const selectedMaterial = ref<Material | null>(null)
const selectedBatchNumbers = ref<string[]>([])
const selectedRecordIds = ref<number[]>([])
const headers = ref([
  { title: '出库单号', key: 'outboundOrderNo', align: 'start' },
  { title: '物料名称', key: 'materialName', align: 'start' },
  { title: '数量', key: 'quantity', align: 'start' },
  { title: '单价', key: 'unitPrice', align: 'start' },
  { title: '总价', key: 'totalPrice', align: 'start' },
  { title: '接收方', key: 'recipient', align: 'start' },
  { title: '移交堆放场', key: 'warehouseName', align: 'start' },
  { title: '批次号', key: 'batchNumber', align: 'start' },
  { title: '出库日期', key: 'outboundDate', align: 'start' },
  { title: '状态', key: 'status', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const editedItem = ref<OutboundRecord>({
  id: 0,
  outboundOrderNo: '',
  materialId: 0,
  materialName: '',
  materialCode: '',
  quantity: 0,
  unitPrice: 0,
  totalPrice: 0,
  recipient: '',
  warehouseId: undefined,
  warehouseName: '',
  batchNumber: '',
  outboundDate: new Date().toISOString().split('T')[0],
  operator: '',
  status: 'PENDING',
})

const defaultItem = ref<OutboundRecord>({
  id: 0,
  outboundOrderNo: '',
  materialId: 0,
  materialName: '',
  materialCode: '',
  quantity: 0,
  unitPrice: 0,
  totalPrice: 0,
  recipient: '',
  warehouseId: undefined,
  warehouseName: '',
  batchNumber: '',
  outboundDate: new Date().toISOString().split('T')[0],
  operator: '',
  status: 'PENDING',
})

const editedIndex = ref(-1)

const loadData = () => {
  outboundStore.fetchOutboundRecords()
  inventoryStore.fetchInventory()
  materialStore.fetchMaterials()
  warehouseStore.fetchWarehouses()
  inboundStore.fetchInboundRecords()
}

onMounted(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

onActivated(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

const generateOutboundBatchNo = () => {
  const today = new Date()
  const dateStr =
    today.getFullYear().toString().slice(-2) +
    String(today.getMonth() + 1).padStart(2, '0') +
    String(today.getDate()).padStart(2, '0')

  const todayRecords = outboundStore.outboundRecords.filter((record) => {
    const recordDate = new Date(record.outboundDate)
    return (
      recordDate.getFullYear() === today.getFullYear() &&
      recordDate.getMonth() === today.getMonth() &&
      recordDate.getDate() === today.getDate()
    )
  })

  const batchRecords = todayRecords.filter(
    (r) => r.batchNumber && r.batchNumber.startsWith(`OB${dateStr}-`),
  )
  const sequence = String(batchRecords.length + 1).padStart(3, '0')
  return `OB${dateStr}-${sequence}`
}

const generateOutboundOrderNo = () => {
  const now = new Date()
  const dateStr =
    now.getFullYear().toString().slice(-2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  const timeStr =
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0')
  return `OUT${dateStr}-${timeStr}`
}

const openAddDialog = () => {
  if (!authStore.hasPermission('OUTBOUND_CREATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = -1
  const orderNo = generateOutboundOrderNo()
  const batchNo = generateOutboundBatchNo()
  editedItem.value = {
    ...defaultItem.value,
    outboundOrderNo: orderNo,
    batchNumber: batchNo,
  }
  dialog.value = true
}

const editItem = (item: OutboundRecord) => {
  if (!authStore.hasPermission('OUTBOUND_UPDATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = outboundStore.outboundRecords.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const deleteItem = (item: OutboundRecord) => {
  if (!authStore.hasPermission('OUTBOUND_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = outboundStore.outboundRecords.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const deleteItemConfirm = async () => {
  if (!authStore.hasPermission('OUTBOUND_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await outboundStore.deleteOutboundRecord(editedItem.value.id)
  closeDelete()
}

const close = () => {
  dialog.value = false
  setTimeout(() => {
    editedItem.value = { ...defaultItem.value }
    editedIndex.value = -1
  }, 300)
}

const closeDelete = () => {
  dialogDelete.value = false
  setTimeout(() => {
    editedItem.value = { ...defaultItem.value }
    editedIndex.value = -1
  }, 300)
}

const handleWarehouseChange = (warehouseId: number) => {
  const warehouse = warehouseStore.warehouses.find((w) => w.id === warehouseId)
  if (warehouse) {
    editedItem.value.warehouseId = warehouse.id
    editedItem.value.warehouseName = warehouse.name
  }
}

const save = async () => {
  editedItem.value.status = 'PENDING'
  editedItem.value.totalPrice = editedItem.value.quantity * editedItem.value.unitPrice

  if (!checkInventory(editedItem.value.materialId, editedItem.value.quantity)) {
    alert('库存不足，无法出库')
    return
  }

  if (!validateOutboundDate()) {
    return
  }

  if (editedIndex.value > -1) {
    if (!authStore.hasPermission('OUTBOUND_UPDATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await outboundStore.updateOutboundRecord(editedItem.value.id, editedItem.value)
  } else {
    if (!authStore.hasPermission('OUTBOUND_CREATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await outboundStore.addOutboundRecord(editedItem.value)
  }

  await outboundStore.fetchOutboundRecords()
  await inventoryStore.fetchInventory()

  close()
}

const approveRecord = async (item: OutboundRecord) => {
  if (!authStore.hasPermission('OUTBOUND_APPROVE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await outboundStore.approveOutbound(item.id)
}

const rejectRecord = async (item: OutboundRecord) => {
  if (!authStore.hasPermission('OUTBOUND_APPROVE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await outboundStore.rejectOutbound(item.id)
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PENDING':
      return 'warning'
    case 'COMPLETED':
      return 'success'
    case 'CANCELLED':
      return 'error'
    default:
      return 'default'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'PENDING':
      return '待审批'
    case 'COMPLETED':
      return '已完成'
    case 'CANCELLED':
      return '已取消'
    default:
      return status
  }
}

const materialOptions = computed(() => {
  const inventoryMaterialIds = new Set(inventoryStore.inventory.map((item) => item.materialId))
  return materialStore.materials
    .filter((material) => inventoryMaterialIds.has(material.id))
    .map((material) => ({
      title: `${material.code} - ${material.name}`,
      value: material.id,
    }))
})

const stackWarehouseOptions = computed(() => {
  return warehouseStore.warehouses
    .filter((w) => w.type === 'STACK')
    .map((w) => ({
      title: w.name,
      value: w.id,
    }))
})

const handleMaterialChange = (materialId: number) => {
  const material = materialStore.materials.find((m) => m.id === materialId)
  if (material) {
    selectedMaterial.value = material
    editedItem.value.materialId = material.id
    editedItem.value.materialName = material.name
    editedItem.value.materialCode = material.code
    editedItem.value.unitPrice = material.price
  }
}

const checkInventory = (materialId: number, quantity: number) => {
  const inventoryItem = inventoryStore.inventory.find((item) => item.materialId === materialId)
  return inventoryItem && inventoryItem.quantity >= quantity
}

const getEarliestInboundDate = (materialId: number) => {
  const completedInbounds = inboundStore.inboundRecords.filter(
    (record) => record.materialId === materialId && record.status === 'COMPLETED',
  )
  if (completedInbounds.length === 0) return null

  const dates = completedInbounds.map((record) => new Date(record.inboundDate).getTime())
  const earliestTime = Math.min(...dates)
  return new Date(earliestTime).toISOString().split('T')[0]
}

const validateOutboundDate = () => {
  if (!editedItem.value.materialId || !editedItem.value.outboundDate) {
    return true
  }

  const earliestInboundDate = getEarliestInboundDate(editedItem.value.materialId)
  if (!earliestInboundDate) {
    return true
  }

  const outboundDate = new Date(editedItem.value.outboundDate)
  const inboundDate = new Date(earliestInboundDate)

  if (outboundDate < inboundDate) {
    alert(`出库时间不能早于最早入库时间 (${earliestInboundDate})`)
    return false
  }

  return true
}

const filteredRecords = computed(() => {
  if (!search.value) return outboundStore.outboundRecords
  return outboundStore.outboundRecords.filter(
    (item) =>
      (item.materialName && item.materialName.toLowerCase().includes(search.value.toLowerCase())) ||
      item.recipient.toLowerCase().includes(search.value.toLowerCase()),
  )
})

const hasPermission = (permissionCode: string) => {
  return authStore.hasPermission(permissionCode)
}

const batchNumberOptions = computed(() => {
  const batchNumbers = new Set<string>()
  outboundStore.outboundRecords.forEach((record) => {
    if (record.batchNumber) {
      batchNumbers.add(record.batchNumber)
    }
  })
  return Array.from(batchNumbers).sort()
})

const openExportDialog = () => {
  selectedBatchNumbers.value = []
  selectedRecordIds.value = []
  dialogExport.value = true
}

const handleBatchSelect = (batchNumber: string) => {
  const index = selectedBatchNumbers.value.indexOf(batchNumber)
  if (index > -1) {
    selectedBatchNumbers.value.splice(index, 1)
  } else {
    selectedBatchNumbers.value.push(batchNumber)
  }
  updateSelectedRecords()
}

const updateSelectedRecords = () => {
  selectedRecordIds.value = outboundStore.outboundRecords
    .filter((record) => selectedBatchNumbers.value.includes(record.batchNumber))
    .map((record) => record.id)
}

const exportOutboundList = async () => {
  if (selectedRecordIds.value.length === 0) {
    alert('请至少选择一个批次')
    return
  }

  try {
    const response = await exportApi.exportOutbound(selectedRecordIds.value)
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    downloadFile(blob, `出库清单_${timestamp}.xlsx`)
    dialogExport.value = false
  } catch (error) {
    console.error('导出失败:', error)
    alert('导出失败，请重试')
  }
}

const closeExportDialog = () => {
  dialogExport.value = false
  selectedBatchNumbers.value = []
  selectedRecordIds.value = []
}

watch(selectedBatchNumbers, () => {
  updateSelectedRecords()
})

watch(
  () => [editedItem.value.materialId, editedItem.value.outboundDate],
  () => {
    if (dialog.value) {
      validateOutboundDate()
    }
  },
)
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">出库管理</span>
        <v-spacer></v-spacer>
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
        <v-btn color="success" class="ml-4" @click="openExportDialog">
          <v-icon start>mdi-file-excel</v-icon>
          导出清单
        </v-btn>
        <v-btn
          v-if="authStore.user?.role === 'OPERATOR' || authStore.user?.role === 'MANAGER'"
          color="primary"
          class="ml-4"
          @click="openAddDialog"
        >
          <v-icon start>mdi-plus</v-icon>
          新增出库
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredRecords"
        :loading="outboundStore.loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.unitPrice="{ item }"> ¥{{ item.unitPrice.toFixed(2) }} </template>
        <template v-slot:item.totalPrice="{ item }"> ¥{{ item.totalPrice.toFixed(2) }} </template>
        <template v-slot:item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            {{ getStatusText(item.status) }}
          </v-chip>
        </template>
        <template v-slot:item.warehouseName="{ item }">
          <v-chip v-if="item.warehouseName" size="small" color="success">
            {{ item.warehouseName }}
          </v-chip>
          <span v-else>-</span>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-icon
            v-if="item.status !== 'COMPLETED'"
            size="small"
            class="me-2"
            @click="editItem(item)"
          >
            mdi-pencil
          </v-icon>
          <v-icon
            v-if="item.status !== 'COMPLETED'"
            size="small"
            class="me-2"
            @click="deleteItem(item)"
          >
            mdi-delete
          </v-icon>
          <v-btn
            v-if="item.status === 'PENDING' && hasPermission('OUTBOUND_APPROVE')"
            size="small"
            color="success"
            variant="text"
            @click="approveRecord(item)"
          >
            <v-icon size="small">mdi-check</v-icon>
          </v-btn>
          <v-btn
            v-if="item.status === 'PENDING' && hasPermission('OUTBOUND_APPROVE')"
            size="small"
            color="error"
            variant="text"
            @click="rejectRecord(item)"
          >
            <v-icon size="small">mdi-close</v-icon>
          </v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ editedIndex === -1 ? '新增出库' : '编辑出库' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model.number="editedItem.materialId"
                  :items="materialOptions"
                  label="选择物料"
                  variant="outlined"
                  @update:model-value="handleMaterialChange"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.materialName"
                  label="物料名称"
                  variant="outlined"
                  readonly
                  disabled
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model.number="editedItem.quantity"
                  label="数量"
                  type="number"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model.number="editedItem.unitPrice"
                  label="单价"
                  type="number"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.recipient"
                  label="接收方"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model.number="editedItem.warehouseId"
                  :items="stackWarehouseOptions"
                  label="移交堆放场（堆料场）"
                  variant="outlined"
                  @update:model-value="handleWarehouseChange"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.batchNumber"
                  label="批次号"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.outboundDate"
                  label="出库日期"
                  type="date"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.operator"
                  label="操作员"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <v-textarea
                  v-model="editedItem.remark"
                  label="备注"
                  variant="outlined"
                ></v-textarea>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="close">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="save">保存</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogDelete" max-width="500px">
      <v-card>
        <v-card-title class="text-h5">确认删除</v-card-title>
        <v-card-text>确定要删除这条出库记录吗？</v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeDelete">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="deleteItemConfirm">删除</v-btn>
          <v-spacer></v-spacer>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogExport" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">选择批次导出出库清单</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12">
                <v-select
                  v-model="selectedBatchNumbers"
                  :items="batchNumberOptions"
                  label="选择批次号（可多选）"
                  variant="outlined"
                  multiple
                  chips
                ></v-select>
              </v-col>
            </v-row>
            <v-row class="mt-4">
              <v-col cols="12">
                <div v-if="selectedRecordIds.length > 0">
                  <div class="text-subtitle-1 mb-2">
                    已选择 {{ selectedRecordIds.length }} 条出库记录
                  </div>
                </div>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeExportDialog">取消</v-btn>
          <v-btn color="success" variant="text" @click="exportOutboundList">
            <v-icon start>mdi-download</v-icon>
            导出清单
          </v-btn>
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

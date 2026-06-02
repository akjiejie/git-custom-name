<script setup lang="ts">
import { ref, computed, onMounted, onActivated, watch } from 'vue'
import { useInboundStore } from '@/stores/inbound'
import { useSupplierStore } from '@/stores/supplier'
import { useMaterialStore } from '@/stores/material'
import { useWarehouseStore } from '@/stores/warehouse'
import { useAuthStore } from '@/stores/auth'
import { exportApi, downloadFile } from '@/services/export'
import type { InboundRecord } from '@/types'
import type { Material } from '@/types'

const inboundStore = useInboundStore()
const supplierStore = useSupplierStore()
const materialStore = useMaterialStore()
const warehouseStore = useWarehouseStore()
const authStore = useAuthStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const dialogExport = ref(false)
const search = ref('')
const selectedBatchNumbers = ref<string[]>([])
const selectedRecordIds = ref<number[]>([])
const headers = ref([
  { title: '入库单号', key: 'inboundOrderNo', align: 'start' },
  { title: '物料名称', key: 'materialName', align: 'start' },
  { title: '数量', key: 'quantity', align: 'start' },
  { title: '单价', key: 'unitPrice', align: 'start' },
  { title: '总价', key: 'totalPrice', align: 'start' },
  { title: '供应商', key: 'supplierName', align: 'start' },
  { title: '存放区域', key: 'warehouseName', align: 'start' },
  { title: '批次号', key: 'batchNumber', align: 'start' },
  { title: '入库日期', key: 'inboundDate', align: 'start' },
  { title: '状态', key: 'status', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const editedItem = ref<InboundRecord>({
  id: 0,
  inboundOrderNo: '',
  materialId: 0,
  materialName: '',
  materialCode: '',
  quantity: 0,
  unitPrice: 0,
  totalPrice: 0,
  supplierId: 0,
  supplierName: '',
  warehouseId: undefined,
  warehouseName: '',
  batchNumber: '',
  inboundDate: new Date().toISOString().split('T')[0],
  operator: '',
  status: 'PENDING',
})

const defaultItem = ref<InboundRecord>({
  id: 0,
  inboundOrderNo: '',
  materialId: 0,
  materialName: '',
  materialCode: '',
  quantity: 0,
  unitPrice: 0,
  totalPrice: 0,
  supplierId: 0,
  supplierName: '',
  warehouseId: undefined,
  warehouseName: '',
  batchNumber: '',
  inboundDate: new Date().toISOString().split('T')[0],
  operator: '',
  status: 'PENDING',
})

const editedIndex = ref(-1)

const loadData = () => {
  inboundStore.fetchInboundRecords()
  supplierStore.fetchSuppliers()
  materialStore.fetchMaterials()
  warehouseStore.fetchWarehouses()
}

onMounted(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

onActivated(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

const supplierOptions = computed(() => {
  return supplierStore.suppliers
    .filter((s) => s.status === 'ACTIVE')
    .map((s) => ({
      title: s.name,
      value: s.id,
    }))
})

const materialOptions = computed(() => {
  return materialStore.materials.map((m) => ({
    title: `${m.code} - ${m.name}`,
    value: m.id,
  }))
})

const storageWarehouseOptions = computed(() => {
  return warehouseStore.warehouses
    .filter((w) => w.type === 'STORAGE')
    .map((w) => ({
      title: w.name,
      value: w.id,
    }))
})

const editItem = (item: InboundRecord) => {
  if (!authStore.hasPermission('INBOUND_UPDATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = inboundStore.inboundRecords.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const deleteItem = (item: InboundRecord) => {
  if (!authStore.hasPermission('INBOUND_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = inboundStore.inboundRecords.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const currentBatchNo = ''

const generateBatchNo = () => {
  const today = new Date()
  const dateStr =
    today.getFullYear().toString().slice(-2) +
    String(today.getMonth() + 1).padStart(2, '0') +
    String(today.getDate()).padStart(2, '0')

  const todayRecords = inboundStore.inboundRecords.filter((record) => {
    const recordDate = new Date(record.inboundDate)
    return (
      recordDate.getFullYear() === today.getFullYear() &&
      recordDate.getMonth() === today.getMonth() &&
      recordDate.getDate() === today.getDate()
    )
  })

  const batchRecords = todayRecords.filter(
    (r) => r.batchNumber && r.batchNumber.startsWith(`B${dateStr}-`),
  )
  const sequence = String(batchRecords.length + 1).padStart(3, '0')
  return `B${dateStr}-${sequence}`
}

const generateInboundOrderNo = () => {
  const now = new Date()
  const dateStr =
    now.getFullYear().toString().slice(-2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  const timeStr =
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0')
  return `IN${dateStr}-${timeStr}`
}

const openAddDialog = () => {
  if (!authStore.hasPermission('INBOUND_CREATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = -1
  const orderNo = generateInboundOrderNo()
  const batchNo = generateBatchNo()
  editedItem.value = {
    ...defaultItem.value,
    inboundOrderNo: orderNo,
    batchNumber: batchNo,
  }
  dialog.value = true
}

const deleteItemConfirm = async () => {
  if (!authStore.hasPermission('INBOUND_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await inboundStore.deleteInboundRecord(editedItem.value.id)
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
  try {
    editedItem.value.totalPrice = editedItem.value.quantity * editedItem.value.unitPrice
    editedItem.value.status = editedItem.value.status.toUpperCase() as
      | 'PENDING'
      | 'COMPLETED'
      | 'CANCELLED'
    if (editedIndex.value > -1) {
      if (!authStore.hasPermission('INBOUND_UPDATE')) {
        alert('权限不足，请向管理员申请权限')
        return
      }
      await inboundStore.updateInboundRecord(editedItem.value.id, editedItem.value)
    } else {
      if (!authStore.hasPermission('INBOUND_CREATE')) {
        alert('权限不足，请向管理员申请权限')
        return
      }
      await inboundStore.addInboundRecord(editedItem.value)
    }
    await inboundStore.fetchInboundRecords()
  } catch (error) {
    console.error('保存入库记录失败:', error)
  } finally {
    close()
  }
}

const approveRecord = async (item: InboundRecord) => {
  if (!authStore.hasPermission('INBOUND_APPROVE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await inboundStore.approveInbound(item.id)
}

const rejectRecord = async (item: InboundRecord) => {
  if (!authStore.hasPermission('INBOUND_APPROVE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await inboundStore.rejectInbound(item.id)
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

const handleMaterialChange = (materialId: number) => {
  const material = materialStore.materials.find((m) => m.id === materialId)
  if (material) {
    editedItem.value.materialId = material.id
    editedItem.value.materialName = material.name
    editedItem.value.materialCode = material.code
    editedItem.value.unitPrice = material.price
    editedItem.value.supplierId = material.supplierId
    const supplier = supplierStore.suppliers.find((s) => s.id === material.supplierId)
    editedItem.value.supplierName = supplier?.name || ''
  }
}

const filteredRecords = computed(() => {
  if (!search.value) return inboundStore.inboundRecords
  return inboundStore.inboundRecords.filter(
    (item) =>
      (item.materialName && item.materialName.toLowerCase().includes(search.value.toLowerCase())) ||
      (item.supplierName && item.supplierName.toLowerCase().includes(search.value.toLowerCase())),
  )
})

const hasPermission = (permissionCode: string) => {
  return authStore.hasPermission(permissionCode)
}

const batchNumberOptions = computed(() => {
  const batchNumbers = new Set<string>()
  inboundStore.inboundRecords.forEach((record) => {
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
  selectedRecordIds.value = inboundStore.inboundRecords
    .filter((record) => selectedBatchNumbers.value.includes(record.batchNumber))
    .map((record) => record.id)
}

const exportInboundList = async () => {
  if (selectedRecordIds.value.length === 0) {
    alert('请至少选择一个批次')
    return
  }

  try {
    console.log('开始导出，记录ID:', selectedRecordIds.value)
    const response = await exportApi.exportInbound(selectedRecordIds.value)
    console.log('收到响应:', response)

    // 检查响应类型
    const contentType = response.headers['content-type'] || response.headers['Content-Type'] || ''
    console.log('响应Content-Type:', contentType)

    if (contentType.includes('application/json')) {
      // 如果是JSON错误，读取并显示
      const text = await new Response(response.data).text()
      console.log('错误响应文本:', text)
      const errorData = JSON.parse(text)
      console.error('后端返回错误:', errorData)
      alert(errorData.message || '导出失败，请重试')
      return
    }

    // 正常的Excel文件
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    downloadFile(blob, `入库清单_${timestamp}.xlsx`)
    dialogExport.value = false
  } catch (error: any) {
    console.error('导出失败:', error)

    // 尝试解析错误响应
    if (error.response && error.response.data) {
      try {
        const errorBlob = error.response.data
        const text = await new Response(errorBlob).text()
        console.error('错误响应内容:', text)
        const errorData = JSON.parse(text)
        alert(errorData.message || '导出失败，请重试')
      } catch (e) {
        console.error('解析错误响应失败:', e)
        alert('导出失败，请重试')
      }
    } else {
      alert('导出失败，请重试')
    }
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
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">入库管理</span>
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
          新增入库
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredRecords"
        :loading="inboundStore.loading"
        item-value="id"
        :no-data-text="inboundStore.error || 'No data available'"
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
          <v-chip v-if="item.warehouseName" size="small" color="info">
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
            v-if="item.status === 'PENDING' && hasPermission('INBOUND_APPROVE')"
            size="small"
            color="success"
            variant="text"
            @click="approveRecord(item)"
          >
            <v-icon size="small">mdi-check</v-icon>
          </v-btn>
          <v-btn
            v-if="item.status === 'PENDING' && hasPermission('INBOUND_APPROVE')"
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
          <span class="text-h5">{{ editedIndex === -1 ? '新增入库' : '编辑入库' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model.number="editedItem.materialId"
                  :items="materialOptions"
                  label="物料编码"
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
                <v-select
                  v-model.number="editedItem.supplierId"
                  :items="supplierOptions"
                  label="供应商"
                  variant="outlined"
                  :disabled="true"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model.number="editedItem.warehouseId"
                  :items="storageWarehouseOptions"
                  label="存放区域（存储库房）"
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
                  v-model="editedItem.inboundDate"
                  label="入库日期"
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
        <v-card-text>确定要删除这条入库记录吗？</v-card-text>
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
          <span class="text-h5">选择批次导出入库清单</span>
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
                    已选择 {{ selectedRecordIds.length }} 条入库记录
                  </div>
                </div>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeExportDialog">取消</v-btn>
          <v-btn color="success" variant="text" @click="exportInboundList">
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

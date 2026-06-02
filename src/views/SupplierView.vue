<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useSupplierStore } from '@/stores/supplier'
import { useAuthStore } from '@/stores/auth'
import type { Supplier } from '@/types'

const supplierStore = useSupplierStore()
const authStore = useAuthStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const search = ref('')
const headers = ref([
  { title: '供应商编码', key: 'code', align: 'start' },
  { title: '供应商名称', key: 'name', align: 'start' },
  { title: '联系人', key: 'contact', align: 'start' },
  { title: '电话', key: 'phone', align: 'start' },
  { title: '邮箱', key: 'email', align: 'start' },
  { title: '地址', key: 'address', align: 'start' },
  { title: '状态', key: 'status', align: 'start' },
  { title: '评分', key: 'rating', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const editedItem = ref<Supplier>({
  id: 0,
  code: '',
  name: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  status: 'ACTIVE',
  rating: 5,
  createdAt: '',
  updatedAt: '',
})

const defaultItem = ref<Supplier>({
  id: 0,
  code: '',
  name: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  status: 'ACTIVE',
  rating: 5,
  createdAt: '',
  updatedAt: '',
})

const editedIndex = ref(-1)

const loadData = async () => {
  try {
    await supplierStore.fetchSuppliers()
    if (supplierStore.error) {
      alert(supplierStore.error)
    }
  } catch (err: any) {
    alert(err.message || '加载供应商列表失败')
  }
}

onMounted(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

onActivated(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

const editItem = (item: Supplier) => {
  if (!authStore.hasPermission('SUPPLIER_UPDATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = supplierStore.suppliers.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const openAddDialog = () => {
  if (!authStore.hasPermission('SUPPLIER_CREATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = -1
  const code = generateCode()
  editedItem.value = {
    ...defaultItem.value,
    code: code,
  }
  dialog.value = true
}

const generateCode = () => {
  const maxNum = supplierStore.suppliers.reduce((max, supplier) => {
    const match = supplier.code.match(/SUP(\d+)/)
    return match ? Math.max(max, parseInt(match[1])) : max
  }, 0)
  const newNum = maxNum + 1
  return `SUP${newNum.toString().padStart(3, '0')}`
}

const deleteItem = (item: Supplier) => {
  if (!authStore.hasPermission('SUPPLIER_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = supplierStore.suppliers.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const deleteItemConfirm = async () => {
  if (!authStore.hasPermission('SUPPLIER_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await supplierStore.deleteSupplier(editedItem.value.id)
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

const save = async () => {
  if (editedIndex.value > -1) {
    if (!authStore.hasPermission('SUPPLIER_UPDATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await supplierStore.updateSupplier(editedItem.value.id, editedItem.value)
  } else {
    if (!authStore.hasPermission('SUPPLIER_CREATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await supplierStore.addSupplier(editedItem.value)
  }
  close()
}

const getStatusColor = (status: string) => {
  return status === 'ACTIVE' ? 'success' : 'error'
}

const getStatusText = (status: string) => {
  return status === 'ACTIVE' ? '活跃' : '停用'
}

const filteredSuppliers = computed(() => {
  if (!search.value) return supplierStore.suppliers
  return supplierStore.suppliers.filter(
    (item) =>
      item.name.toLowerCase().includes(search.value.toLowerCase()) ||
      item.code.toLowerCase().includes(search.value.toLowerCase()),
  )
})
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">供应商管理</span>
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
        <v-btn color="primary" class="ml-4" @click="openAddDialog">
          <v-icon start>mdi-plus</v-icon>
          新增供应商
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredSuppliers"
        :loading="supplierStore.loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            {{ getStatusText(item.status) }}
          </v-chip>
        </template>
        <template v-slot:item.rating="{ item }">
          <v-rating
            v-model="item.rating"
            color="amber"
            density="compact"
            size="small"
            readonly
          ></v-rating>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-icon size="small" class="me-2" @click="editItem(item)"> mdi-pencil </v-icon>
          <v-icon size="small" @click="deleteItem(item)"> mdi-delete </v-icon>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ editedIndex === -1 ? '新增供应商' : '编辑供应商' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.code"
                  label="供应商编码"
                  variant="outlined"
                  readonly
                  disabled
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.name"
                  label="供应商名称"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.contact"
                  label="联系人"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.phone"
                  label="电话"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.email"
                  label="邮箱"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model="editedItem.status"
                  :items="[
                    { title: '活跃', value: 'ACTIVE' },
                    { title: '停用', value: 'INACTIVE' },
                  ]"
                  label="状态"
                  variant="outlined"
                ></v-select>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="editedItem.address"
                  label="地址"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <div class="mb-2">评分</div>
                <v-rating v-model="editedItem.rating" color="amber" density="compact"></v-rating>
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
        <v-card-text>确定要删除这个供应商吗？</v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeDelete">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="deleteItemConfirm">删除</v-btn>
          <v-spacer></v-spacer>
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

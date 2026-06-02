<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useCategoryStore } from '@/stores/category'
import { useAuthStore } from '@/stores/auth'
import type { MaterialCategory } from '@/types'

const categoryStore = useCategoryStore()
const authStore = useAuthStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const search = ref('')
const expanded = ref<number[]>([])
const headers = ref([
  { title: '分类编码', key: 'code', align: 'start', width: '120px' },
  { title: '分类名称', key: 'name', align: 'start', width: '120px' },
  { title: '级别', key: 'level', align: 'start', width: '100px' },
  { title: '排序', key: 'sortOrder', align: 'start', width: '60px' },
  { title: '状态', key: 'status', align: 'start', width: '100px' },
  { title: '操作', key: 'actions', align: 'center', sortable: false, width: '120px' },
  { title: '描述', key: 'description', align: 'start', width: '200px' },
])

const editedItem = ref<MaterialCategory>({
  id: 0,
  code: '',
  name: '',
  description: '',
  parentId: undefined,
  level: 1,
  sortOrder: 0,
  status: 'ACTIVE',
  createdAt: '',
  updatedAt: '',
})

const defaultItem = ref<MaterialCategory>({
  id: 0,
  code: '',
  name: '',
  description: '',
  parentId: undefined,
  level: 1,
  sortOrder: 0,
  status: 'ACTIVE',
  createdAt: '',
  updatedAt: '',
})

const editedIndex = ref(-1)

const loadData = () => {
  categoryStore.fetchCategories()
}

onMounted(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

onActivated(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

const editItem = (item: MaterialCategory) => {
  if (!authStore.hasPermission('CATEGORY_UPDATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = categoryStore.categories.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const openAddDialog = () => {
  if (!authStore.hasPermission('CATEGORY_CREATE')) {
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

const addChildItem = (item: MaterialCategory) => {
  if (!authStore.hasPermission('CATEGORY_CREATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = -1
  const code = generateChildCode(item.code, item.id)
  const parent = categoryStore.categories.find((c) => c.id === item.id)
  editedItem.value = {
    ...defaultItem.value,
    code: code,
    parentId: item.id,
    level: item.level + 1,
    sortOrder: parent?.sortOrder || 0,
  }
  dialog.value = true
}

const generateCode = () => {
  const level1Categories = categoryStore.categories.filter((c) => c.level === 1)
  const maxNum = level1Categories.reduce((max, cat) => {
    const match = cat.code.match(/CAT(\d+)/)
    return match ? Math.max(max, parseInt(match[1])) : max
  }, 0)
  const newNum = maxNum + 1
  return `CAT${newNum.toString().padStart(3, '0')}`
}

const generateChildCode = (parentCode: string, parentId: number) => {
  const siblings = categoryStore.categories.filter((c) => c.parentId === parentId)
  const maxNum = siblings.reduce((max, cat) => {
    const match = cat.code.match(/-\d+$/)
    if (match) {
      const numPart = match[0].replace('-', '')
      return Math.max(max, parseInt(numPart))
    }
    return max
  }, 0)
  const newNum = maxNum + 1
  return `${parentCode}-${newNum.toString().padStart(2, '0')}`
}

const deleteItem = (item: MaterialCategory) => {
  if (!authStore.hasPermission('CATEGORY_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = categoryStore.categories.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const deleteItemConfirm = async () => {
  if (!authStore.hasPermission('CATEGORY_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await categoryStore.deleteCategory(editedItem.value.id)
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
    if (!authStore.hasPermission('CATEGORY_UPDATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await categoryStore.updateCategory(editedItem.value.id, editedItem.value)
  } else {
    if (!authStore.hasPermission('CATEGORY_CREATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await categoryStore.addCategory(editedItem.value)
  }
  close()
}

const getStatusColor = (status: string) => {
  return status === 'ACTIVE' ? 'success' : 'error'
}

const getStatusText = (status: string) => {
  return status === 'ACTIVE' ? '活跃' : '停用'
}

const getLevelText = (level: number) => {
  return `第${level}级`
}

const filteredCategories = computed(() => {
  if (!search.value) return categoryStore.categories.filter((c) => c.level === 1)
  return categoryStore.categories.filter(
    (item) =>
      item.level === 1 &&
      (item.name.toLowerCase().includes(search.value.toLowerCase()) ||
        item.code.toLowerCase().includes(search.value.toLowerCase())),
  )
})

const getChildCategories = (parentId: number) => {
  return categoryStore.categories.filter((c) => c.parentId === parentId)
}

const hasChildren = (parentId: number) => {
  return categoryStore.categories.some((c) => c.parentId === parentId)
}

const parentCategories = computed(() => {
  return categoryStore.categories.filter((c) => c.level === 1)
})

const availableParentCategories = computed(() => {
  if (editedItem.value.id === 0) {
    return parentCategories.value
  }
  return parentCategories.value.filter((c) => c.id !== editedItem.value.id)
})
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">物料分类管理</span>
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
          新增一级分类
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredCategories"
        :loading="categoryStore.loading"
        item-value="id"
        v-model:expanded="expanded"
        show-expand
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:expanded-row="{ columns, item }">
          <tr>
            <td :colspan="columns.length">
              <div
                v-if="getChildCategories(item.id).length === 0"
                class="pa-4 text-center text-grey"
              >
                请添加子分类
              </div>
              <v-data-table
                v-else
                :headers="[
                  { title: '分类编码', key: 'code', align: 'start', width: '120px' },
                  { title: '分类名称', key: 'name', align: 'start', width: '120px' },
                  { title: '级别', key: 'level', align: 'start', width: '100px' },
                  { title: '排序', key: 'sortOrder', align: 'start', width: '60px' },
                  { title: '状态', key: 'status', align: 'start', width: '100px' },
                  {
                    title: '操作',
                    key: 'actions',
                    align: 'center',
                    sortable: false,
                    width: '120px',
                  },
                  { title: '描述', key: 'description', align: 'start', width: '200px' },
                ]"
                :items="getChildCategories(item.id)"
                :loading="categoryStore.loading"
                item-value="id"
                hide-default-footer
                hide-default-header
                density="compact"
                class="child-category-table"
              >
                <template v-slot:item.code="{ item }">
                  <span class="child-category-code">{{ item.code }}</span>
                </template>
                <template v-slot:item.level="{ item }">
                  <v-chip
                    size="small"
                    :color="item.level === 1 ? 'primary' : item.level === 2 ? 'success' : 'info'"
                  >
                    {{ getLevelText(item.level) }}
                  </v-chip>
                </template>
                <template v-slot:item.status="{ item }">
                  <v-chip :color="getStatusColor(item.status)" size="small">
                    {{ getStatusText(item.status) }}
                  </v-chip>
                </template>
                <template v-slot:item.actions="{ item }">
                  <v-icon size="small" class="me-2" @click="editItem(item)"> mdi-pencil </v-icon>
                  <v-icon size="small" @click="deleteItem(item)"> mdi-delete </v-icon>
                </template>
              </v-data-table>
            </td>
          </tr>
        </template>
        <template v-slot:item.level="{ item }">
          <v-chip
            size="small"
            :color="item.level === 1 ? 'primary' : item.level === 2 ? 'success' : 'info'"
          >
            {{ getLevelText(item.level) }}
          </v-chip>
        </template>
        <template v-slot:item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            {{ getStatusText(item.status) }}
          </v-chip>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn
            v-if="item.level < 3"
            size="small"
            color="info"
            variant="text"
            @click="addChildItem(item)"
          >
            <v-icon size="small">mdi-plus-circle</v-icon>
          </v-btn>
          <v-icon size="small" class="me-2" @click="editItem(item)"> mdi-pencil </v-icon>
          <v-icon size="small" @click="deleteItem(item)"> mdi-delete </v-icon>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ editedIndex === -1 ? '新增分类' : '编辑分类' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.code"
                  label="分类编码"
                  variant="outlined"
                  readonly
                  disabled
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.name"
                  label="分类名称"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" v-if="editedItem.parentId">
                <v-select
                  v-model="editedItem.parentId"
                  :items="availableParentCategories"
                  item-title="name"
                  item-value="id"
                  label="父分类"
                  variant="outlined"
                  disabled
                ></v-select>
              </v-col>
              <v-col cols="12">
                <v-textarea
                  v-model="editedItem.description"
                  label="描述"
                  variant="outlined"
                ></v-textarea>
              </v-col>
              <v-col cols="12" sm="6" md="6" v-if="!editedItem.parentId">
                <v-text-field
                  v-model.number="editedItem.sortOrder"
                  label="排序"
                  type="number"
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
        <v-card-text> 确定要删除这个分类吗？删除后，该分类下的所有子分类也将被删除。 </v-card-text>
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

.child-category-code {
  color: #4caf50;
  font-weight: 500;
}

.child-category-table {
  margin-left: 0 !important;
  width: 100%;
}

.child-category-table .v-data-table__td {
  padding: 8px 16px;
  border: none;
}

.child-category-table .v-data-table__th {
  padding: 8px 16px;
  border: none;
}

/* 确保子表格与父表格列对齐 */
.child-category-table .v-data-table__wrapper {
  border: none;
}

.child-category-table .v-data-table__content {
  border: none;
}

/* 调整包含子表格的td元素，移除内边距 */
.v-data-table__expanded__content td {
  padding: 0 !important;
}

/* 确保子表格占满整个宽度 */
.v-data-table__expanded__content .v-data-table {
  width: 100%;
  margin: 0 !important;
}

/* 强制子表格列宽与父表格一致 */
.child-category-table .v-data-table__td:nth-child(1),
.child-category-table .v-data-table__th:nth-child(1) {
  width: 120px !important;
  min-width: 120px !important;
  max-width: 120px !important;
}

.child-category-table .v-data-table__td:nth-child(2),
.child-category-table .v-data-table__th:nth-child(2) {
  width: 120px !important;
  min-width: 120px !important;
  max-width: 120px !important;
}

.child-category-table .v-data-table__td:nth-child(3),
.child-category-table .v-data-table__th:nth-child(3) {
  width: 100px !important;
  min-width: 100px !important;
  max-width: 100px !important;
}

.child-category-table .v-data-table__td:nth-child(4),
.child-category-table .v-data-table__th:nth-child(4) {
  width: 60px !important;
  min-width: 60px !important;
  max-width: 60px !important;
}

.child-category-table .v-data-table__td:nth-child(5),
.child-category-table .v-data-table__th:nth-child(5) {
  width: 100px !important;
  min-width: 100px !important;
  max-width: 100px !important;
}

.child-category-table .v-data-table__td:nth-child(6),
.child-category-table .v-data-table__th:nth-child(6) {
  width: 120px !important;
  min-width: 120px !important;
  max-width: 120px !important;
  text-align: center !important;
}

.child-category-table .v-data-table__td:nth-child(7),
.child-category-table .v-data-table__th:nth-child(7) {
  width: 200px !important;
  min-width: 200px !important;
  max-width: 200px !important;
}
</style>

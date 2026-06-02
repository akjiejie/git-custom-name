<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useMaterialStore } from '@/stores/material'
import { useCategoryStore } from '@/stores/category'
import { useSupplierStore } from '@/stores/supplier'
import { useAuthStore } from '@/stores/auth'
import { materialApi } from '@/services/material'
import type { Material } from '@/types'

const materialStore = useMaterialStore()
const categoryStore = useCategoryStore()
const supplierStore = useSupplierStore()
const authStore = useAuthStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const dialogPhoto = ref(false)
const search = ref('')
const previewPhoto = ref('')
const uploading = ref(false)
const photoInput = ref<HTMLInputElement | null>(null)

const headers = ref([
  { title: '照片', key: 'photo', align: 'start', width: '100px' },
  { title: '物料编码', key: 'code', align: 'start' },
  { title: '物料名称', key: 'name', align: 'start' },
  { title: '类别', key: 'categoryName', align: 'start' },
  { title: '规格型号', key: 'specification', align: 'start' },
  { title: '单位', key: 'unit', align: 'start' },
  { title: '单价', key: 'price', align: 'start' },
  { title: '供应商', key: 'supplierName', align: 'start' },
  { title: '最低库存', key: 'minStock', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const editedItem = ref<Material>({
  id: 0,
  code: '',
  name: '',
  categoryId: 0,
  categoryName: '',
  childCategoryId: undefined,
  specification: '',
  unit: '',
  price: 0,
  supplierId: 0,
  supplierName: '',
  minStock: 0,
  createdAt: '',
  updatedAt: '',
  photo: undefined,
})

const defaultItem = ref<Material>({
  id: 0,
  code: '',
  name: '',
  categoryId: 0,
  categoryName: '',
  childCategoryId: undefined,
  specification: '',
  unit: '',
  price: 0,
  supplierId: 0,
  supplierName: '',
  minStock: 0,
  createdAt: '',
  updatedAt: '',
  photo: undefined,
})

const editedIndex = ref(-1)

const loadData = async () => {
  await Promise.all([
    materialStore.fetchMaterials(),
    categoryStore.fetchCategories(),
    supplierStore.fetchSuppliers(),
  ])
  console.log('数据加载完成')
  console.log('分类数据:', categoryStore.categories)
  console.log('活跃分类:', categoryStore.activeCategories)
  // 检查第一个分类的详细信息
  if (categoryStore.categories.length > 0) {
    console.log('第一个分类的详细信息:', categoryStore.categories[0])
  }
  // 检查物料数据的照片路径
  if (materialStore.materials.length > 0) {
    console.log('第一个物料的详细信息:', materialStore.materials[0])
    console.log('第一个物料的照片路径:', materialStore.materials[0].photo)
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

const categoryOptions = computed(() => {
  console.log('所有分类数据:', categoryStore.categories)
  console.log('活跃分类数据:', categoryStore.activeCategories)
  const options = categoryStore.activeCategories.map((c) => ({
    title: c.name,
    value: c.id,
  }))
  console.log('分类选项:', options)
  return options
})

const supplierOptions = computed(() => {
  return supplierStore.suppliers
    .filter((s) => s.status === 'ACTIVE')
    .map((s) => ({
      title: s.name,
      value: s.id,
    }))
})

const parentCategoryOptions = computed(() => {
  return categoryStore.categories
    .filter((c) => c.level === 1 && c.status === 'ACTIVE')
    .map((c) => ({
      title: c.name,
      value: c.id,
    }))
})

const childCategoryOptions = computed(() => {
  if (!parentCategoryId.value) return []
  return categoryStore.categories
    .filter((c) => c.parentId === parentCategoryId.value && c.status === 'ACTIVE')
    .map((c) => ({
      title: c.name,
      value: c.id,
    }))
})

const getCategoryName = (categoryId: number) => {
  const category = categoryStore.categories.find((c) => c.id === categoryId)
  if (category) {
    // 如果是子分类，显示"父分类名称-子分类名称"格式
    if (category.parentId) {
      const parentCategory = categoryStore.categories.find((c) => c.id === category.parentId)
      if (parentCategory) {
        return `${parentCategory.name}-${category.name}`
      }
    }
    // 如果是父分类，直接显示名称
    return category.name
  }
  return '-'
}

const getSupplierName = (supplierId: number) => {
  const supplier = supplierStore.suppliers.find((s) => s.id === supplierId)
  return supplier?.name || '-'
}

// 用于存储父分类ID的临时变量
const parentCategoryId = ref<number>(0)

const handleParentCategoryChange = (parentId: number) => {
  // 保存父分类ID
  parentCategoryId.value = parentId
  // 重置子分类选择
  editedItem.value.childCategoryId = undefined
  // 直接选择父分类时，使用父分类ID
  editedItem.value.categoryId = parentId
  // 设置分类名称为父分类名称
  const parentCategory = categoryStore.categories.find((c) => c.id === parentId)
  if (parentCategory) {
    editedItem.value.categoryName = parentCategory.name
  }
}

const handleChildCategoryChange = (childId: number) => {
  // 保存子分类ID
  editedItem.value.childCategoryId = childId
  // 获取父分类和子分类的名称
  const childCategory = categoryStore.categories.find((c) => c.id === childId)
  if (childCategory && childCategory.parentId) {
    const parentCategory = categoryStore.categories.find((c) => c.id === childCategory.parentId)
    if (parentCategory) {
      // 设置分类ID为子分类ID
      editedItem.value.categoryId = childId
      // 设置分类名称为"父分类-子分类"格式
      editedItem.value.categoryName = `${parentCategory.name}-${childCategory.name}`
    }
  }
}

const checkManagerPermission = () => {
  if (
    !authStore.hasPermission('MATERIAL_UPDATE') &&
    !authStore.hasPermission('MATERIAL_CREATE') &&
    !authStore.hasPermission('MATERIAL_DELETE')
  ) {
    alert('权限不足，请向管理员申请权限')
    return false
  }
  return true
}

const editItem = (item: Material) => {
  if (!authStore.hasPermission('MATERIAL_UPDATE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = materialStore.materials.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const openAddDialog = () => {
  if (!authStore.hasPermission('MATERIAL_CREATE')) {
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
  const maxNum = materialStore.materials.reduce((max, material) => {
    const match = material.code.match(/MAT(\d+)/)
    return match ? Math.max(max, parseInt(match[1])) : max
  }, 0)
  const newNum = maxNum + 1
  return `MAT${newNum.toString().padStart(3, '0')}`
}

const deleteItem = (item: Material) => {
  if (!authStore.hasPermission('MATERIAL_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  editedIndex.value = materialStore.materials.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const deleteItemConfirm = async () => {
  if (!authStore.hasPermission('MATERIAL_DELETE')) {
    alert('权限不足，请向管理员申请权限')
    return
  }
  await materialStore.deleteMaterial(editedItem.value.id)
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
    if (!authStore.hasPermission('MATERIAL_UPDATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await materialStore.updateMaterial(editedItem.value.id, editedItem.value)
  } else {
    if (!authStore.hasPermission('MATERIAL_CREATE')) {
      alert('权限不足，请向管理员申请权限')
      return
    }
    await materialStore.addMaterial(editedItem.value)
  }
  close()
}

const filteredMaterials = computed(() => {
  if (!search.value) return materialStore.materials
  return materialStore.materials.filter(
    (item) =>
      item.name.toLowerCase().includes(search.value.toLowerCase()) ||
      item.code.toLowerCase().includes(search.value.toLowerCase()),
  )
})

const handlePhotoUpload = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    uploading.value = true
    try {
      // 1. 上传到服务器并获取路径
      const formData = new FormData()
      formData.append('file', file)

      // 直接使用axios上传，避免API拦截器的影响
      const axios = (await import('axios')).default
      const response = await axios.post(
        'http://localhost:8080/api/materials/upload-photo',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
          },
        },
      )

      // 2. 处理响应
      if (response.status === 200 && response.data && response.data.data) {
        const fileUrl = response.data.data
        // 保存路径，用于保存到数据库
        editedItem.value.photo = fileUrl
      } else {
        throw new Error('上传失败: 无效的响应')
      }
    } catch (error) {
      console.error('上传照片失败:', error)
    } finally {
      uploading.value = false
    }
  }
}

const showPhotoPreview = (photo: string) => {
  // 确保预览时使用完整的URL
  if (photo && !photo.startsWith('http')) {
    previewPhoto.value = `http://localhost:8080${photo}`
  } else {
    previewPhoto.value = photo
  }
  dialogPhoto.value = true
}

const removePhoto = () => {
  editedItem.value.photo = undefined
}
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">物料管理</span>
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
          新增物料
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredMaterials"
        :loading="materialStore.loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.photo="{ item }">
          <v-avatar
            size="48"
            v-if="item.photo"
            class="cursor-pointer"
            @click="showPhotoPreview(item.photo)"
          >
            <v-img
              :src="
                item.photo && !item.photo.startsWith('http')
                  ? `http://localhost:8080${item.photo}`
                  : item.photo
              "
              cover
            ></v-img>
          </v-avatar>
          <v-avatar size="48" color="grey-lighten-2" v-else>
            <v-icon>mdi-image</v-icon>
          </v-avatar>
        </template>
        <template v-slot:item.categoryName="{ item }">
          {{ getCategoryName(item.categoryId) }}
        </template>
        <template v-slot:item.supplierName="{ item }">
          {{ getSupplierName(item.supplierId) }}
        </template>
        <template v-slot:item.price="{ item }"> ¥{{ item.price.toFixed(2) }} </template>
        <template v-slot:item.actions="{ item }">
          <v-icon size="small" class="me-2" @click="editItem(item)"> mdi-pencil </v-icon>
          <v-icon size="small" @click="deleteItem(item)"> mdi-delete </v-icon>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ editedIndex === -1 ? '新增物料' : '编辑物料' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12">
                <div class="mb-4">
                  <label class="text-subtitle-2 mb-2 d-block">物料照片</label>
                  <div class="d-flex align-center gap-4">
                    <div v-if="editedItem.photo" class="flex-1">
                      <v-card variant="outlined" class="p-3">
                        <v-card-text>{{ editedItem.photo }}</v-card-text>
                      </v-card>
                    </div>
                    <v-avatar size="120" color="grey-lighten-2" v-else>
                      <v-icon size="64">mdi-image</v-icon>
                    </v-avatar>
                    <div class="d-flex flex-column gap-2">
                      <v-btn
                        color="primary"
                        variant="outlined"
                        prepend-icon="mdi-upload"
                        @click="photoInput?.click()"
                        :loading="uploading"
                      >
                        {{ editedItem.photo ? '更换照片' : '上传照片' }}
                      </v-btn>
                      <v-btn
                        v-if="editedItem.photo"
                        color="error"
                        variant="outlined"
                        prepend-icon="mdi-delete"
                        @click="removePhoto"
                      >
                        删除照片
                      </v-btn>
                      <input
                        ref="photoInput"
                        type="file"
                        accept="image/*"
                        style="display: none"
                        @change="handlePhotoUpload"
                      />
                    </div>
                  </div>
                </div>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.code"
                  label="物料编码"
                  variant="outlined"
                  readonly
                  disabled
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.name"
                  label="物料名称"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model.number="parentCategoryId"
                  :items="parentCategoryOptions"
                  label="父分类"
                  variant="outlined"
                  @update:model-value="handleParentCategoryChange"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6" v-if="childCategoryOptions.length > 0">
                <v-select
                  v-model.number="editedItem.childCategoryId"
                  :items="childCategoryOptions"
                  label="子分类"
                  variant="outlined"
                  @update:model-value="handleChildCategoryChange"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.specification"
                  label="规格型号"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.unit"
                  label="单位"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model.number="editedItem.price"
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
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model.number="editedItem.minStock"
                  label="最低库存"
                  type="number"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <v-textarea
                  v-model="editedItem.description"
                  label="描述"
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
        <v-card-text>确定要删除这个物料吗？</v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeDelete">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="deleteItemConfirm">删除</v-btn>
          <v-spacer></v-spacer>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogPhoto" max-width="800px">
      <v-card>
        <v-card-title>
          <span class="text-h5">照片预览</span>
        </v-card-title>
        <v-card-text>
          <v-img :src="previewPhoto" max-height="600px" contain></v-img>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="dialogPhoto = false">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.v-container {
  max-width: 1400px;
}

.cursor-pointer {
  cursor: pointer;
}

.gap-2 {
  gap: 8px;
}

.gap-4 {
  gap: 16px;
}
</style>

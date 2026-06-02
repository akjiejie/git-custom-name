<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { useUserStore } from '@/stores/user'
import { useAuthStore } from '@/stores/auth'
import type { User } from '@/types'

interface Module {
  id: number
  code: string
  name: string
  description: string
  sortOrder: number
  status: boolean
}

interface Permission {
  id: number
  moduleId: number
  code: string
  name: string
  description: string
  sortOrder: number
  status: boolean
}

interface UserPermission {
  id: number
  userId: number
  permissionId: number
  grantedBy: number
  grantedAt: string
}

const userStore = useUserStore()
const authStore = useAuthStore()
const dialog = ref(false)
const dialogDelete = ref(false)
const dialogPassword = ref(false)
const dialogResetPassword = ref(false)
const dialogPermissions = ref(false)
const search = ref('')

const modules = ref<Module[]>([])
const permissions = ref<Permission[]>([])
const userPermissions = ref<UserPermission[]>([])
const selectedPermissions = ref<number[]>([])
const headers = ref([
  { title: '用户名', key: 'username', align: 'start' },
  { title: '姓名', key: 'name', align: 'start' },
  { title: '邮箱', key: 'email', align: 'start' },
  { title: '电话', key: 'phone', align: 'start' },
  { title: '角色', key: 'role', align: 'start' },
  { title: '部门', key: 'department', align: 'start' },
  { title: '状态', key: 'status', align: 'start' },
  { title: '最后登录', key: 'lastLoginAt', align: 'start' },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const editedItem = ref<User>({
  id: 0,
  username: '',
  password: '',
  name: '',
  email: '',
  phone: '',
  role: 'VIEWER',
  department: '',
  status: 'ACTIVE',
  createdAt: '',
  updatedAt: '',
})

const defaultItem = ref<User>({
  id: 0,
  username: '',
  password: '',
  name: '',
  email: '',
  phone: '',
  role: 'VIEWER',
  department: '',
  status: 'ACTIVE',
  createdAt: '',
  updatedAt: '',
})

const editedIndex = ref(-1)
const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const loadData = () => {
  userStore.fetchUsers()
}

onMounted(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

onActivated(async () => {
  await authStore.loadUserPermissions()
  loadData()
})

const checkAdminPermission = () => {
  const userRole = authStore.user?.role
  if (!userRole || userRole !== 'ADMIN') {
    alert('权限不足，只有管理员才能执行此操作')
    return false
  }
  return true
}

const editItem = (item: User) => {
  if (!checkAdminPermission()) return
  editedIndex.value = userStore.users.indexOf(item)
  editedItem.value = { ...item }
  dialog.value = true
}

const deleteItem = (item: User) => {
  if (!checkAdminPermission()) return
  editedIndex.value = userStore.users.indexOf(item)
  editedItem.value = { ...item }
  dialogDelete.value = true
}

const deleteItemConfirm = async () => {
  if (!checkAdminPermission()) return
  await userStore.deleteUser(editedItem.value.id)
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
  if (!checkAdminPermission()) return
  if (editedIndex.value > -1) {
    await userStore.updateUser(editedItem.value.id, editedItem.value)
  } else {
    await userStore.addUser(editedItem.value)
  }
  close()
}

const openPasswordDialog = (item: User) => {
  editedIndex.value = userStore.users.indexOf(item)
  editedItem.value = { ...item }
  passwordForm.value = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
  dialogPassword.value = true
}

const closePasswordDialog = () => {
  dialogPassword.value = false
  passwordForm.value = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
}

const changePassword = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    alert('两次输入的密码不一致')
    return
  }
  try {
    await userStore.changePassword(
      editedItem.value.id,
      passwordForm.value.oldPassword,
      passwordForm.value.newPassword,
    )
    alert('密码修改成功')
    closePasswordDialog()
  } catch (error) {
    alert('原始密码输入错误，请重新输入')
  }
}

const resetPassword = async (item: User) => {
  if (!checkAdminPermission()) return
  editedItem.value = { ...item }
  dialogResetPassword.value = true
}

const resetPasswordConfirm = async () => {
  await userStore.resetPassword(editedItem.value.id)
  alert('密码已重置为默认密码：123456')
  dialogResetPassword.value = false
}

const closeResetPasswordDialog = () => {
  dialogResetPassword.value = false
}

const toggleStatus = async (item: User) => {
  if (!checkAdminPermission()) return
  const newStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  await userStore.updateUserStatus(item.id, newStatus)
}

const checkManagerPermission = () => {
  const userRole = authStore.user?.role
  if (!userRole || (userRole !== 'ADMIN' && userRole !== 'MANAGER')) {
    alert('权限不足，请向管理员申请权限')
    return false
  }
  return true
}

const loadModules = async () => {
  try {
    const response = await fetch('http://localhost:8080/api/modules/active', {
      headers: {
        Authorization: `Bearer ${authStore.token}`,
      },
    })
    const data = await response.json()
    if (data.code === 200) {
      modules.value = data.data
    }
  } catch (error) {
    console.error('加载模块失败:', error)
  }
}

const loadPermissions = async () => {
  try {
    const response = await fetch('http://localhost:8080/api/permissions/active', {
      headers: {
        Authorization: `Bearer ${authStore.token}`,
      },
    })
    const data = await response.json()
    if (data.code === 200) {
      permissions.value = data.data
    }
  } catch (error) {
    console.error('加载权限失败:', error)
  }
}

const loadUserPermissions = async (userId: number) => {
  try {
    const response = await fetch(`http://localhost:8080/api/user-permissions/user/${userId}`, {
      headers: {
        Authorization: `Bearer ${authStore.token}`,
      },
    })
    const data = await response.json()
    if (data.code === 200) {
      userPermissions.value = data.data
      selectedPermissions.value = userPermissions.value.map((up) => up.permissionId)
    }
  } catch (error) {
    console.error('加载用户权限失败:', error)
  }
}

const openPermissionsDialog = async (item: User) => {
  if (!checkManagerPermission()) return
  if (item.role === 'ADMIN') {
    alert('不能修改管理员的权限')
    return
  }
  editedItem.value = { ...item }
  await loadModules()
  await loadPermissions()
  await loadUserPermissions(item.id)
  dialogPermissions.value = true
}

const closePermissionsDialog = () => {
  dialogPermissions.value = false
  selectedPermissions.value = []
  userPermissions.value = []
}

const savePermissions = async () => {
  if (!checkAdminPermission()) return
  try {
    const currentPermissions = userPermissions.value.map((up) => up.permissionId)
    const toAdd = selectedPermissions.value.filter((id) => !currentPermissions.includes(id))
    const toRemove = currentPermissions.filter((id) => !selectedPermissions.value.includes(id))

    if (toAdd.length > 0) {
      const grantedBy = authStore.user?.id || 1
      const response = await fetch('http://localhost:8080/api/user-permissions/batch', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authStore.token}`,
        },
        body: JSON.stringify({
          userId: editedItem.value.id,
          permissionIds: toAdd,
          grantedBy: grantedBy,
        }),
      })
      const data = await response.json()
      if (data.code !== 200) {
        throw new Error('添加权限失败')
      }
    }

    if (toRemove.length > 0) {
      const response = await fetch('http://localhost:8080/api/user-permissions/batch', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authStore.token}`,
        },
        body: JSON.stringify({
          userId: editedItem.value.id,
          permissionIds: toRemove,
        }),
      })
      const data = await response.json()
      if (data.code !== 200) {
        throw new Error('移除权限失败')
      }
    }

    alert('权限分配成功，请让用户重新登录以更新权限')
    closePermissionsDialog()
  } catch (error) {
    console.error('保存权限失败:', error)
    alert('保存权限失败，请重试')
  }
}

const getPermissionsByModule = (moduleId: number) => {
  return permissions.value.filter((p) => p.moduleId === moduleId)
}

const isModuleAllSelected = (moduleId: number) => {
  const modulePermissions = getPermissionsByModule(moduleId)
  if (modulePermissions.length === 0) return false
  return modulePermissions.every((p) => selectedPermissions.value.includes(p.id))
}

const isModuleIndeterminate = (moduleId: number) => {
  const modulePermissions = getPermissionsByModule(moduleId)
  if (modulePermissions.length === 0) return false
  const selectedCount = modulePermissions.filter((p) =>
    selectedPermissions.value.includes(p.id),
  ).length
  return selectedCount > 0 && selectedCount < modulePermissions.length
}

const toggleModulePermissions = (moduleId: number) => {
  const modulePermissions = getPermissionsByModule(moduleId)
  const allSelected = isModuleAllSelected(moduleId)
  if (allSelected) {
    selectedPermissions.value = selectedPermissions.value.filter(
      (id) => !modulePermissions.some((p) => p.id === id),
    )
  } else {
    const newSelections = [...selectedPermissions.value]
    modulePermissions.forEach((p) => {
      if (!newSelections.includes(p.id)) {
        newSelections.push(p.id)
      }
    })
    selectedPermissions.value = newSelections
  }
}

const getStatusColor = (status: string) => {
  return status === 'ACTIVE' ? 'success' : 'error'
}

const getStatusText = (status: string) => {
  return status === 'ACTIVE' ? '活跃' : '停用'
}

const getRoleColor = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return 'error'
    case 'MANAGER':
      return 'warning'
    case 'OPERATOR':
      return 'info'
    case 'VIEWER':
      return 'grey'
    default:
      return 'default'
  }
}

const getRoleText = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return '管理员'
    case 'MANAGER':
      return '经理'
    case 'OPERATOR':
      return '操作员'
    case 'VIEWER':
      return '查看者'
    default:
      return role
  }
}

const filteredUsers = computed(() => {
  let users = userStore.users

  if (authStore.user?.role !== 'ADMIN') {
    users = users.filter((user) => user.id === authStore.user?.id)
  }

  if (search.value) {
    users = users.filter(
      (item) =>
        item.name.toLowerCase().includes(search.value.toLowerCase()) ||
        item.username.toLowerCase().includes(search.value.toLowerCase()) ||
        item.email.toLowerCase().includes(search.value.toLowerCase()),
    )
  }

  return users
})
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">用户管理</span>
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
        <v-btn
          v-if="authStore.user?.role === 'ADMIN'"
          color="primary"
          class="ml-4"
          @click="dialog = true"
        >
          <v-icon start>mdi-plus</v-icon>
          新增用户
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredUsers"
        :loading="userStore.loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.role="{ item }">
          <v-chip :color="getRoleColor(item.role)" size="small">
            {{ getRoleText(item.role) }}
          </v-chip>
        </template>
        <template v-slot:item.status="{ item }">
          <v-chip :color="getStatusColor(item.status)" size="small">
            {{ getStatusText(item.status) }}
          </v-chip>
        </template>
        <template v-slot:item.lastLoginAt="{ item }">
          {{ item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : '从未登录' }}
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn size="small" color="info" variant="text" @click="openPasswordDialog(item)">
            <v-icon size="small">mdi-key</v-icon>
          </v-btn>
          <template v-if="authStore.user?.role === 'ADMIN' && item.role !== 'ADMIN'">
            <v-btn size="small" color="primary" variant="text" @click="openPermissionsDialog(item)">
              <v-icon size="small">mdi-shield-account</v-icon>
            </v-btn>
          </template>
          <template v-if="authStore.user?.role === 'ADMIN'">
            <v-btn size="small" color="warning" variant="text" @click="resetPassword(item)">
              <v-icon size="small">mdi-lock-reset</v-icon>
            </v-btn>
            <v-btn
              size="small"
              :color="item.status === 'ACTIVE' ? 'error' : 'success'"
              variant="text"
              @click="toggleStatus(item)"
            >
              <v-icon size="small">
                {{ item.status === 'ACTIVE' ? 'mdi-account-off' : 'mdi-account-check' }}
              </v-icon>
            </v-btn>
            <v-icon size="small" class="me-2" @click="editItem(item)"> mdi-pencil </v-icon>
            <v-icon size="small" @click="deleteItem(item)"> mdi-delete </v-icon>
          </template>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="600px">
      <v-card>
        <v-card-title>
          <span class="text-h5">{{ editedIndex === -1 ? '新增用户' : '编辑用户' }}</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.username"
                  label="用户名"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.name"
                  label="姓名"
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
                <v-text-field
                  v-model="editedItem.phone"
                  label="电话"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-select
                  v-model="editedItem.role"
                  :items="[
                    { title: '管理员', value: 'ADMIN' },
                    { title: '经理', value: 'MANAGER' },
                    { title: '操作员', value: 'OPERATOR' },
                    { title: '查看者', value: 'VIEWER' },
                  ]"
                  label="角色"
                  variant="outlined"
                ></v-select>
              </v-col>
              <v-col cols="12" sm="6" md="6">
                <v-text-field
                  v-model="editedItem.department"
                  label="部门"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12" sm="6" md="6" v-if="editedIndex === -1">
                <v-text-field
                  v-model="editedItem.password"
                  label="密码"
                  type="password"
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
        <v-card-text>确定要删除这个用户吗？删除后该用户将无法登录系统。</v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeDelete">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="deleteItemConfirm">删除</v-btn>
          <v-spacer></v-spacer>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogPassword" max-width="500px">
      <v-card>
        <v-card-title>
          <span class="text-h5">修改密码</span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12">
                <div class="mb-2"><strong>用户：</strong>{{ editedItem.name }}</div>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="passwordForm.oldPassword"
                  label="旧密码"
                  type="password"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="passwordForm.newPassword"
                  label="新密码"
                  type="password"
                  variant="outlined"
                ></v-text-field>
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="passwordForm.confirmPassword"
                  label="确认新密码"
                  type="password"
                  variant="outlined"
                ></v-text-field>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closePasswordDialog">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="changePassword">保存</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogResetPassword" max-width="500px">
      <v-card>
        <v-card-title>
          <span class="text-h5">重置密码</span>
        </v-card-title>
        <v-card-text>
          确定要重置用户
          <strong>{{ editedItem.name }}</strong> 的密码吗？密码将被重置为默认密码：<strong
            >123456</strong
          >
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closeResetPasswordDialog">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="resetPasswordConfirm">确定</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dialogPermissions" max-width="1000px">
      <v-card>
        <v-card-title>
          <span class="text-h5">权限分配 - {{ editedItem.name }}</span>
        </v-card-title>
        <v-card-text style="max-height: 70vh; overflow-y: auto">
          <v-row>
            <v-col v-for="module in modules" :key="module.id" cols="12" sm="6" md="4">
              <v-card variant="elevated" class="pa-3 h-100" color="grey-lighten-4">
                <div class="d-flex align-center mb-2">
                  <v-checkbox
                    :label="module.name"
                    :model-value="isModuleAllSelected(module.id)"
                    :indeterminate="isModuleIndeterminate(module.id)"
                    density="compact"
                    hide-details
                    color="primary"
                    @update:model-value="toggleModulePermissions(module.id)"
                  ></v-checkbox>
                </div>
                <v-divider class="mb-2"></v-divider>
                <v-row dense>
                  <v-col
                    v-for="permission in getPermissionsByModule(module.id)"
                    :key="permission.id"
                    cols="6"
                  >
                    <v-checkbox
                      :label="permission.name"
                      :model-value="selectedPermissions.includes(permission.id)"
                      density="compact"
                      hide-details
                      color="primary"
                      @update:model-value="
                        selectedPermissions.includes(permission.id)
                          ? (selectedPermissions = selectedPermissions.filter(
                              (id) => id !== permission.id,
                            ))
                          : selectedPermissions.push(permission.id)
                      "
                    ></v-checkbox>
                  </v-col>
                </v-row>
              </v-card>
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="closePermissionsDialog">取消</v-btn>
          <v-btn color="blue-darken-1" variant="text" @click="savePermissions">保存</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { operationLogApi } from '@/services/operation-log'

interface OperationLog {
  id: number
  userId: number
  username: string
  module: string
  action: string
  targetType: string
  targetId: number
  targetName: string
  details: string
  previousData: string
  newData: string
  ipAddress: string
  userAgent: string
  result: string
  errorMessage: string
  createdAt: string
}

interface ModuleOption {
  title: string
  value: string
}

interface ActionOption {
  title: string
  value: string
}

const authStore = useAuthStore()
const search = ref('')
const selectedModule = ref<string | null>(null)
const selectedAction = ref<string | null>(null)
const startDate = ref<string | null>(null)
const endDate = ref<string | null>(null)
const logs = ref<OperationLog[]>([])
const loading = ref(false)
const totalItems = ref(0)
const page = ref(1)
const itemsPerPage = ref(20)
const showDetailDialog = ref(false)
const showRollbackDialog = ref(false)
const selectedLog = ref<OperationLog | null>(null)

const moduleOptions: ModuleOption[] = [
  { title: '全部模块', value: '' },
  { title: '用户管理', value: 'USER' },
  { title: '物料管理', value: 'MATERIAL' },
  { title: '分类管理', value: 'CATEGORY' },
  { title: '供应商管理', value: 'SUPPLIER' },
  { title: '入库管理', value: 'INBOUND' },
  { title: '出库管理', value: 'OUTBOUND' },
  { title: '仓库管理', value: 'WAREHOUSE' },
  { title: '权限管理', value: 'PERMISSION' },
  { title: '库存管理', value: 'INVENTORY' },
]

const actionOptions: ActionOption[] = [
  { title: '全部操作', value: '' },
  { title: '创建', value: 'CREATE' },
  { title: '更新', value: 'UPDATE' },
  { title: '删除', value: 'DELETE' },
  { title: '审批通过', value: 'APPROVE' },
  { title: '审批拒绝', value: 'REJECT' },
  { title: '回滚', value: 'ROLLBACK' },
  { title: '登录', value: 'LOGIN' },
  { title: '退出登录', value: 'LOGOUT' },
]

const headers = ref([
  { title: '时间', key: 'createdAt', align: 'start', sortable: true },
  { title: '用户', key: 'username', align: 'start', sortable: true },
  { title: '模块', key: 'module', align: 'start', sortable: true },
  { title: '操作', key: 'action', align: 'start', sortable: true },
  { title: '目标', key: 'targetName', align: 'start', sortable: true },
  { title: '结果', key: 'result', align: 'center', sortable: true },
  { title: '操作', key: 'actions', align: 'center', sortable: false },
])

const moduleMap: Record<string, string> = {
  USER: '用户管理',
  MATERIAL: '物料管理',
  CATEGORY: '分类管理',
  SUPPLIER: '供应商管理',
  INBOUND: '入库管理',
  OUTBOUND: '出库管理',
  WAREHOUSE: '仓库管理',
  PERMISSION: '权限管理',
  INVENTORY: '库存管理',
}

const actionMap: Record<string, string> = {
  CREATE: '创建',
  UPDATE: '更新',
  DELETE: '删除',
  APPROVE: '审批通过',
  REJECT: '审批拒绝',
  ROLLBACK: '回滚',
  LOGIN: '登录',
  LOGOUT: '退出登录',
}

const getModuleText = (module: string) => moduleMap[module] || module
const getActionText = (action: string) => actionMap[action] || action

const getResultColor = (result: string) => {
  return result === 'SUCCESS' ? 'success' : 'error'
}

const getResultText = (result: string) => {
  return result === 'SUCCESS' ? '成功' : '失败'
}

const canRollback = (log: OperationLog) => {
  // 检查基本条件
  if (
    !(log.module === 'INBOUND' || log.module === 'OUTBOUND') ||
    log.action !== 'CREATE' ||
    log.result !== 'SUCCESS'
  ) {
    return false
  }

  // 检查是否已经回滚过（查找是否存在对应 targetId 的 ROLLBACK 操作）
  const hasRollbackLog = logs.value.some(
    (rollbackLog) =>
      rollbackLog.targetId === log.targetId &&
      rollbackLog.action === 'ROLLBACK' &&
      rollbackLog.result === 'SUCCESS',
  )

  return !hasRollbackLog
}

const loadLogs = async () => {
  loading.value = true
  try {
    const response = await operationLogApi.getLogs({
      module: selectedModule.value || undefined,
      action: selectedAction.value || undefined,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
      page: page.value - 1,
      size: itemsPerPage.value,
    })
    if (response.data.code === 200) {
      logs.value = response.data.data.content
      totalItems.value = response.data.data.totalElements
    }
  } catch (error) {
    console.error('加载日志失败:', error)
    // 检查是否是权限不足的错误
    if ((error as any)?.message?.includes('权限不足')) {
      alert('权限不足')
    } else {
      alert('加载日志失败')
    }
  } finally {
    loading.value = false
  }
}

const openDetailDialog = (log: OperationLog) => {
  selectedLog.value = log
  showDetailDialog.value = true
}

const openRollbackDialog = (log: OperationLog) => {
  selectedLog.value = log
  showRollbackDialog.value = true
}

const confirmRollback = async () => {
  if (!selectedLog.value) return

  try {
    const response = await operationLogApi.rollbackLog(selectedLog.value.id)
    if (response.data.code === 200) {
      alert('回滚成功')
      showRollbackDialog.value = false
      loadLogs()
    } else {
      alert(response.data.message || '回滚失败')
    }
  } catch (error) {
    console.error('回滚失败:', error)
    // 检查是否是权限不足的错误
    if ((error as any)?.response?.status === 403) {
      alert('权限不足，仅管理员可回滚操作')
    } else {
      alert('回滚失败')
    }
  }
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

const formatJson = (jsonStr: string | null) => {
  if (!jsonStr) return '-'
  try {
    return JSON.stringify(JSON.parse(jsonStr), null, 2)
  } catch {
    return jsonStr
  }
}

const filteredLogs = computed(() => {
  if (!search.value) return logs.value
  const keyword = search.value.toLowerCase()
  return logs.value.filter(
    (log) =>
      log.username.toLowerCase().includes(keyword) ||
      log.targetName?.toLowerCase().includes(keyword) ||
      log.details?.toLowerCase().includes(keyword),
  )
})

onMounted(() => {
  loadLogs()
})
</script>

<template>
  <v-container>
    <v-card>
      <v-card-title class="d-flex align-center pa-4">
        <span class="text-h5">操作日志</span>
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
          class="mr-4"
        ></v-text-field>
      </v-card-title>

      <v-card-text class="pa-4">
        <v-row class="mb-4">
          <v-col cols="12" sm="3">
            <v-select
              v-model="selectedModule"
              :items="moduleOptions"
              item-title="title"
              item-value="value"
              label="模块"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              @update:model-value="loadLogs"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="3">
            <v-select
              v-model="selectedAction"
              :items="actionOptions"
              item-title="title"
              item-value="value"
              label="操作类型"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              @update:model-value="loadLogs"
            ></v-select>
          </v-col>
          <v-col cols="12" sm="3">
            <v-text-field
              v-model="startDate"
              label="开始日期"
              type="datetime-local"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              @update:model-value="loadLogs"
            ></v-text-field>
          </v-col>
          <v-col cols="12" sm="3">
            <v-text-field
              v-model="endDate"
              label="结束日期"
              type="datetime-local"
              variant="outlined"
              density="compact"
              hide-details
              clearable
              @update:model-value="loadLogs"
            ></v-text-field>
          </v-col>
        </v-row>
      </v-card-text>

      <v-data-table
        :headers="headers"
        :items="filteredLogs"
        :loading="loading"
        item-value="id"
        :footer-props="{
          itemsPerPageText: '每页条数',
          pageText: '{0} - {1} 共 {2} 条',
        }"
      >
        <template v-slot:item.createdAt="{ item }">
          {{ formatDate(item.createdAt) }}
        </template>
        <template v-slot:item.module="{ item }">
          <v-chip :color="'primary'" size="small" variant="tonal">
            {{ getModuleText(item.module) }}
          </v-chip>
        </template>
        <template v-slot:item.action="{ item }">
          <v-chip :color="'info'" size="small" variant="tonal">
            {{ getActionText(item.action) }}
          </v-chip>
        </template>
        <template v-slot:item.targetName="{ item }">
          <div class="text-truncate" style="max-width: 200px">
            {{ item.targetName || '-' }}
          </div>
        </template>
        <template v-slot:item.result="{ item }">
          <v-chip :color="getResultColor(item.result)" size="small">
            {{ getResultText(item.result) }}
          </v-chip>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn size="small" color="info" variant="text" @click="openDetailDialog(item)">
            <v-icon size="small">mdi-eye</v-icon>
          </v-btn>
          <v-btn
            v-if="canRollback(item)"
            size="small"
            color="warning"
            variant="text"
            @click="openRollbackDialog(item)"
          >
            <v-icon size="small">mdi-undo</v-icon>
          </v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="showDetailDialog" max-width="800px">
      <v-card>
        <v-card-title>
          <span class="text-h5">日志详情</span>
        </v-card-title>
        <v-card-text>
          <v-container v-if="selectedLog">
            <v-row>
              <v-col cols="12" sm="6">
                <div class="detail-item"><strong>日志ID：</strong>{{ selectedLog.id }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>操作时间：</strong>{{ formatDate(selectedLog.createdAt) }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item"><strong>操作用户：</strong>{{ selectedLog.username }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item"><strong>用户ID：</strong>{{ selectedLog.userId }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>模块：</strong>{{ getModuleText(selectedLog.module) }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>操作类型：</strong>{{ getActionText(selectedLog.action) }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>目标类型：</strong>{{ selectedLog.targetType }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item"><strong>目标ID：</strong>{{ selectedLog.targetId }}</div>
              </v-col>
              <v-col cols="12">
                <div class="detail-item">
                  <strong>目标名称：</strong>{{ selectedLog.targetName || '-' }}
                </div>
              </v-col>
              <v-col cols="12">
                <div class="detail-item">
                  <strong>操作描述：</strong>{{ selectedLog.details || '-' }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>IP地址：</strong>{{ selectedLog.ipAddress || '-' }}
                </div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="detail-item">
                  <strong>操作结果：</strong>
                  <v-chip :color="getResultColor(selectedLog.result)" size="small">
                    {{ getResultText(selectedLog.result) }}
                  </v-chip>
                </div>
              </v-col>
              <v-col cols="12" v-if="selectedLog.errorMessage">
                <div class="detail-item text-error">
                  <strong>错误信息：</strong>{{ selectedLog.errorMessage }}
                </div>
              </v-col>
              <v-col cols="12">
                <v-divider class="my-2"></v-divider>
                <div class="detail-item">
                  <strong>操作前数据：</strong>
                  <pre class="json-data">{{ formatJson(selectedLog.previousData) }}</pre>
                </div>
              </v-col>
              <v-col cols="12">
                <div class="detail-item">
                  <strong>操作后数据：</strong>
                  <pre class="json-data">{{ formatJson(selectedLog.newData) }}</pre>
                </div>
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="showDetailDialog = false">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showRollbackDialog" max-width="500px">
      <v-card>
        <v-card-title>
          <span class="text-h5">确认回滚</span>
        </v-card-title>
        <v-card-text>
          <div v-if="selectedLog">
            <p class="mb-2">确定要回滚以下操作吗？</p>
            <v-alert type="warning" variant="tonal" class="mb-2">
              <strong>操作：</strong>{{ getActionText(selectedLog.action) }}
              {{ getModuleText(selectedLog.module) }}<br />
              <strong>目标：</strong>{{ selectedLog.targetName }}<br />
              <strong>时间：</strong>{{ formatDate(selectedLog.createdAt) }}
            </v-alert>
            <p class="text-error">注意：回滚操作将恢复库存数据，该操作不可撤销！</p>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue-darken-1" variant="text" @click="showRollbackDialog = false"
            >取消</v-btn
          >
          <v-btn color="warning" variant="text" @click="confirmRollback">确认回滚</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.detail-item {
  margin-bottom: 8px;
}
.json-data {
  background-color: #f5f5f5;
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  margin-top: 8px;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>

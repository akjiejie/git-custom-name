<script setup lang="ts">
import { ref, onMounted, onActivated, nextTick, computed } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { useMaterialStore } from '@/stores/material'
import { useInventoryStore } from '@/stores/inventory'
import { useInboundStore } from '@/stores/inbound'
import { useOutboundStore } from '@/stores/outbound'
import { operationLogApi, type OperationLog } from '@/services/operation-log'

const router = useRouter()

// 初始化各个store
const materialStore = useMaterialStore()
const inventoryStore = useInventoryStore()
const inboundStore = useInboundStore()
const outboundStore = useOutboundStore()

// 计算属性获取实际数据
const totalMaterials = computed(() => materialStore.materials.length)
const totalInventory = computed(() => {
  return inventoryStore.inventory.reduce((sum, item) => sum + item.quantity, 0)
})
const monthlyInbound = computed(() => {
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  return inboundStore.inboundRecords
    .filter((record) => {
      const recordDate = new Date(record.inboundDate)
      return (
        recordDate.getMonth() + 1 === currentMonth &&
        recordDate.getFullYear() === currentYear &&
        record.status !== 'CANCELLED'
      )
    })
    .reduce((sum, record) => sum + record.quantity, 0)
})
const monthlyOutbound = computed(() => {
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  return outboundStore.outboundRecords
    .filter((record) => {
      const recordDate = new Date(record.outboundDate)
      return (
        recordDate.getMonth() + 1 === currentMonth &&
        recordDate.getFullYear() === currentYear &&
        record.status !== 'CANCELLED'
      )
    })
    .reduce((sum, record) => sum + record.quantity, 0)
})

const recentLogs = ref<OperationLog[]>([])

const recentActivities = computed(() => {
  const activities = recentLogs.value.map((log) => {
    return {
      id: log.id,
      type: getLogType(log.module, log.action),
      message: log.details,
      time: formatTime(log.createdAt),
    }
  })
  return activities
})

const getLogType = (module: string, action: string) => {
  if (module === 'INBOUND') {
    return action === 'ROLLBACK' ? 'warning' : 'inbound'
  }
  if (module === 'OUTBOUND') {
    return action === 'ROLLBACK' ? 'warning' : 'outbound'
  }
  if (module === 'MATERIAL' || module === 'CATEGORY' || module === 'SUPPLIER') {
    return action === 'DELETE' ? 'warning' : 'info'
  }
  if (action === 'APPROVE' || action === 'REJECT') {
    return 'warning'
  }
  if (action === 'LOGIN' || action === 'LOGOUT') {
    return 'info'
  }
  return 'info'
}

// 格式化时间
const formatTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return date.toLocaleDateString()
}

const quickActions = ref([
  { title: '新增物料', icon: 'mdi-plus-circle', color: 'primary', path: '/materials' },
  { title: '物料分类', icon: 'mdi-folder-multiple', color: 'info', path: '/categories' },
  { title: '入库登记', icon: 'mdi-arrow-down-bold-circle', color: 'success', path: '/inbound' },
  { title: '出库登记', icon: 'mdi-arrow-up-bold-circle', color: 'error', path: '/outbound' },
  { title: '库存查询', icon: 'mdi-warehouse', color: 'warning', path: '/inventory' },
  { title: '用户管理', icon: 'mdi-account-group', color: 'purple', path: '/users' },
])

const overviewChartRef = ref<HTMLElement>()

const initOverviewChart = () => {
  if (!overviewChartRef.value) return

  // 准备近30天的数据
  const days = 30
  const dates = []
  const inboundData = Array(days).fill(0)
  const outboundData = Array(days).fill(0)

  // 生成近30天的日期
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    dates.push(`${date.getDate()}日`)
  }

  // 统计入库数据
  inboundStore.inboundRecords.forEach((record) => {
    const recordDate = new Date(record.inboundDate)
    const today = new Date()
    const diffDays = Math.floor((today.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < days && record.status !== 'CANCELLED') {
      const index = days - 1 - diffDays
      inboundData[index] += record.quantity
    }
  })

  // 统计出库数据
  outboundStore.outboundRecords.forEach((record) => {
    const recordDate = new Date(record.outboundDate)
    const today = new Date()
    const diffDays = Math.floor((today.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < days && record.status !== 'CANCELLED') {
      const index = days - 1 - diffDays
      outboundData[index] += record.quantity
    }
  })

  const chart = echarts.init(overviewChartRef.value)
  const option = {
    title: {
      text: '近30天出入库趋势',
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['入库', '出库'],
      top: 30,
    },
    xAxis: {
      type: 'category',
      data: dates,
    },
    yAxis: {
      type: 'value',
      name: '数量',
    },
    series: [
      {
        name: '入库',
        type: 'line',
        data: inboundData,
        smooth: true,
        itemStyle: { color: '#4CAF50' },
      },
      {
        name: '出库',
        type: 'line',
        data: outboundData,
        smooth: true,
        itemStyle: { color: '#F44336' },
      },
    ],
  }
  chart.setOption(option)

  window.addEventListener('resize', () => {
    chart.resize()
  })
}

const loadData = async () => {
  await materialStore.fetchMaterials()
  await inventoryStore.fetchInventory()
  await inboundStore.fetchInboundRecords()
  await outboundStore.fetchOutboundRecords()

  try {
    const response = await operationLogApi.getRecentLogs(5)
    if (response.data.code === 200) {
      recentLogs.value = response.data.data
    }
  } catch (error) {
    console.error('Failed to load recent logs:', error)
  }
}

onMounted(async () => {
  await loadData()
  await nextTick()
  initOverviewChart()
})

onActivated(async () => {
  await loadData()
  await nextTick()
  initOverviewChart()
})

const navigateTo = (path: string) => {
  router.push(path)
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'inbound':
      return 'mdi-arrow-down-bold'
    case 'outbound':
      return 'mdi-arrow-up-bold'
    case 'warning':
      return 'mdi-alert'
    default:
      return 'mdi-information'
  }
}

const getActivityColor = (type: string) => {
  switch (type) {
    case 'inbound':
      return 'success'
    case 'outbound':
      return 'error'
    case 'warning':
      return 'warning'
    default:
      return 'info'
  }
}
</script>

<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">欢迎使用光伏物料管理系统</h1>
      </v-col>
    </v-row>

    <v-row class="mb-6">
      <v-col cols="12" sm="6" md="3">
        <v-card
          color="primary"
          theme="dark"
          class="cursor-pointer"
          @click="navigateTo('/materials')"
        >
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalMaterials }}</div>
              <div class="text-subtitle-1">物料种类</div>
            </div>
            <v-icon size="64">mdi-package-variant</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card
          color="success"
          theme="dark"
          class="cursor-pointer"
          @click="navigateTo('/inventory')"
        >
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalInventory.toLocaleString() }}</div>
              <div class="text-subtitle-1">库存总量</div>
            </div>
            <v-icon size="64">mdi-warehouse</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card color="warning" theme="dark" class="cursor-pointer" @click="navigateTo('/inbound')">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ monthlyInbound }}</div>
              <div class="text-subtitle-1">本月入库</div>
            </div>
            <v-icon size="64">mdi-arrow-down-bold</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <v-card color="error" theme="dark" class="cursor-pointer" @click="navigateTo('/outbound')">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ monthlyOutbound }}</div>
              <div class="text-subtitle-1">本月出库</div>
            </div>
            <v-icon size="64">mdi-arrow-up-bold</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mb-6">
      <v-col cols="12">
        <h2 class="text-h5 mb-4">快捷操作</h2>
      </v-col>
      <v-col v-for="action in quickActions" :key="action.title" cols="12" sm="6" md="3">
        <v-card
          :color="action.color"
          theme="dark"
          class="cursor-pointer"
          @click="navigateTo(action.path)"
        >
          <v-card-text class="text-center">
            <v-icon size="48" class="mb-2">{{ action.icon }}</v-icon>
            <div class="text-h6">{{ action.title }}</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="8">
        <v-card>
          <v-card-title>出入库趋势</v-card-title>
          <v-card-text>
            <div ref="overviewChartRef" style="width: 100%; height: 400px"></div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card height="100%">
          <v-card-title>最近活动</v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item
                v-for="activity in recentActivities"
                :key="activity.id"
                :prepend-icon="getActivityIcon(activity.type)"
              >
                <v-list-item-title>{{ activity.message }}</v-list-item-title>
                <v-list-item-subtitle>{{ activity.time }}</v-list-item-subtitle>
                <template v-slot:prepend>
                  <v-avatar :color="getActivityColor(activity.type)">
                    <v-icon>{{ getActivityIcon(activity.type) }}</v-icon>
                  </v-avatar>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.v-container {
  max-width: 1400px;
}

.cursor-pointer {
  cursor: pointer;
}
</style>

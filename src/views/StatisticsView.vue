<script setup lang="ts">
import { ref, onMounted, onActivated, nextTick, computed } from 'vue'
import * as echarts from 'echarts'
import { useMaterialStore } from '@/stores/material'
import { useInventoryStore } from '@/stores/inventory'
import { useSupplierStore } from '@/stores/supplier'
import { useInboundStore } from '@/stores/inbound'
import { useOutboundStore } from '@/stores/outbound'
import { useDemandPredictionStore } from '@/stores/demandPrediction'

// 初始化各个store
const materialStore = useMaterialStore()
const inventoryStore = useInventoryStore()
const supplierStore = useSupplierStore()
const inboundStore = useInboundStore()
const outboundStore = useOutboundStore()
const demandPredictionStore = useDemandPredictionStore()

// 计算属性获取实际数据
const totalMaterials = computed(() => materialStore.materials.length)
const totalInventory = computed(() => {
  return inventoryStore.inventory.reduce((sum, item) => sum + item.quantity, 0)
})
const totalSuppliers = computed(() => supplierStore.suppliers.length)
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
const lowStockMaterials = computed(() => {
  return inventoryStore.inventory.filter((item) => {
    const material = materialStore.materials.find((m) => m.id === item.materialId)
    const minStock = material?.minStock || 10
    return item.quantity < minStock
  }).length
})

// 使用 store 中的需求预测数据
const demandPredictions = computed(() => demandPredictionStore.predictions)
const totalPredictedDemand = computed(() => demandPredictionStore.totalPredictedDemand)
const totalSuggestedPurchase = computed(() => demandPredictionStore.totalSuggestedPurchase)
const materialsNeedingPurchase = computed(() => demandPredictionStore.materialsNeedingPurchase)

// 智能需求预测表格表头
const predictionHeaders = [
  { title: '物料编码', key: 'materialCode' },
  { title: '物料名称', key: 'materialName' },
  { title: '当前库存', key: 'currentStock' },
  { title: '最低库存', key: 'minStock' },
  { title: '安全库存', key: 'safetyStock' },
  { title: '月均出库', key: 'monthlyAverage' },
  { title: '3月需求预测', key: 'threeMonthDemand' },
  { title: '建议采购量', key: 'suggestedPurchase' },
  { title: '需求趋势', key: 'demandTrend' },
  { title: '单位', key: 'unit' },
]

// 计算排名靠前的供应商
const topSuppliers = computed(() => {
  // 基于rating字段进行排序，rating值大的排名靠前
  return supplierStore.suppliers.sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 5)
})

const inboundChartRef = ref<HTMLElement>()
const outboundChartRef = ref<HTMLElement>()
const categoryChartRef = ref<HTMLElement>()

const loadData = async () => {
  await materialStore.fetchMaterials()
  await inventoryStore.fetchInventory()
  await supplierStore.fetchSuppliers()
  await inboundStore.fetchInboundRecords()
  await outboundStore.fetchOutboundRecords()
  await demandPredictionStore.fetchPredictions()
}

const initCharts = () => {
  initInboundChart()
  initOutboundChart()
  initCategoryChart()
}

onMounted(async () => {
  await loadData()
  await nextTick()
  initCharts()
})

onActivated(async () => {
  await loadData()
  await nextTick()
  initCharts()
})

const initInboundChart = () => {
  if (!inboundChartRef.value) return

  // 准备数据：按月份统计入库数量
  const monthlyData = Array(12).fill(0)
  inboundStore.inboundRecords.forEach((record) => {
    if (record.status === 'CANCELLED') return
    const date = new Date(record.inboundDate)
    const month = date.getMonth() // 0-11
    monthlyData[month] += record.quantity
  })

  const chart = echarts.init(inboundChartRef.value)
  const option = {
    title: {
      text: '入库趋势',
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    },
    yAxis: {
      type: 'value',
      name: '数量',
    },
    series: [
      {
        name: '入库数量',
        type: 'line',
        data: monthlyData,
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(76, 175, 80, 0.3)' },
              { offset: 1, color: 'rgba(76, 175, 80, 0.05)' },
            ],
          },
        },
        itemStyle: {
          color: '#4CAF50',
        },
      },
    ],
  }
  chart.setOption(option)

  window.addEventListener('resize', () => {
    chart.resize()
  })
}

const initOutboundChart = () => {
  if (!outboundChartRef.value) return

  // 准备数据：按月份统计出库数量
  const monthlyData = Array(12).fill(0)
  outboundStore.outboundRecords.forEach((record) => {
    if (record.status === 'CANCELLED') return
    const date = new Date(record.outboundDate)
    const month = date.getMonth() // 0-11
    monthlyData[month] += record.quantity
  })

  const chart = echarts.init(outboundChartRef.value)
  const option = {
    title: {
      text: '出库趋势',
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    },
    yAxis: {
      type: 'value',
      name: '数量',
    },
    series: [
      {
        name: '出库数量',
        type: 'line',
        data: monthlyData,
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(244, 67, 54, 0.3)' },
              { offset: 1, color: 'rgba(244, 67, 54, 0.05)' },
            ],
          },
        },
        itemStyle: {
          color: '#F44336',
        },
      },
    ],
  }
  chart.setOption(option)

  window.addEventListener('resize', () => {
    chart.resize()
  })
}

const initCategoryChart = () => {
  if (!categoryChartRef.value) return

  // 准备数据：按物料名称统计库存数量
  const materialMap = new Map()
  inventoryStore.inventory.forEach((item) => {
    const materialName = item.materialName || '未知物料'
    materialMap.set(materialName, (materialMap.get(materialName) || 0) + item.quantity)
  })

  // 转换为ECharts所需的数据格式
  const chartData = Array.from(materialMap.entries()).map(([name, value]) => ({
    name,
    value,
  }))

  // 颜色数组
  const colors = [
    '#2196F3',
    '#4CAF50',
    '#FF9800',
    '#9C27B0',
    '#F44336',
    '#607D8B',
    '#795548',
    '#FFC107',
  ]

  // 为每个数据项添加颜色
  chartData.forEach((item, index) => {
    item.itemStyle = { color: colors[index % colors.length] }
  })

  const chart = echarts.init(categoryChartRef.value)
  const option = {
    title: {
      text: '物料数量分布',
      left: 'center',
    },
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)',
    },
    legend: {
      orient: 'vertical',
      left: 'left',
    },
    series: [
      {
        name: '物料数量',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: false,
          position: 'center',
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 20,
            fontWeight: 'bold',
          },
        },
        labelLine: {
          show: false,
        },
        data: chartData,
      },
    ],
  }
  chart.setOption(option)

  window.addEventListener('resize', () => {
    chart.resize()
  })
}
</script>

<template>
  <v-container>
    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="4">
        <v-card color="primary" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalMaterials }}</div>
              <div class="text-subtitle-1">物料总数</div>
            </div>
            <v-icon size="64">mdi-package-variant</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="success" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalInventory }}</div>
              <div class="text-subtitle-1">库存总量</div>
            </div>
            <v-icon size="64">mdi-warehouse</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="info" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalSuppliers }}</div>
              <div class="text-subtitle-1">供应商数量</div>
            </div>
            <v-icon size="64">mdi-truck</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="4">
        <v-card color="warning" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ monthlyInbound }}</div>
              <div class="text-subtitle-1">本月入库</div>
            </div>
            <v-icon size="64">mdi-arrow-down-bold</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="error" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ monthlyOutbound }}</div>
              <div class="text-subtitle-1">本月出库</div>
            </div>
            <v-icon size="64">mdi-arrow-up-bold</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="purple" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ lowStockMaterials }}</div>
              <div class="text-subtitle-1">低库存预警</div>
            </div>
            <v-icon size="64">mdi-alert</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- 智能需求预测统计卡片 -->
    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="4">
        <v-card color="info" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ Math.round(totalPredictedDemand) }}</div>
              <div class="text-subtitle-1">预测需求总量</div>
            </div>
            <v-icon size="64">mdi-chart-line</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="success" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ totalSuggestedPurchase }}</div>
              <div class="text-subtitle-1">建议采购总量</div>
            </div>
            <v-icon size="64">mdi-cart</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-card color="primary" theme="dark">
          <v-card-text class="d-flex align-center justify-space-between">
            <div>
              <div class="text-h4">{{ materialsNeedingPurchase }}</div>
              <div class="text-subtitle-1">需采购物料数</div>
            </div>
            <v-icon size="64">mdi-package-variant-closed</v-icon>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>入库趋势</v-card-title>
          <v-card-text>
            <div ref="inboundChartRef" style="width: 100%; height: 400px"></div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>出库趋势</v-card-title>
          <v-card-text>
            <div ref="outboundChartRef" style="width: 100%; height: 400px"></div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-4">
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>物料类别分布</v-card-title>
          <v-card-text>
            <div ref="categoryChartRef" style="width: 100%; height: 400px"></div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>供应商排名</v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item
                v-for="(supplier, index) in topSuppliers"
                :key="supplier.id"
                :title="supplier.name"
              >
                <template v-slot:prepend>
                  <v-avatar color="primary" size="40">
                    {{ index + 1 }}
                  </v-avatar>
                </template>
                <template v-slot:append>
                  <v-rating
                    :model-value="supplier.rating || 0"
                    color="amber"
                    density="compact"
                    size="small"
                    readonly
                  ></v-rating>
                </template>
              </v-list-item>
              <v-list-item v-if="topSuppliers.length === 0">
                <div class="text-center w-100">暂无供应商数据</div>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- 智能需求预测表格 -->
    <v-row class="mt-4">
      <v-col cols="12">
        <v-card>
          <v-card-title>智能需求预测</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="predictionHeaders"
              :items="demandPredictions"
              :items-per-page="10"
              class="elevation-1"
            >
              <template v-slot:item.demandTrend="{ item }">
                <v-chip
                  :color="
                    item.demandTrend === '上升'
                      ? 'success'
                      : item.demandTrend === '下降'
                        ? 'error'
                        : 'info'
                  "
                  size="small"
                >
                  {{ item.demandTrend }}
                </v-chip>
              </template>
              <template v-slot:item.suggestedPurchase="{ item }">
                <span
                  :class="{
                    'text-error': item.suggestedPurchase > 0,
                    'font-weight-bold': item.suggestedPurchase > 0,
                  }"
                >
                  {{ item.suggestedPurchase }}
                </span>
              </template>
            </v-data-table>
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
</style>

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { demandPredictionApi } from '@/services/api'

export interface DemandPrediction {
  materialId: number
  materialCode: string
  materialName: string
  currentStock: number
  minStock: number
  safetyStock: number
  monthlyAverage: number
  threeMonthDemand: number
  suggestedPurchase: number
  demandTrend: string
  unit: string
}

export interface DemandPredictionSummary {
  totalPredictedDemand: number
  totalSuggestedPurchase: number
  materialsNeedingPurchase: number
  predictions: DemandPrediction[]
}

export const useDemandPredictionStore = defineStore('demandPrediction', () => {
  const predictions = ref<DemandPrediction[]>([])
  const totalPredictedDemand = ref<number>(0)
  const totalSuggestedPurchase = ref<number>(0)
  const materialsNeedingPurchase = ref<number>(0)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchPredictions = async () => {
    loading.value = true
    error.value = null
    try {
      const response = await demandPredictionApi.getPredictions()
      const data = response.data.data
      
      predictions.value = data.predictions || []
      totalPredictedDemand.value = data.totalPredictedDemand || 0
      totalSuggestedPurchase.value = data.totalSuggestedPurchase || 0
      materialsNeedingPurchase.value = data.materialsNeedingPurchase || 0
    } catch (err: any) {
      error.value = err.message || '获取需求预测数据失败'
      console.error('获取需求预测数据失败:', err)
    } finally {
      loading.value = false
    }
  }

  return {
    predictions,
    totalPredictedDemand,
    totalSuggestedPurchase,
    materialsNeedingPurchase,
    loading,
    error,
    fetchPredictions
  }
})

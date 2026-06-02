import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { InboundRecord } from '../types'
import { inboundApi } from '../services/inbound'

export const useInboundStore = defineStore('inbound', () => {
  const inboundRecords = ref<InboundRecord[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchInboundRecords = async () => {
    loading.value = true
    error.value = null
    try {
      console.log('开始获取入库记录...')
      const apiResponse = await inboundApi.getInboundRecords()
      console.log('API Response:', apiResponse)
      console.log('API Response Status:', apiResponse.status)
      console.log('API Response Data:', apiResponse.data)
      // 处理API响应
      const recordsData = apiResponse.data?.data || []
      console.log('解析后的记录数据:', recordsData)
      // 确保状态值是大写的
      const normalizedRecords = recordsData.map((record: InboundRecord) => ({
        ...record,
        status: record.status.toUpperCase() as 'PENDING' | 'COMPLETED' | 'CANCELLED'
      }))
      inboundRecords.value = Array.isArray(normalizedRecords) ? normalizedRecords : []
      console.log('最终获取到的入库记录数量:', inboundRecords.value.length)
      console.log('获取到的入库记录详情:', inboundRecords.value)
    } catch (err) {
      error.value = '获取入库记录失败'
      console.error('获取入库记录时发生错误:', err)
      console.error('错误详情:', err)
    } finally {
      loading.value = false
      console.log('获取入库记录完成，加载状态:', loading.value)
    }
  }

  const addInboundRecord = async (record: Partial<InboundRecord>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inboundApi.createInboundRecord(record)
      // 确保返回的是正确的记录对象
      const newRecord = apiResponse.data.data
      inboundRecords.value.push(newRecord)
      return newRecord
    } catch (err) {
      error.value = '添加入库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateInboundRecord = async (id: number, record: Partial<InboundRecord>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inboundApi.updateInboundRecord(id, record)
      // 确保返回的是正确的记录对象
      const updatedRecord = apiResponse.data.data
      const index = inboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        inboundRecords.value[index] = updatedRecord
      }
      return updatedRecord
    } catch (err) {
      error.value = '更新入库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteInboundRecord = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await inboundApi.deleteInboundRecord(id)
      inboundRecords.value = inboundRecords.value.filter((r) => r.id !== id)
    } catch (err) {
      error.value = '删除入库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const approveInbound = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inboundApi.approveInbound(id)
      const updatedRecord = apiResponse.data.data
      const index = inboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        inboundRecords.value[index] = updatedRecord
      }
    } catch (err) {
      error.value = '审批入库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const rejectInbound = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await inboundApi.rejectInbound(id)
      const updatedRecord = apiResponse.data.data
      const index = inboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        inboundRecords.value[index] = updatedRecord
      }
    } catch (err) {
      error.value = '拒绝入库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    inboundRecords,
    loading,
    error,
    fetchInboundRecords,
    addInboundRecord,
    updateInboundRecord,
    deleteInboundRecord,
    approveInbound,
    rejectInbound,
  }
})

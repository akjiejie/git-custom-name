import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { OutboundRecord } from '../types'
import { outboundApi } from '../services/outbound'

export const useOutboundStore = defineStore('outbound', () => {
  const outboundRecords = ref<OutboundRecord[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const fetchOutboundRecords = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await outboundApi.getOutboundRecords()
      outboundRecords.value = apiResponse.data.data
    } catch (err) {
      error.value = '获取出库记录失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const addOutboundRecord = async (record: Partial<OutboundRecord>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await outboundApi.createOutboundRecord(record)
      const newRecord = apiResponse.data.data
      outboundRecords.value.push(newRecord)
      return newRecord
    } catch (err) {
      error.value = '添加出库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateOutboundRecord = async (id: number, record: Partial<OutboundRecord>) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await outboundApi.updateOutboundRecord(id, record)
      const updatedRecord = apiResponse.data.data
      const index = outboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        outboundRecords.value[index] = updatedRecord
      }
      return updatedRecord
    } catch (err) {
      error.value = '更新出库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteOutboundRecord = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await outboundApi.deleteOutboundRecord(id)
      outboundRecords.value = outboundRecords.value.filter((r) => r.id !== id)
    } catch (err) {
      error.value = '删除出库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const approveOutbound = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await outboundApi.approveOutbound(id)
      const updatedRecord = apiResponse.data.data
      const index = outboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        outboundRecords.value[index] = updatedRecord
      }
    } catch (err) {
      error.value = '审批出库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const rejectOutbound = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await outboundApi.rejectOutbound(id)
      const updatedRecord = apiResponse.data.data
      const index = outboundRecords.value.findIndex((r) => r.id === id)
      if (index !== -1) {
        outboundRecords.value[index] = updatedRecord
      }
    } catch (err) {
      error.value = '拒绝出库记录失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    outboundRecords,
    loading,
    error,
    fetchOutboundRecords,
    addOutboundRecord,
    updateOutboundRecord,
    deleteOutboundRecord,
    approveOutbound,
    rejectOutbound,
  }
})

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Material } from '../types'
import { materialApi } from '../services/material'

export const useMaterialStore = defineStore('material', () => {
  const materials = ref<Material[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const totalMaterials = computed(() => materials.value.length)

  const fetchMaterials = async () => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await materialApi.getMaterials()
      // 处理不同格式的响应
      const materialsData = apiResponse.data?.data || apiResponse.data || []
      materials.value = materialsData.map((material) => ({
        ...material,
        // 保持原始的相对路径，在前端显示时再添加完整URL
        photo: material.photo,
      }))
    } catch (err) {
      error.value = '获取物料列表失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  const addMaterial = async (material: Partial<Material>) => {
    loading.value = true
    error.value = null
    try {
      // 确保只发送相对路径到后端
      const materialData = { ...material }
      if (materialData.photo && materialData.photo.startsWith('data:')) {
        // 如果是base64编码的本地预览，不发送到后端
        delete materialData.photo
      }

      const apiResponse = await materialApi.createMaterial(materialData)
      // 处理不同格式的响应
      const newMaterial = apiResponse.data?.data || apiResponse.data
      // 保持原始的相对路径，在前端显示时再添加完整URL
      materials.value.push(newMaterial)
      return newMaterial
    } catch (err) {
      error.value = '添加物料失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const updateMaterial = async (id: number, material: Partial<Material>) => {
    loading.value = true
    error.value = null
    try {
      // 确保只发送相对路径到后端
      const materialData = { ...material }
      if (materialData.photo && materialData.photo.startsWith('data:')) {
        // 如果是base64编码的本地预览，不发送到后端
        delete materialData.photo
      }

      const apiResponse = await materialApi.updateMaterial(id, materialData)
      // 处理不同格式的响应
      const updatedMaterial = apiResponse.data?.data || apiResponse.data
      // 保持原始的相对路径，在前端显示时再添加完整URL
      const index = materials.value.findIndex((m) => m.id === id)
      if (index !== -1) {
        materials.value[index] = updatedMaterial
      }
      return updatedMaterial
    } catch (err) {
      error.value = '更新物料失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const deleteMaterial = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await materialApi.deleteMaterial(id)
      materials.value = materials.value.filter((m) => m.id !== id)
    } catch (err) {
      error.value = '删除物料失败'
      console.error(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const searchMaterials = async (keyword: string) => {
    loading.value = true
    error.value = null
    try {
      const apiResponse = await materialApi.searchMaterials(keyword)
      // 处理不同格式的响应
      const materialsData = apiResponse.data?.data || apiResponse.data || []
      materials.value = materialsData.map((material: Material) => ({
        ...material,
        // 保持原始的相对路径，在前端显示时再添加完整URL
        photo: material.photo,
      }))
    } catch (err) {
      error.value = '搜索物料失败'
      console.error(err)
    } finally {
      loading.value = false
    }
  }

  return {
    materials,
    loading,
    error,
    totalMaterials,
    fetchMaterials,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    searchMaterials,
  }
})

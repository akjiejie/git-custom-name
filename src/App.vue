<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import MainLayout from './layouts/MainLayout.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const authStore = useAuthStore()

const isAuthPage = computed(() => {
  return route.path === '/login' || route.path === '/register'
})

onMounted(() => {
  // 检查认证状态
  authStore.checkAuth()
})
</script>

<template>
  <MainLayout v-if="!isAuthPage" />
  <router-view v-else />
</template>

<style scoped></style>

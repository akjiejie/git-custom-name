<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import notificationService from '@/services/notification'
import type { Notification } from '@/services/notification'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const drawer = ref(true)
const rail = ref(false)
const componentKey = ref(0)

const menuItems = ref([
  { title: '首页', icon: 'mdi-home', path: '/' },
  { title: '物料管理', icon: 'mdi-package-variant', path: '/materials' },
  { title: '物料分类', icon: 'mdi-folder-multiple', path: '/categories' },
  { title: '入库管理', icon: 'mdi-arrow-down-bold', path: '/inbound' },
  { title: '出库管理', icon: 'mdi-arrow-up-bold', path: '/outbound' },
  { title: '库存管理', icon: 'mdi-warehouse', path: '/inventory' },
  { title: '供应商管理', icon: 'mdi-truck', path: '/suppliers' },
  { title: '用户管理', icon: 'mdi-account-group', path: '/users' },
  { title: '通知管理', icon: 'mdi-bell', path: '/notifications' },
  { title: '操作日志', icon: 'mdi-clipboard-text', path: '/operation-logs' },
  { title: '数据统计', icon: 'mdi-chart-line', path: '/statistics' },
])

const navigateTo = (path: string) => {
  if (route.path === path) {
    window.location.reload()
  } else {
    router.push(path).then(() => {
      window.location.reload()
    })
  }
}

watch(
  () => route.path,
  () => {
    componentKey.value++
  },
)

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}

const userDisplayName = computed(() => {
  return authStore.user?.name || '管理员'
})

const userRole = computed(() => {
  const roleMap: Record<string, string> = {
    ADMIN: '管理员',
    MANAGER: '经理',
    OPERATOR: '操作员',
    VIEWER: '查看者',
  }
  return roleMap[authStore.user?.role] || '查看者'
})

const unreadCount = ref(0)
const unreadNotifications = ref<Notification[]>([])
const showNotificationsDialog = ref(false)

const loadUnreadNotifications = async () => {
  if (authStore.isAuthenticated) {
    try {
      // 先获取未读通知列表
      const notificationsResponse = await notificationService.getUnreadNotifications()
      console.log('未读通知响应:', notificationsResponse)
      unreadNotifications.value = notificationsResponse.data || []
      unreadCount.value = unreadNotifications.value.length
      console.log('未读通知数量:', unreadCount.value)
      console.log('未读通知列表:', unreadNotifications.value)

      // 同时获取未读数量进行验证
      const countResponse = await notificationService.getUnreadCount()
      console.log('未读数量响应:', countResponse)
      unreadCount.value = countResponse.data || 0
      console.log('验证未读数量:', unreadCount.value)
    } catch (error) {
      console.error('加载未读通知失败:', error)
      unreadCount.value = 0
      unreadNotifications.value = []
    }
  } else {
    console.log('用户未登录，无法加载未读通知')
    unreadCount.value = 0
    unreadNotifications.value = []
  }
}

onMounted(() => {
  loadUnreadNotifications()
})

// 当路由变化时重新加载未读通知
watch(
  () => route.path,
  () => {
    loadUnreadNotifications()
  },
)

const handleNotificationClick = async () => {
  // 先加载未读通知，然后显示对话框
  await loadUnreadNotifications()
  showNotificationsDialog.value = true
}

const markAsRead = async (id: number) => {
  try {
    await notificationService.markAsRead(id)
    // 重新加载未读通知
    await loadUnreadNotifications()
  } catch (error) {
    console.error('标记通知为已读失败:', error)
  }
}
</script>

<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" :rail="rail" permanent>
      <v-list-item
        prepend-avatar="/logo.jpg"
        :title="rail ? '' : userDisplayName"
        :subtitle="rail ? '' : userRole"
        nav
      >
        <template v-slot:append>
          <v-btn variant="text" icon="mdi-chevron-left" @click.stop="rail = !rail"></v-btn>
        </template>
      </v-list-item>

      <v-divider></v-divider>

      <v-list density="compact" nav>
        <v-list-item
          v-for="(item, index) in menuItems"
          :key="index"
          :prepend-icon="item.icon"
          :title="item.title"
          :value="item"
          @click="navigateTo(item.path)"
        ></v-list-item>
      </v-list>

      <v-divider></v-divider>

      <v-list density="compact" nav>
        <v-list-item prepend-icon="mdi-logout" title="退出登录" @click="handleLogout"></v-list-item>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar>
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>

      <v-app-bar-title>光伏物料管理系统</v-app-bar-title>

      <v-spacer></v-spacer>

      <v-btn icon @click="handleNotificationClick">
        <v-icon>mdi-bell</v-icon>
        <span v-if="unreadCount > 0" class="badge">
          {{ unreadCount }}
        </span>
      </v-btn>

      <!-- 未读通知对话框 -->
      <v-dialog v-model="showNotificationsDialog" max-width="400px" position="top right">
        <v-card>
          <v-card-title class="text-h6">未读通知</v-card-title>
          <v-card-text>
            <v-list v-if="unreadNotifications.length > 0" dense>
              <v-list-item v-for="notification in unreadNotifications" :key="notification.id">
                <v-list-item-title class="font-medium">{{ notification.title }}</v-list-item-title>
                <v-list-item-subtitle class="text-sm text-gray-600">{{
                  notification.content
                }}</v-list-item-subtitle>
                <v-list-item-subtitle class="text-xs text-gray-500">{{
                  new Date(notification.createdAt).toLocaleString()
                }}</v-list-item-subtitle>
                <v-list-item-action>
                  <v-btn size="small" color="primary" @click="markAsRead(notification.id)">
                    标记已读
                  </v-btn>
                </v-list-item-action>
              </v-list-item>
            </v-list>
            <div v-else class="text-center py-4 text-gray-500">暂无未读通知</div>
          </v-card-text>
          <v-card-actions>
            <v-btn color="primary" @click="navigateTo('/notifications')"> 查看全部 </v-btn>
            <v-btn @click="showNotificationsDialog = false"> 关闭 </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </v-app-bar>

    <v-main>
      <v-container fluid>
        <router-view :key="componentKey" />
      </v-container>
    </v-main>
  </v-app>
</template>

<style scoped>
.v-main {
  background-color: #f5f5f5;
}

.v-btn {
  position: relative;
}

.badge {
  position: absolute;
  top: 0;
  right: 0;
  transform: translate(50%, -50%);
  min-width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: #f44336;
  color: white;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>

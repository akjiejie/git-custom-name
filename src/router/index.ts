import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/materials',
      name: 'materials',
      component: () => import('@/views/MaterialView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('@/views/CategoryView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/inbound',
      name: 'inbound',
      component: () => import('@/views/InboundView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/outbound',
      name: 'outbound',
      component: () => import('@/views/OutboundView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/inventory',
      name: 'inventory',
      component: () => import('@/views/InventoryView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/suppliers',
      name: 'suppliers',
      component: () => import('@/views/SupplierView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/users',
      name: 'users',
      component: () => import('@/views/UserView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/statistics',
      name: 'statistics',
      component: () => import('@/views/StatisticsView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('@/views/NotificationView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
    {
      path: '/operation-logs',
      name: 'operation-logs',
      component: () => import('@/views/OperationLogView.vue'),
      meta: { requiresAuth: true, requiresRefresh: true },
    },
  ],
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  authStore.checkAuth()

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if ((to.path === '/login' || to.path === '/register') && authStore.isAuthenticated) {
    next('/')
  } else {
    next()
  }
})

export default router

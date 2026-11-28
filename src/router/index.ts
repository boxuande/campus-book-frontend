import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '@/utils/auth'
import { useUserStore } from '@/stores/user'

/** 路由表：公开路由无 meta；需登录路由 meta.requiresAuth；管理员路由再加 meta.requiresAdmin */
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 默认重定向
    { path: '/', redirect: '/book/list' },

    // 公开路由
    { path: '/login', name: 'login', component: () => import('@/views/user/UserLogin.vue') },
    { path: '/register', name: 'register', component: () => import('@/views/user/UserRegister.vue') },
    { path: '/book/list', name: 'book-list', component: () => import('@/views/book/BookList.vue') },
    {
      path: '/book/detail/:id',
      name: 'book-detail',
      component: () => import('@/views/book/BookDetail.vue'),
    },

    // 需登录路由
    {
      path: '/book/publish',
      name: 'book-publish',
      component: () => import('@/views/book/BookPublish.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/book/my',
      name: 'book-my',
      component: () => import('@/views/book/MyBooks.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/order/my-buy',
      name: 'order-my-buy',
      component: () => import('@/views/order/MyOrders.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/order/my-sell',
      name: 'order-my-sell',
      component: () => import('@/views/order/MyOrders.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/order/detail/:id',
      name: 'order-detail',
      component: () => import('@/views/order/OrderDetail.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/message/conversations',
      name: 'message-conversations',
      component: () => import('@/views/message/MessageConversations.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/message/chat/:userId',
      name: 'message-chat',
      component: () => import('@/views/message/MessageChat.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/user/profile',
      name: 'user-profile',
      component: () => import('@/views/user/UserProfile.vue'),
      meta: { requiresAuth: true },
    },

    // 管理后台（仅 role=1）：独立壳 AdminLayout，不显示用户侧 NavBar
    {
      path: '/admin',
      component: () => import('@/views/admin/AdminLayout.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
      children: [
        { path: '', redirect: '/admin/stats' },
        {
          path: 'stats',
          name: 'admin-stats',
          component: () => import('@/views/admin/AdminDashboard.vue'),
        },
        {
          path: 'users',
          name: 'admin-users',
          component: () => import('@/views/admin/AdminUsers.vue'),
        },
        {
          path: 'books',
          name: 'admin-books',
          component: () => import('@/views/admin/AdminBooks.vue'),
        },
        {
          path: 'orders',
          name: 'admin-orders',
          component: () => import('@/views/admin/AdminOrders.vue'),
        },
      ],
    },

    // 兜底：未匹配到 → 商品列表
    { path: '/:pathMatch(.*)*', redirect: '/book/list' },
  ],
})

// 全局前置守卫：登录态 + 管理员角色检查
router.beforeEach(async (to) => {
  const hasToken = !!getToken()

  // 需登录但无 token → 登录页并携带回跳地址
  if (to.meta.requiresAuth && !hasToken) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    }
  }

  // 已登录访问登录/注册页 → 回列表页
  if (hasToken && (to.path === '/login' || to.path === '/register')) {
    return '/book/list'
  }

  // 管理员路由：本地无用户信息时先拉取（刷新直达场景），非管理员弹回列表页
  if (to.matched.some((r) => r.meta.requiresAdmin)) {
    const userStore = useUserStore()
    try {
      if (!userStore.userInfo) {
        await userStore.fetchUserInfo()
      }
    } catch {
      // 拉取失败（token 失效）已由 request 拦截器跳登录，这里不再处理
      return true
    }
    if (userStore.userInfo?.role !== 1) {
      return '/book/list'
    }
  }

  // 其余放行
  return true
})

export default router

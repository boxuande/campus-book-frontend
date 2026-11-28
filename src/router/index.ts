import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '@/utils/auth'
import { h } from 'vue'

/** 占位页面：正式页面后续实现（目前仅剩 /user/profile） */
const Placeholder = { render: () => h('main', { style: 'display:grid;place-items:center;min-height:60vh' }, '页面建设中') }

/** 路由表：公开路由无 meta；需登录路由 meta.requiresAuth = true */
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
      component: Placeholder,
      meta: { requiresAuth: true },
    },

    // 兜底：未匹配到 → 商品列表
    { path: '/:pathMatch(.*)*', redirect: '/book/list' },
  ],
})

// 全局前置守卫：登录态检查
router.beforeEach((to) => {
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

  // 其余放行
  return true
})

export default router

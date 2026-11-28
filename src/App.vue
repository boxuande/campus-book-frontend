<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useUnreadStore } from '@/stores/unread'
import { getToken } from '@/utils/auth'
import NavBar from '@/components/NavBar.vue'

const route = useRoute()
const userStore = useUserStore()
const unreadStore = useUnreadStore()

/** 登录/注册页与管理后台（有自己的壳）不显示用户侧导航 */
const showNav = computed(
  () =>
    route.path !== '/login' &&
    route.path !== '/register' &&
    !route.path.startsWith('/admin'),
)

let pollTimer: number | undefined

// 启动时本地有 token 则恢复登录态（401/网络错由 request 拦截器统一处理）
onMounted(() => {
  if (getToken()) {
    userStore.fetchUserInfo().catch(() => {})
    unreadStore.refresh()
  }
  // 每 30s 轮询未读总数（仅登录状态下请求）
  pollTimer = window.setInterval(() => {
    if (getToken()) {
      unreadStore.refresh()
    }
  }, 30000)
})

onUnmounted(() => {
  if (pollTimer !== undefined) window.clearInterval(pollTimer)
})
</script>

<template>
  <NavBar v-if="showNav" />
  <RouterView />
</template>

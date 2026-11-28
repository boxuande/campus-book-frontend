<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useUnreadStore } from '@/stores/unread'
import { getToken } from '@/utils/auth'

const userStore = useUserStore()
const unreadStore = useUnreadStore()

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
  <RouterView />
</template>

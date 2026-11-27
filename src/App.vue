<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getToken } from '@/utils/auth'

const userStore = useUserStore()

// 启动时本地有 token 则恢复登录态（401/网络错由 request 拦截器统一处理）
onMounted(() => {
  if (getToken()) {
    userStore.fetchUserInfo().catch(() => {})
  }
})
</script>

<template>
  <RouterView />
</template>

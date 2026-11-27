<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { setToken } from '@/utils/auth'

const route = useRoute()
const router = useRouter()

/** 临时登录动作：占位用，正式登录表单实现后替换 */
function mockLogin() {
  setToken('valid-token-abc')
  const redirect = (route.query.redirect as string) || '/book/list'
  router.replace(redirect)
}
</script>

<template>
  <!-- 占位登录页：正式登录表单后续实现 -->
  <main style="display: grid; place-items: center; min-height: 100vh">
    <button @click="mockLogin">模拟登录（写入 token 并回跳）</button>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import request from '@/utils/request'
import { setToken } from '@/utils/auth'
import { useUserStore } from '@/stores/user'
import AuthCard from '@/components/AuthCard.vue'

/** 后端 LoginVO：token + 用户信息（用户信息由 fetchUserInfo 统一拉取） */
interface LoginVO {
  token: string
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
})

// 与后端 LoginDTO 校验一致：仅 @NotBlank
const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function handleLogin() {
  const valid = (await formRef.value?.validate().catch(() => false)) ?? false
  if (!valid) return

  loading.value = true
  try {
    const data = await request.post<LoginVO, LoginVO>('/user/login', form)
    setToken(data.token)
    await userStore.fetchUserInfo()
    // 回跳守卫带来的 redirect 参数，缺省回列表页
    const redirect = (route.query.redirect as string) || '/book/list'
    router.replace(redirect)
  } catch {
    // 业务失败(如「用户名或密码错误」)由 request 拦截器统一 toast 后端 msg
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthCard>
    <h2 class="auth-title">登录</h2>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="handleLogin"
    >
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          placeholder="请输入密码"
        />
      </el-form-item>
      <el-button
        type="primary"
        :loading="loading"
        class="auth-submit"
        @click="handleLogin"
      >
        登录
      </el-button>
      <p class="auth-footer">
        没有账号？
        <RouterLink to="/register">去注册</RouterLink>
      </p>
    </el-form>
  </AuthCard>
</template>

<style scoped>
.auth-title {
  margin: 0 0 16px;
  text-align: center;
}

.auth-submit {
  width: 100%;
}

.auth-footer {
  margin: 14px 0 0;
  text-align: center;
  color: var(--el-text-color-secondary);
}

.auth-footer a {
  color: var(--el-color-primary);
  text-decoration: none;
}
</style>

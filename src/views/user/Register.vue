<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import request from '@/utils/request'
import AuthCard from '@/components/AuthCard.vue'

const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  phone: '',
})

// 与后端 RegisterDTO 校验一致：username 3-20、password 6-20
const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度需在 3-20 位之间', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度需在 6-20 位之间', trigger: 'blur' },
  ],
  // 一致性前端校验；不匹配时提交按钮同时被禁用
  confirmPassword: [
    {
      validator: (_rule, value: string, callback) => {
        if (value !== form.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

// 密码与确认密码不一致 → 禁用提交（含 loading 期）
const submitDisabled = computed(() => form.password !== form.confirmPassword)

async function handleRegister() {
  const valid = (await formRef.value?.validate().catch(() => false)) ?? false
  if (!valid) return

  loading.value = true
  try {
    await request.post('/user/register', {
      username: form.username,
      password: form.password,
      nickname: form.nickname || undefined,
      phone: form.phone || undefined,
    })
    ElMessage.success('注册成功')
    router.push('/login')
  } catch {
    // 业务失败(如「用户名已存在」)由 request 拦截器统一 toast 后端 msg
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthCard>
    <h2 class="auth-title">注册</h2>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="handleRegister"
    >
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" placeholder="3-20 位" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          placeholder="6-20 位"
        />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          show-password
          placeholder="再次输入密码"
        />
      </el-form-item>
      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="form.nickname" placeholder="选填" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" placeholder="选填" />
      </el-form-item>
      <el-button
        type="primary"
        :disabled="submitDisabled"
        :loading="loading"
        class="auth-submit"
        @click="handleRegister"
      >
        注册
      </el-button>
      <p class="auth-footer">
        已有账号？
        <RouterLink to="/login">去登录</RouterLink>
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

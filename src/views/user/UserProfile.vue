<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { updatePassword, updateProfile } from '@/api/user'
import { uploadFile } from '@/api/book'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const avatar = computed(() => userStore.userInfo?.avatar || null)
const initial = computed(() => (userStore.userInfo?.nickname || userStore.userInfo?.username || '用')[0])

// ---- 基本资料 ----
const infoFormRef = ref<FormInstance>()
const savingInfo = ref(false)
const infoForm = reactive({ nickname: '', phone: '' })
const infoRules: FormRules = {
  nickname: [{ max: 32, message: '昵称最长32位', trigger: 'blur' }],
  phone: [{ pattern: /^1\d{10}$/, message: '手机号需为 1 开头的 11 位数字', trigger: 'blur' }],
}

onMounted(async () => {
  // 直接打开本页时 store 可能还没拉取过用户信息
  if (!userStore.userInfo) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      // 401 由拦截器统一跳登录
    }
  }
  infoForm.nickname = userStore.userInfo?.nickname ?? ''
  infoForm.phone = userStore.userInfo?.phone ?? ''
})

async function saveInfo() {
  const valid = (await infoFormRef.value?.validate().catch(() => false)) ?? false
  if (!valid) return
  savingInfo.value = true
  try {
    await updateProfile({
      nickname: infoForm.nickname.trim() || undefined,
      phone: infoForm.phone.trim() || undefined,
    })
    await userStore.fetchUserInfo()
    ElMessage.success('资料已保存')
  } catch {
    // 失败由拦截器统一提示
  } finally {
    savingInfo.value = false
  }
}

// ---- 头像上传 ----
const avatarInput = ref<HTMLInputElement>()
const avatarUploading = ref(false)

function pickAvatar() {
  avatarInput.value?.click()
}

async function onAvatarChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  // 前端校验与后端一致：扩展名 + 大小（魔数由后端校验）
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!['jpg', 'jpeg', 'png'].includes(ext)) {
    ElMessage.warning('只支持 jpg/jpeg/png 格式的图片')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('图片不能超过5MB')
    return
  }
  avatarUploading.value = true
  try {
    const path = await uploadFile(file)
    await updateProfile({ avatar: path })
    await userStore.fetchUserInfo()
    ElMessage.success('头像已更新')
  } catch {
    // 失败由拦截器统一提示
  } finally {
    avatarUploading.value = false
  }
}

// ---- 修改密码 ----
const pwdFormRef = ref<FormInstance>()
const changingPwd = ref(false)
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const pwdRules: FormRules = {
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '新密码长度需在6-20位之间', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) =>
        value === pwdForm.newPassword ? callback() : callback(new Error('两次输入的密码不一致')),
      trigger: 'blur',
    },
  ],
}

async function changePwd() {
  const valid = (await pwdFormRef.value?.validate().catch(() => false)) ?? false
  if (!valid) return
  changingPwd.value = true
  try {
    await updatePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword })
    // 旧 token 无法吊销，改密后强制重新登录最干净
    ElMessage.success('密码已修改，请重新登录')
    userStore.logout()
  } catch {
    // 失败（旧密码不正确等）由拦截器统一提示
  } finally {
    changingPwd.value = false
  }
}
</script>

<template>
  <div class="profile-page page-narrow">
    <h2 class="page-title">个人中心</h2>

    <div class="paper-card block">
      <p class="block-label">基本资料</p>

      <div class="avatar-row">
        <el-avatar :size="64" :src="avatar || undefined" class="big-avatar">
          {{ initial }}
        </el-avatar>
        <el-button :loading="avatarUploading" @click="pickAvatar">更换头像</el-button>
        <input
          ref="avatarInput"
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          hidden
          @change="onAvatarChange"
        />
      </div>
      <p class="username-hint">用户名：{{ userStore.userInfo?.username || '—' }}（不可修改）</p>

      <el-form ref="infoFormRef" :model="infoForm" :rules="infoRules" label-width="80px" class="info-form">
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="infoForm.nickname" placeholder="展示昵称" maxlength="32" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="infoForm.phone" placeholder="选填，1 开头 11 位" maxlength="11" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="savingInfo" @click="saveInfo">保存资料</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="paper-card block">
      <p class="block-label">修改密码</p>
      <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="80px" class="info-form">
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="6-20 位" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="changingPwd" @click="changePwd">修改密码</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<style scoped>
.page-title {
  font-family: var(--font-serif);
  font-size: 22px;
  margin: 0 0 16px;
}

.block {
  padding: 24px;
  margin-bottom: 20px;
}

.block-label {
  font-weight: 600;
  margin-bottom: 16px;
  padding-left: 8px;
  border-left: 3px solid var(--el-color-primary);
  line-height: 1.2;
}

.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.big-avatar {
  background: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-size: 26px;
}

.username-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 16px;
}

.info-form {
  max-width: 360px;
}
</style>

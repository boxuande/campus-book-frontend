<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading, Plus } from '@element-plus/icons-vue'
import { uploadFile } from '@/api/book'

const props = defineProps<{
  /** 已上传的封面路径（v-model） */
  modelValue: string | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
}>()

const inputRef = ref<HTMLInputElement>()
const uploading = ref(false)

const ALLOWED_EXT = ['jpg', 'jpeg', 'png']
const MAX_BYTES = 5 * 1024 * 1024

function pick() {
  if (uploading.value) return
  inputRef.value?.click()
}

async function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 清空以允许重复选择同一文件
  if (!file) return

  // 前端校验：扩展名 + 大小（与后端规则一致）
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED_EXT.includes(ext)) {
    ElMessage.warning('只支持 jpg/jpeg/png 格式的图片')
    return
  }
  if (file.size > MAX_BYTES) {
    ElMessage.warning('图片不能超过5MB')
    return
  }

  uploading.value = true
  try {
    const path = await uploadFile(file)
    emit('update:modelValue', path)
  } catch {
    // 失败由 request 拦截器统一提示
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div class="cover-upload" :title="modelValue ? '点击重新上传' : '点击上传封面'" @click="pick">
    <!-- 成功后预览；再点击即重新上传覆盖 -->
    <img v-if="modelValue && !uploading" class="preview" :src="modelValue" alt="封面预览" />
    <div v-else class="placeholder">
      <el-icon v-if="uploading" class="is-loading spin"><Loading /></el-icon>
      <template v-else>
        <el-icon><Plus /></el-icon>
        <span>上传封面</span>
      </template>
    </div>
    <div v-if="modelValue && !uploading" class="mask">重新上传</div>
    <input
      ref="inputRef"
      type="file"
      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
      hidden
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.cover-upload {
  position: relative;
  width: 200px;
  height: 266px; /* 3:4 封面比例 */
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background: var(--el-fill-color-lighter);
}

.cover-upload:hover {
  border-color: var(--el-color-primary);
}

.preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.spin {
  font-size: 28px;
}

.mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 14px;
  opacity: 0;
  transition: opacity 0.2s;
}

.cover-upload:hover .mask {
  opacity: 1;
}
</style>

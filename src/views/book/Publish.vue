<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getBookDetail,
  publishBook,
  updateBook,
  BOOK_CATEGORIES,
} from '@/api/book'
import CoverUpload from '@/components/CoverUpload.vue'

const route = useRoute()
const router = useRouter()

/** 编辑模式：路由带 ?id=xxx */
const editId = route.query.id ? String(route.query.id) : null
const isEdit = computed(() => editId !== null)

const formRef = ref<FormInstance>()
const submitting = ref(false)
/** 编辑模式回填中 */
const loadingDetail = ref(false)

const form = reactive({
  title: '',
  category: '',
  price: null as number | null,
  originalPrice: null as number | null,
  coverImg: null as string | null,
  description: '',
})

// 与后端 BookPublishDTO 校验对齐；编辑模式下同样要求必填，避免误传空串清掉字段
const rules: FormRules = {
  title: [
    { required: true, message: '请输入书名', trigger: 'blur' },
    { max: 100, message: '书名不能超过100字', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  coverImg: [{ required: true, message: '请上传封面图片', trigger: 'change' }],
}

// 封面上传成功后清除该项的校验错误
watch(
  () => form.coverImg,
  (v) => {
    if (v) formRef.value?.clearValidate('coverImg')
  },
)

async function loadForEdit() {
  loadingDetail.value = true
  try {
    const data = await getBookDetail(editId!)
    form.title = data.title
    form.category = data.category
    form.price = Number(data.price)
    form.originalPrice = data.originalPrice !== null ? Number(data.originalPrice) : null
    form.coverImg = data.coverImg
    form.description = data.description ?? ''
  } catch {
    // 详情拉取失败由拦截器提示，表单留空可改
  } finally {
    loadingDetail.value = false
  }
}

async function handleSubmit() {
  const valid = (await formRef.value?.validate().catch(() => false)) ?? false
  if (!valid) {
    // 滚动到第一个错误字段
    await nextTick()
    document
      .querySelector('.el-form-item.is-error')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  submitting.value = true
  try {
    const payload = {
      title: form.title.trim(),
      category: form.category,
      price: form.price!,
      originalPrice: form.originalPrice ?? undefined,
      coverImg: form.coverImg!,
      description: form.description.trim() || undefined,
    }
    if (isEdit.value) {
      await updateBook(editId!, payload)
      ElMessage.success('保存成功')
    } else {
      await publishBook(payload)
      ElMessage.success('发布成功')
    }
    router.push('/book/my')
  } catch {
    // 业务失败由 request 拦截器统一提示
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  if (isEdit.value) loadForEdit()
})
</script>

<template>
  <div v-loading="loadingDetail" class="publish-page">
    <el-card shadow="never">
      <h2 class="page-title">{{ isEdit ? '编辑商品' : '发布图书' }}</h2>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="90px"
        class="publish-form"
        @submit.prevent
      >
        <el-form-item label="书名" prop="title">
          <el-input
            v-model="form.title"
            maxlength="100"
            show-word-limit
            placeholder="请输入书名"
          />
        </el-form-item>

        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" class="category-select">
            <el-option v-for="c in BOOK_CATEGORIES" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>

        <el-form-item label="价格" prop="price">
          <el-input-number
            v-model="form.price"
            :min="0.01"
            :precision="2"
            :step="1"
            placeholder="0.01"
          />
          <span class="unit">元</span>
        </el-form-item>

        <el-form-item label="原价" prop="originalPrice">
          <el-input-number
            v-model="form.originalPrice"
            :min="0.01"
            :precision="2"
            :step="1"
            placeholder="选填"
          />
          <span class="unit">元</span>
        </el-form-item>

        <el-form-item label="封面" prop="coverImg">
          <CoverUpload v-model="form.coverImg" />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="5"
            maxlength="500"
            show-word-limit
            placeholder="图书成色、购买渠道等（选填）"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" size="large" @click="handleSubmit">
            {{ isEdit ? '保存修改' : '发布' }}
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.publish-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px;
}

.page-title {
  margin: 0 0 20px;
  text-align: center;
}

.category-select {
  width: 200px;
}

.unit {
  margin-left: 8px;
  color: var(--el-text-color-secondary);
}
</style>

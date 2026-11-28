<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getBookDetail, type BookDetailVO } from '@/api/book'
import { createOrder } from '@/api/order'
import { useUserStore } from '@/stores/user'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const bookId = route.params.id as string

const loading = ref(false)
/** 商品不存在/已下架 → 空状态 */
const failed = ref(false)
const detail = ref<BookDetailVO | null>(null)
const buying = ref(false)

/** 价格是字符串形式的小数（BigDecimal 序列化），统一转数字再保留两位 */
function formatPrice(v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === '') return ''
  return Number(v).toFixed(2)
}

function formatTime(v: string | null | undefined): string {
  return v ? v.replace('T', ' ').slice(0, 16) : ''
}

const isLoggedIn = computed(() => userStore.isLoggedIn)
/** 当前登录用户是否就是卖家 */
const isSelf = computed(
  () => isLoggedIn.value && detail.value !== null && userStore.userInfo?.id === detail.value.sellerId,
)
const onSale = computed(() => detail.value?.status === 1)

async function load() {
  loading.value = true
  failed.value = false
  try {
    const data = await getBookDetail(bookId)
    detail.value = data
    // 后端对已下架直接抛 400，这里再兜一层防御
    if (data.status === 0) failed.value = true
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

function goChat() {
  if (isSelf.value) {
    ElMessage.info('不能和自己聊天')
    return
  }
  router.push(`/message/chat/${detail.value?.sellerId}`)
}

async function buy() {
  if (!onSale.value || buying.value) return
  buying.value = true
  try {
    const data = await createOrder({ bookId: Number(bookId) })
    router.push(`/order/detail/${data.orderId}`)
  } catch {
    // 失败（并发被抢 409 等）由 request 拦截器统一 toast
  } finally {
    buying.value = false
  }
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="detail-page">
    <!-- 商品不存在或已下架 -->
    <template v-if="failed">
      <EmptyState description="商品不存在或已下架">
        <el-button type="primary" @click="router.push('/book/list')">返回列表</el-button>
      </EmptyState>
    </template>

    <template v-else-if="detail">
      <div class="detail-layout">
        <!-- 左：封面 -->
        <div class="cover-wrap">
          <img class="cover" :src="detail.coverImg" :alt="detail.title" />
        </div>

        <!-- 右：信息区 -->
        <div class="info">
          <h2 class="title">
            {{ detail.title }}
            <el-tag v-if="detail.status === 2" type="info" class="sold-tag">已售出</el-tag>
          </h2>

          <div class="price-row">
            <span class="price">¥{{ formatPrice(detail.price) }}</span>
            <span v-if="detail.originalPrice" class="original-price">
              原价 ¥{{ formatPrice(detail.originalPrice) }}
            </span>
          </div>

          <div class="meta-rows">
            <p>
              <span class="label">分类</span>
              <el-tag size="small">{{ detail.category }}</el-tag>
            </p>
            <p>
              <span class="label">浏览量</span>
              {{ detail.viewCount }}
            </p>
            <p>
              <span class="label">发布时间</span>
              {{ formatTime(detail.createTime) }}
            </p>
          </div>

          <!-- 卖家：昵称可点击跳聊天；自己是卖家时禁用并提示 -->
          <div class="seller-row">
            <el-avatar :size="40" :src="detail.sellerAvatar || undefined">
              {{ (detail.sellerNickname || '卖')[0] }}
            </el-avatar>
            <span
              class="seller-name"
              :class="{ self: isSelf }"
              :title="isSelf ? '' : '联系卖家'"
              @click="goChat"
            >
              {{ detail.sellerNickname || '匿名卖家' }}
            </span>
          </div>

          <p v-if="detail.description" class="description">{{ detail.description }}</p>

          <!-- 底部操作栏：登录且非卖家才显示 -->
          <div v-if="isLoggedIn && !isSelf" class="action-bar">
            <el-button
              type="primary"
              size="large"
              :loading="buying"
              :disabled="!onSale"
              class="buy-btn"
              @click="buy"
            >
              {{ onSale ? '立即购买' : '已售出' }}
            </el-button>
            <el-button size="large" @click="goChat">联系卖家</el-button>
          </div>

          <!-- 未登录：登录后购买 -->
          <div v-else-if="!isLoggedIn" class="action-bar">
            <RouterLink
              class="login-to-buy"
              :to="{ path: '/login', query: { redirect: route.fullPath } }"
            >
              <el-button type="primary" size="large" class="buy-btn">登录后购买</el-button>
            </RouterLink>
          </div>
          <!-- 自己是卖家：不渲染操作栏 -->
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 16px;
  min-height: 400px;
}

.detail-layout {
  display: flex;
  gap: 24px;
}

.cover-wrap {
  width: 400px;
  flex-shrink: 0;
}

.cover {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 8px;
  background: var(--el-fill-color-light);
}

.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.title {
  margin: 0 0 12px;
  font-size: 22px;
  line-height: 1.4;
}

.sold-tag {
  vertical-align: middle;
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 16px;
}

.price {
  color: var(--el-color-danger);
  font-size: 26px;
  font-weight: 700;
}

.original-price {
  color: var(--el-text-color-secondary);
  text-decoration: line-through;
  font-size: 14px;
}

.meta-rows p {
  margin: 6px 0;
  color: var(--el-text-color-regular);
}

.label {
  display: inline-block;
  width: 72px;
  color: var(--el-text-color-secondary);
}

.seller-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0;
  padding: 10px;
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
}

.seller-name {
  cursor: pointer;
  color: var(--el-color-primary);
}

.seller-name.self {
  cursor: not-allowed;
  color: var(--el-text-color-secondary);
}

.description {
  margin: 8px 0 16px;
  white-space: pre-wrap;
  color: var(--el-text-color-regular);
  line-height: 1.6;
}

.action-bar {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  display: flex;
  gap: 12px;
}

.buy-btn {
  width: 200px;
}

.login-to-buy {
  text-decoration: none;
}

@media (max-width: 768px) {
  .detail-layout {
    flex-direction: column;
  }

  .cover-wrap {
    width: 100%;
  }
}
</style>

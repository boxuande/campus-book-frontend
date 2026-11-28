<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import {
  getBookDetail,
  getBookList,
  deleteBook,
  offlineBook,
  onlineBook,
  markBookSold,
  type BookDetailVO,
  type BookVO,
} from '@/api/book'
import { createOrder } from '@/api/order'
import { fmtAmount } from '@/views/order/status'
import { useUserStore } from '@/stores/user'
import EmptyState from '@/components/EmptyState.vue'
import BookCover from '@/components/BookCover.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

/** 详情页支持从「同类好书」互相跳转：路由参数变化时重载 */
const bookId = computed(() => route.params.id as string)

const loading = ref(false)
/** 商品不存在/已下架 → 空状态 */
const failed = ref(false)
const detail = ref<BookDetailVO | null>(null)
const buying = ref(false)
const deleting = ref(false)
const acting = ref(false)
/** 同类好书：按当前商品分类取，排除自身 */
const related = ref<BookVO[]>([])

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

/** 返回上一页；从同类好书链进来能逐级退回，直接打开详情则回列表 */
function goBack() {
  if (window.history.state?.back) {
    router.back()
  } else {
    router.push('/book/list')
  }
}

async function load() {
  loading.value = true
  failed.value = false
  related.value = []
  try {
    const data = await getBookDetail(bookId.value)
    detail.value = data
    // 后端对已下架直接抛 400，这里再兜一层防御
    if (data.status === 0) failed.value = true
    // 同类推荐失败不影响主内容
    if (data.category) {
      try {
        const res = await getBookList({ category: data.category, pageSize: 8, sortBy: 'newest' })
        related.value = (res.list ?? []).filter((b) => b.id !== data.id).slice(0, 4)
      } catch {
        /* 忽略 */
      }
    }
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
    const data = await createOrder({ bookId: Number(bookId.value) })
    router.push(`/order/detail/${data.orderId}`)
  } catch {
    // 失败（并发被抢 409 等）由 request 拦截器统一 toast
  } finally {
    buying.value = false
  }
}

/** 卖家删除自己的商品：二次确认 → 删除 → 回列表 */
async function onDelete() {
  const ok = await ElMessageBox.confirm(
    '删除后商品将不再可见，已完成订单仍保留记录，确定删除吗？',
    '删除商品',
    {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '再想想',
    },
  ).then(
    () => true,
    () => false,
  )
  if (!ok) return
  deleting.value = true
  try {
    await deleteBook(bookId.value)
    ElMessage.success('已删除')
    router.push('/book/list')
  } catch {
    // 失败（有未完成订单等）由拦截器统一 toast
  } finally {
    deleting.value = false
  }
}

/** 状态变更统一流程：确认 → 调接口 → 提示 → 重载详情 */
async function runStatusChange(confirmMsg: string, action: () => Promise<unknown>, successMsg: string) {
  const ok = await ElMessageBox.confirm(confirmMsg, '确认操作', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '再想想',
  }).then(
    () => true,
    () => false,
  )
  if (!ok) return
  acting.value = true
  try {
    await action()
    ElMessage.success(successMsg)
    await load()
  } catch {
    // 失败由拦截器统一 toast
  } finally {
    acting.value = false
  }
}

const doOffline = () =>
  runStatusChange('下架后商品不再出现在列表，可随时重新上架，确定吗？', () => offlineBook(bookId.value), '已下架')
const doOnline = () =>
  runStatusChange('重新上架后商品会出现在列表中，确定吗？', () => onlineBook(bookId.value), '已上架')
const doSold = () =>
  runStatusChange('标记后商品不可再编辑/下架，确定已售出吗？', () => markBookSold(bookId.value), '已标记售出')

onMounted(load)
watch(bookId, () => {
  if (route.name === 'book-detail') load()
})
</script>

<template>
  <div v-loading="loading" class="detail-page page-narrow">
    <!-- 商品不存在或已下架 -->
    <template v-if="failed">
      <EmptyState description="商品不存在或已下架">
        <el-button type="primary" @click="router.push('/book/list')">返回列表</el-button>
      </EmptyState>
    </template>

    <template v-else-if="detail">
      <div class="back-row">
        <el-button text @click="goBack">
          <el-icon class="back-icon"><ArrowLeft /></el-icon>
          返回
        </el-button>
      </div>
      <div class="main-card paper-card">
        <div class="detail-layout">
          <!-- 左：封面 -->
          <div class="cover-wrap">
            <BookCover :src="detail.coverImg" :title="detail.title" size="lg" />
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

            <div class="meta-line">
              <span class="chip">{{ detail.category }}</span>
              <span class="meta-item">{{ detail.viewCount }} 人浏览</span>
              <span class="meta-item">发布于 {{ formatTime(detail.createTime) }}</span>
            </div>

            <!-- 卖家卡片：发消息跳聊天；自己是卖家时仅展示 -->
            <div class="seller-card">
              <el-avatar :size="44" :src="detail.sellerAvatar || undefined">
                {{ (detail.sellerNickname || '卖')[0] }}
              </el-avatar>
              <div class="seller-info">
                <p class="seller-name">{{ detail.sellerNickname || '匿名卖家' }}</p>
                <p class="seller-sub">
                  {{ isSelf ? '这是你发布的商品' : '在线沟通 · 线下自提交易' }}
                </p>
              </div>
              <el-button v-if="!isSelf" size="small" type="primary" plain @click="goChat">
                发消息
              </el-button>
            </div>

            <div v-if="detail.description" class="description-block">
              <p class="block-label">图书简介</p>
              <p class="description">{{ detail.description }}</p>
            </div>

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
            <!-- 自己是卖家：按状态提供管理操作 -->
            <div v-else class="action-bar">
              <el-button v-if="detail.status === 1" :disabled="acting" size="large" @click="doOffline">
                下架
              </el-button>
              <el-button
                v-if="detail.status === 0"
                type="primary"
                :disabled="acting"
                size="large"
                @click="doOnline"
              >
                重新上架
              </el-button>
              <el-button
                v-if="detail.status === 1"
                type="success"
                :disabled="acting"
                size="large"
                @click="doSold"
              >
                标记售出
              </el-button>
              <el-button
                type="danger"
                plain
                size="large"
                :loading="deleting"
                :disabled="acting"
                @click="onDelete"
              >
                删除商品
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 同类好书 -->
      <section v-if="related.length > 0" class="related">
        <h3 class="section-title">同类好书</h3>
        <el-row :gutter="12">
          <el-col v-for="b in related" :key="b.id" :xs="12" :md="8" :lg="6">
            <div class="rel-card paper-card" @click="router.push(`/book/detail/${b.id}`)">
              <BookCover :src="b.coverImg" :title="b.title" size="sm" />
              <div class="rel-body">
                <p class="rel-title" :title="b.title">{{ b.title }}</p>
                <p class="rel-price">¥{{ fmtAmount(b.price) }}</p>
              </div>
            </div>
          </el-col>
        </el-row>
      </section>
    </template>
  </div>
</template>

<style scoped>
.back-row {
  margin-bottom: 4px;
}

.back-icon {
  margin-right: 4px;
}

.main-card {
  padding: 24px;
}

.detail-layout {
  display: flex;
  gap: 28px;
}

.cover-wrap {
  width: 320px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
}

.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.title {
  margin: 0 0 12px;
  font-family: var(--font-serif);
  font-size: 24px;
  line-height: 1.4;
}

.sold-tag {
  vertical-align: middle;
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 12px;
}

.price {
  color: var(--price-color);
  font-size: 28px;
  font-weight: 700;
}

.original-price {
  color: var(--el-text-color-secondary);
  text-decoration: line-through;
  font-size: 14px;
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.chip {
  font-size: 12px;
  line-height: 1;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-secondary);
}

.meta-item {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.seller-card {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding: 12px 14px;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-extra-light);
  border-radius: 10px;
}

.seller-info {
  flex: 1;
  min-width: 0;
}

.seller-name {
  font-weight: 600;
}

.seller-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 2px;
}

.description-block {
  margin-bottom: 16px;
}

.block-label {
  font-weight: 600;
  margin-bottom: 8px;
  padding-left: 8px;
  border-left: 3px solid var(--el-color-primary);
  line-height: 1.2;
}

.description {
  white-space: pre-wrap;
  color: var(--el-text-color-regular);
  line-height: 1.7;
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  padding: 12px 14px;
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

/* 同类好书 */
.related {
  margin-top: 24px;
}

.section-title {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin: 0 0 12px;
}

.rel-card {
  overflow: hidden;
  cursor: pointer;
  margin-bottom: 12px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.rel-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(80, 62, 30, 0.09);
}

.rel-body {
  padding: 8px 10px 10px;
}

.rel-title {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rel-price {
  color: var(--price-color);
  font-size: 14px;
  font-weight: 700;
  margin-top: 4px;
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

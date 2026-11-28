<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  cancelOrder,
  finishOrder,
  getOrderDetail,
  payOrder,
  type OrderDetail,
} from '@/api/order'
import { useUserStore } from '@/stores/user'
import { STATUS_TAG_TYPE, fmtAmount, fmtTime } from './status'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const orderId = route.params.id as string

const loading = ref(false)
/** 403：非买卖双方 */
const forbidden = ref(false)
/** 订单不存在或其他加载失败 */
const failed = ref(false)
const detail = ref<OrderDetail | null>(null)
const acting = ref(false)

const isBuyer = computed(
  () => detail.value !== null && userStore.userInfo?.id === detail.value.buyerId,
)
const isSeller = computed(
  () => detail.value !== null && userStore.userInfo?.id === detail.value.sellerId,
)

/** 对方信息：买家视角=卖家，卖家视角=买家 */
const counterparty = computed(() => {
  const d = detail.value
  if (!d) return null
  return isBuyer.value
    ? { id: d.sellerId, name: d.sellerNickname || '—', phone: d.sellerPhone, role: '卖家' }
    : { id: d.buyerId, name: d.buyerNickname || '—', phone: d.buyerPhone, role: '买家' }
})

/** 时间线进度：0=创建 1=已付款 2=完成；已取消停在付款节点 */
const timelineActive = computed(() => {
  const s = detail.value?.status
  if (s === 0) return 0
  if (s === 1 || s === 3) return 1
  return 2
})

async function load() {
  loading.value = true
  forbidden.value = false
  failed.value = false
  try {
    detail.value = await getOrderDetail(orderId)
  } catch (err) {
    const code = (err as { code?: number }).code
    if (code === 403) forbidden.value = true
    else failed.value = true
  } finally {
    loading.value = false
  }
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/order/my-buy')
}

async function doPay() {
  acting.value = true
  try {
    await payOrder(orderId)
    ElMessage.success('付款成功')
    await load()
  } catch {
    /* 拦截器提示 */
  } finally {
    acting.value = false
  }
}

async function doFinish() {
  acting.value = true
  try {
    await finishOrder(orderId)
    ElMessage.success('订单已完成')
    await load()
  } catch {
    /* 拦截器提示 */
  } finally {
    acting.value = false
  }
}

async function doCancel() {
  const ok = await ElMessageBox.confirm('取消后订单进入终态且不可恢复，确定取消吗？', '取消订单', {
    type: 'warning',
    confirmButtonText: '确定取消',
    cancelButtonText: '再想想',
  }).then(
    () => true,
    () => false,
  )
  if (!ok) return
  acting.value = true
  try {
    await cancelOrder(orderId)
    ElMessage.success('订单已取消')
    await load()
  } catch {
    /* 拦截器提示 */
  } finally {
    acting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="detail-page">
    <!-- 无权访问 -->
    <template v-if="forbidden">
      <EmptyState description="无权查看该订单">
        <el-button type="primary" @click="goBack">返回</el-button>
      </EmptyState>
    </template>

    <template v-else-if="failed">
      <EmptyState description="订单不存在或加载失败">
        <el-button type="primary" @click="goBack">返回</el-button>
      </EmptyState>
    </template>

    <template v-else-if="detail">
      <el-card shadow="never">
        <!-- 头部：状态 + 订单号 -->
        <div class="head">
          <el-tag :type="STATUS_TAG_TYPE[detail.status]" size="large">
            {{ detail.statusText }}
          </el-tag>
          <span class="order-no">订单号：{{ detail.orderNo }}</span>
        </div>

        <!-- 时间线：创建 → 付款 → 完成 -->
        <el-steps :active="timelineActive" align-center class="timeline">
          <el-step title="创建订单" :description="fmtTime(detail.createTime)" />
          <el-step
            title="付款"
            :description="detail.status === 0 ? '待付款' : detail.status === 3 ? '已取消' : '已付款'"
          />
          <el-step title="完成" :description="detail.finishTime ? fmtTime(detail.finishTime) : '—'" />
        </el-steps>

        <!-- 关键信息 -->
        <div class="info-grid">
          <p>
            <span class="label">金额</span>
            <span class="amount">¥{{ fmtAmount(detail.amount) }}</span>
          </p>
          <!-- 取货码：仅待自提时展示，买卖双方可见 -->
          <p v-if="detail.status === 1">
            <span class="label">取货码</span>
            <span class="pickup-code">{{ detail.pickupCode }}</span>
          </p>
          <p>
            <span class="label">备注</span>
            {{ detail.remark || '无' }}
          </p>
        </div>

        <!-- 商品信息：点击跳商品详情（商品被删除后后端不返回封面/书名，兜底展示） -->
        <div class="section book" @click="router.push(`/book/detail/${detail.bookId}`)">
          <img
            v-if="detail.bookCoverImg"
            class="book-cover"
            :src="detail.bookCoverImg"
            :alt="detail.bookTitle"
          />
          <div v-else class="book-cover" aria-hidden="true"></div>
          <div>
            <p class="book-title">{{ detail.bookTitle || '商品已删除' }}</p>
            <p class="book-hint">点击查看商品详情</p>
          </div>
        </div>

        <!-- 对方信息：点击跳聊天（带昵称供聊天页头部展示） -->
        <div
          v-if="counterparty"
          class="section user"
          @click="router.push({ path: `/message/chat/${counterparty.id}`, query: { name: counterparty.name } })"
        >
          <el-avatar :size="40">{{ (counterparty.name || '对')[0] }}</el-avatar>
          <div>
            <p class="user-name">{{ counterparty.role }}：{{ counterparty.name }}</p>
            <p class="user-hint">{{ counterparty.phone || '点击联系对方' }}</p>
          </div>
        </div>

        <!-- 操作按钮：与列表页同一套规则 -->
        <div v-if="isBuyer && (detail.status === 0 || detail.status === 1)" class="action-bar">
          <template v-if="detail.status === 0">
            <el-button type="primary" size="large" :loading="acting" @click="doPay">去付款</el-button>
            <el-button size="large" :disabled="acting" @click="doCancel">取消订单</el-button>
          </template>
          <el-button v-else type="success" size="large" :loading="acting" @click="doFinish">
            确认完成
          </el-button>
        </div>
        <!-- 卖家在待自提时取货码已在上方高亮展示；已完成/已取消无按钮 -->
      </el-card>
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px;
  min-height: 300px;
}

.head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-no {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  font-family: monospace;
}

.timeline {
  margin: 24px 0 8px;
}

.info-grid p {
  margin: 8px 0;
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.label {
  display: inline-block;
  width: 64px;
  color: var(--el-text-color-secondary);
}

.amount {
  color: var(--el-color-danger);
  font-weight: 700;
  font-size: 18px;
}

.pickup-code {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 6px;
  font-family: monospace;
  color: var(--el-color-warning-dark-2);
  background: var(--el-color-warning-light-9);
  border: 1px solid var(--el-color-warning-light-5);
  padding: 2px 12px;
  border-radius: 6px;
}

.section {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  margin-top: 12px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.section:hover {
  box-shadow: var(--el-box-shadow-light);
}

.book-cover {
  width: 56px;
  height: 74px;
  object-fit: cover;
  border-radius: 4px;
  background: var(--el-fill-color-light);
}

.book-title {
  font-weight: 600;
}

.book-hint,
.user-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.user-name {
  font-weight: 600;
}

.action-bar {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  display: flex;
  gap: 12px;
}

.action-bar .el-button {
  min-width: 140px;
}
</style>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  cancelOrder,
  finishOrder,
  getMyBuyOrders,
  getMySellOrders,
  payOrder,
  type OrderStatus,
  type OrderVO,
} from '@/api/order'
import { STATUS_FILTERS, STATUS_TAG_TYPE, fmtAmount, fmtTime } from './status'
import EmptyState from '@/components/EmptyState.vue'
import BookCover from '@/components/BookCover.vue'

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 10

/** Tab 由路径决定：/order/my-buy → 买家视角，/order/my-sell → 卖家视角 */
const activeTab = computed<'buy' | 'sell'>(() => (route.path === '/order/my-sell' ? 'sell' : 'buy'))

const statusFilter = ref<OrderStatus | ''>('')
const pageNum = ref(1)
const loading = ref(false)
const list = ref<OrderVO[]>([])
const total = ref(0)

async function load() {
  loading.value = true
  try {
    // 注意状态码 0（待付款）是合法筛选值，不能写 `|| undefined`
    const status = statusFilter.value === '' ? undefined : statusFilter.value
    const data =
      activeTab.value === 'buy'
        ? await getMyBuyOrders(pageNum.value, PAGE_SIZE, status)
        : await getMySellOrders(pageNum.value, PAGE_SIZE, status)
    list.value = data.list ?? []
    total.value = data.total ?? 0
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loading.value = false
  }
}

// 切 Tab：重置筛选回到第一页
watch(activeTab, () => {
  statusFilter.value = ''
  pageNum.value = 1
  load()
})

// 状态筛选：回第一页再查
watch(statusFilter, () => {
  pageNum.value = 1
  load()
})

function onTabChange(name: string | number) {
  const tab = name === 'sell' ? 'sell' : 'buy'
  if (tab !== activeTab.value) {
    router.replace(tab === 'sell' ? '/order/my-sell' : '/order/my-buy')
  }
}

function changePage(p: number) {
  pageNum.value = p
  load()
}

// ---- 状态操作：成功后刷新当前列表（筛选+分页不变，按钮状态随之更新）----

async function doPay(o: OrderVO) {
  try {
    await payOrder(o.id)
    ElMessage.success('付款成功')
    await load()
  } catch {
    /* 拦截器提示 */
  }
}

async function doFinish(o: OrderVO) {
  try {
    await finishOrder(o.id)
    ElMessage.success('订单已完成')
    await load()
  } catch {
    /* 拦截器提示 */
  }
}

async function doCancel(o: OrderVO) {
  const ok = await ElMessageBox.confirm('取消后订单进入终态且不可恢复，确定取消吗？', '取消订单', {
    type: 'warning',
    confirmButtonText: '确定取消',
    cancelButtonText: '再想想',
  }).then(
    () => true,
    () => false,
  )
  if (!ok) return
  try {
    await cancelOrder(o.id)
    ElMessage.success('订单已取消')
    await load()
  } catch {
    /* 拦截器提示 */
  }
}

onMounted(load)
</script>

<template>
  <div class="orders-page page-narrow">
    <el-card shadow="never">
      <el-tabs :model-value="activeTab" @tab-change="onTabChange">
        <el-tab-pane label="我买到的" name="buy" />
        <el-tab-pane label="我卖出的" name="sell" />
      </el-tabs>

      <div class="filter-row">
        <el-select v-model="statusFilter" placeholder="全部状态" class="status-select">
          <el-option
            v-for="s in STATUS_FILTERS"
            :key="String(s.value)"
            :label="s.label"
            :value="s.value"
          />
        </el-select>
        <span class="total-hint">共 {{ total }} 单</span>
      </div>

      <div v-loading="loading" class="order-list">
        <template v-if="list.length > 0">
          <div
            v-for="o in list"
            :key="o.id"
            class="order-card"
            @click="router.push(`/order/detail/${o.id}`)"
          >
            <div class="cover-box">
              <!-- 商品被卖家删除后无封面，BookCover 兜底占位避免裂图 -->
              <BookCover :src="o.bookCoverImg" :title="o.bookTitle || '已删商品'" size="sm" />
            </div>
            <div class="mid">
              <p class="title">{{ o.bookTitle || '商品已删除' }}</p>
              <p class="meta">
                <span>{{ fmtTime(o.createTime) }}</span>
                <span>·</span>
                <span>{{ activeTab === 'buy' ? '卖家' : '买家' }}：{{ o.counterpartyNickname || '—' }}</span>
              </p>
            </div>
            <div class="right" @click.stop>
              <p class="amount">¥{{ fmtAmount(o.amount) }}</p>
              <el-tag :type="STATUS_TAG_TYPE[o.status]" size="small">
                {{ o.statusText }}
              </el-tag>

              <!-- 卖家 + 待自提：高亮取货码 -->
              <div v-if="activeTab === 'sell' && o.status === 1" class="pickup-code">
                取货码 <b>{{ o.pickupCode }}</b>
              </div>

              <!-- 操作按钮：按角色与状态动态显示 -->
              <div v-if="activeTab === 'buy' && (o.status === 0 || o.status === 1)" class="btns">
                <template v-if="o.status === 0">
                  <el-button type="primary" size="small" @click="doPay(o)">去付款</el-button>
                  <el-button size="small" @click="doCancel(o)">取消</el-button>
                </template>
                <el-button v-else type="success" size="small" @click="doFinish(o)">确认完成</el-button>
              </div>
            </div>
          </div>
        </template>
        <EmptyState v-else-if="!loading" description="暂无相关订单">
          <el-button type="primary" @click="router.push('/book/list')">去逛逛</el-button>
        </EmptyState>
      </div>

      <div v-if="total > PAGE_SIZE" class="pagination-wrap">
        <el-pagination
          :current-page="pageNum"
          :page-size="PAGE_SIZE"
          :total="total"
          background
          layout="prev, pager, next, total"
          @current-change="changePage"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.status-select {
  width: 140px;
}

.total-hint {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.order-list {
  min-height: 200px;
}

.order-card {
  display: flex;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.order-card:hover {
  box-shadow: var(--el-box-shadow-light);
}

.cover-box {
  width: 72px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--el-fill-color-light);
}

.mid {
  flex: 1;
  min-width: 0;
}

.title {
  font-weight: 600;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  display: flex;
  gap: 6px;
}

.right {
  text-align: right;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.amount {
  color: var(--el-color-danger);
  font-weight: 700;
}

.pickup-code {
  background: var(--el-color-warning-light-9);
  border: 1px solid var(--el-color-warning-light-5);
  color: var(--el-color-warning-dark-2);
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 14px;
}

.pickup-code b {
  font-size: 18px;
  letter-spacing: 4px;
  font-family: monospace;
}

.btns {
  display: flex;
  gap: 4px;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 8px;
}
</style>

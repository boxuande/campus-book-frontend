<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminCancelOrder, getAdminOrders, type AdminOrder } from '@/api/admin'
import type { OrderStatus } from '@/api/order'
import { STATUS_FILTERS, STATUS_TAG_TYPE, fmtAmount, fmtTime } from '@/views/order/status'

const PAGE_SIZE = 10

const loading = ref(false)
const list = ref<AdminOrder[]>([])
const total = ref(0)
const pageNum = ref(1)
const status = ref<number | ''>('')
const orderNo = ref('')

onMounted(load)

async function load() {
  loading.value = true
  try {
    const data = await getAdminOrders({
      status: status.value === '' ? undefined : status.value,
      orderNo: orderNo.value.trim() || undefined,
      pageNum: pageNum.value,
      pageSize: PAGE_SIZE,
    })
    list.value = data.list ?? []
    total.value = data.total
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loading.value = false
  }
}

/** 筛选变更：回第一页再查 */
function search() {
  pageNum.value = 1
  load()
}

function cancel(row: AdminOrder) {
  ElMessageBox.confirm(
    `确定强制取消订单 ${row.orderNo} 吗？商品将重新回到在售。`,
    '确认操作',
    { type: 'warning', confirmButtonText: '确定', cancelButtonText: '再想想' },
  )
    .then(async () => {
      try {
        await adminCancelOrder(row.id)
        ElMessage.success('已取消')
        load()
      } catch {
        // 失败提示由拦截器统一处理
      }
    })
    .catch(() => {})
}
</script>

<template>
  <div>
    <h2 class="page-title">订单干预</h2>

    <div class="paper-card toolbar">
      <el-input
        v-model="orderNo"
        placeholder="订单号前缀"
        clearable
        class="search-input"
        @keyup.enter="search"
        @clear="search"
      />
      <el-select v-model="status" class="status-select" @change="search">
        <el-option
          v-for="f in STATUS_FILTERS"
          :key="String(f.value)"
          :label="f.label"
          :value="f.value"
        />
      </el-select>
      <el-button type="primary" plain @click="search">查询</el-button>
    </div>

    <el-table v-loading="loading" :data="list" class="table">
      <el-table-column label="订单号" width="210">
        <template #default="{ row }">
          <span class="order-no">{{ row.orderNo }}</span>
        </template>
      </el-table-column>
      <el-table-column label="图书" min-width="180">
        <template #default="{ row }">
          <span class="book-title">{{ row.bookTitle || '（已删除）' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="买家" width="120">
        <template #default="{ row }">{{ row.buyerNickname || row.buyerId }}</template>
      </el-table-column>
      <el-table-column label="卖家" width="120">
        <template #default="{ row }">{{ row.sellerNickname || row.sellerId }}</template>
      </el-table-column>
      <el-table-column label="金额" width="100">
        <template #default="{ row }">
          <span class="price">¥ {{ fmtAmount(row.amount) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="STATUS_TAG_TYPE[row.status as OrderStatus] ?? 'info'" size="small">{{ row.statusText }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="下单时间" width="170">
        <template #default="{ row }">{{ fmtTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="110" fixed="right">
        <template #default="{ row }">
          <!-- 仅进行中的订单可强制取消 -->
          <el-button v-if="row.status === 0 || row.status === 1" link type="danger" @click="cancel(row)">
            强制取消
          </el-button>
          <span v-else class="no-op">—</span>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap" v-if="total > PAGE_SIZE">
      <el-pagination
        background
        layout="prev, pager, next, total"
        :total="total"
        :page-size="PAGE_SIZE"
        :current-page="pageNum"
        @current-change="(p: number) => { pageNum = p; load() }"
      />
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  margin-bottom: 14px;
}

.search-input {
  width: 260px;
}

.status-select {
  width: 130px;
}

.table {
  width: 100%;
}

.order-no {
  font-family: monospace;
  font-size: 12px;
}

.book-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.price {
  color: var(--price-color);
  font-weight: 700;
}

.no-op {
  color: var(--el-text-color-secondary);
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 18px;
}
</style>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  adminDeleteBook,
  adminOfflineBook,
  adminOnlineBook,
  getAdminBooks,
  type AdminBook,
} from '@/api/admin'
import { BOOK_CATEGORIES } from '@/api/book'
import { fmtAmount, fmtTime } from '@/views/order/status'
import BookCover from '@/components/BookCover.vue'

const PAGE_SIZE = 10

/** 图书状态 → el-tag 颜色 */
const STATUS_TAG: Record<number, 'info' | 'success' | 'warning'> = {
  0: 'info',
  1: 'success',
  2: 'warning',
}

const loading = ref(false)
const list = ref<AdminBook[]>([])
const total = ref(0)
const pageNum = ref(1)
const keyword = ref('')
const status = ref<number | ''>('')
const category = ref('')

onMounted(load)

async function load() {
  loading.value = true
  try {
    const data = await getAdminBooks({
      keyword: keyword.value.trim() || undefined,
      status: status.value === '' ? undefined : status.value,
      category: category.value || undefined,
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

async function runAction(action: () => Promise<unknown>, successMsg: string) {
  try {
    await action()
    ElMessage.success(successMsg)
    load()
  } catch {
    // 失败提示由拦截器统一处理
  }
}

function offline(row: AdminBook) {
  ElMessageBox.confirm(
    `确定下架「${row.title}」吗？下架后前台不再展示。`,
    '确认操作',
    { type: 'warning', confirmButtonText: '确定', cancelButtonText: '再想想' },
  )
    .then(() => runAction(() => adminOfflineBook(row.id), '已下架'))
    .catch(() => {})
}

function online(row: AdminBook) {
  runAction(() => adminOnlineBook(row.id), '已恢复上架')
}

function remove(row: AdminBook) {
  ElMessageBox.confirm(
    `确定删除「${row.title}」吗？删除后前台不再展示，且不可恢复。`,
    '确认操作',
    { type: 'warning', confirmButtonText: '确定', cancelButtonText: '再想想' },
  )
    .then(() => runAction(() => adminDeleteBook(row.id), '已删除'))
    .catch(() => {})
}
</script>

<template>
  <div>
    <h2 class="page-title">图书审核</h2>

    <div class="paper-card toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索书名"
        clearable
        class="search-input"
        @keyup.enter="search"
        @clear="search"
      />
      <el-select v-model="status" class="status-select" @change="search">
        <el-option label="全部状态" value="" />
        <el-option label="在售" :value="1" />
        <el-option label="已下架" :value="0" />
        <el-option label="已售出" :value="2" />
      </el-select>
      <el-select v-model="category" class="category-select" @change="search">
        <el-option label="全部分类" value="" />
        <el-option v-for="c in BOOK_CATEGORIES" :key="c" :label="c" :value="c" />
      </el-select>
      <el-button type="primary" plain @click="search">查询</el-button>
    </div>

    <el-table v-loading="loading" :data="list" class="table">
      <el-table-column label="图书" min-width="240">
        <template #default="{ row }">
          <div class="book-cell">
            <div class="cover-box">
              <BookCover :src="row.coverImg" :title="row.title" size="sm" />
            </div>
            <div class="book-meta">
              <RouterLink :to="`/book/detail/${row.id}`" class="book-title">{{ row.title }}</RouterLink>
              <div class="book-sub">{{ row.category }} · 卖家 {{ row.sellerNickname || row.sellerId }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="价格" width="100">
        <template #default="{ row }">
          <span class="price">¥ {{ fmtAmount(row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="STATUS_TAG[row.status] ?? 'info'" size="small">{{ row.statusText }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="浏览量" width="90" prop="viewCount" />
      <el-table-column label="发布时间" width="170">
        <template #default="{ row }">{{ fmtTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 1" link type="danger" @click="offline(row)">下架</el-button>
          <el-button v-else-if="row.status === 0" link type="success" @click="online(row)">恢复上架</el-button>
          <el-button
            v-if="row.status === 0 || row.status === 1"
            link
            type="danger"
            @click="remove(row)"
          >
            删除
          </el-button>
          <span v-if="row.status === 2" class="no-op">—</span>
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
  width: 220px;
}

.status-select,
.category-select {
  width: 130px;
}

.table {
  width: 100%;
}

.book-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* BookCover 是 width:100% 的自适应组件，表格里用定宽容器呈现缩略图 */
.cover-box {
  width: 48px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
}

.book-meta {
  min-width: 0;
}

.book-title {
  font-weight: 600;
  color: var(--el-text-color-primary);
  text-decoration: none;
}

.book-title:hover {
  color: var(--el-color-primary);
}

.book-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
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

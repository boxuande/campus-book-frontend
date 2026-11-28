<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getBookList, BOOK_CATEGORIES, type BookQuery, type BookVO } from '@/api/book'
import { fmtAmount } from '@/views/order/status'
import EmptyState from '@/components/EmptyState.vue'
import BookCover from '@/components/BookCover.vue'

const router = useRouter()

const SORT_OPTIONS = [
  { value: 'newest', label: '最新发布' },
  { value: 'price_asc', label: '价格从低到高' },
  { value: 'price_desc', label: '价格从高到低' },
] as const

/** 查询条件：keyword/category/sortBy + 分页 */
const query = reactive({
  keyword: '',
  category: '',
  sortBy: 'newest' as BookQuery['sortBy'],
  pageNum: 1,
  pageSize: 12,
})

const loading = ref(false)
const list = ref<BookVO[]>([])
const total = ref(0)

async function load() {
  loading.value = true
  try {
    const data = await getBookList({
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      keyword: query.keyword.trim() || undefined,
      category: query.category || undefined,
      sortBy: query.sortBy,
    })
    list.value = data.list ?? []
    total.value = data.total ?? 0
  } catch {
    // 失败 toast 已由拦截器统一处理；列表留空走 EmptyState
  } finally {
    loading.value = false
  }
}

onMounted(load)

/** 清空筛选回第 1 页重新请求 */
function resetFilters() {
  query.keyword = ''
  query.category = ''
  query.pageNum = 1
  load()
}
</script>

<template>
  <!-- 搜索栏：点搜索/改筛选都回到第 1 页重新请求 -->
  <div class="list-page page-wide">
    <div class="filter-bar paper-card">
      <div class="filters">
        <el-input
          v-model="query.keyword"
          placeholder="搜索书名/描述"
          clearable
          class="filter-item keyword"
          @keyup.enter="() => { query.pageNum = 1; load() }"
        />
        <el-select
          v-model="query.category"
          placeholder="全部分类"
          clearable
          class="filter-item"
          @change="() => { query.pageNum = 1; load() }"
        >
          <el-option v-for="c in BOOK_CATEGORIES" :key="c" :label="c" :value="c" />
        </el-select>
        <el-select
          v-model="query.sortBy"
          class="filter-item"
          @change="() => { query.pageNum = 1; load() }"
        >
          <el-option v-for="o in SORT_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
        <el-button type="primary" class="filter-item" @click="() => { query.pageNum = 1; load() }">
          搜索
        </el-button>
      </div>
    </div>

    <div v-loading="loading" class="grid-wrap">
      <el-row :gutter="16" v-if="list.length > 0">
        <el-col
          v-for="book in list"
          :key="book.id"
          :xs="24"
          :sm="24"
          :md="12"
          :lg="6"
        >
          <div class="book-card paper-card" @click="router.push(`/book/detail/${book.id}`)">
            <BookCover :src="book.coverImg" :title="book.title" size="sm" />
            <div class="card-body">
              <p class="title" :title="book.title">{{ book.title }}</p>
              <p class="meta-row">
                <span class="chip">{{ book.category }}</span>
                <span class="views">{{ book.viewCount }} 人浏览</span>
              </p>
              <p class="price">¥{{ fmtAmount(book.price) }}</p>
              <p class="meta">
                <span>{{ book.sellerNickname || '匿名卖家' }}</span>
                <span>{{ book.createTime?.slice(0, 10) }}</span>
              </p>
            </div>
          </div>
        </el-col>
      </el-row>
      <EmptyState v-else description="没有找到相关图书，换个关键词试试">
        <el-button v-if="query.keyword || query.category" @click="resetFilters">清空筛选条件</el-button>
      </EmptyState>
    </div>

    <!-- 分页：仅在有数据时显示 -->
    <div v-if="total > 0" class="pagination-wrap">
      <el-pagination
        v-model:current-page="query.pageNum"
        :page-size="query.pageSize"
        :total="total"
        background
        layout="prev, pager, next, total"
        @current-change="load"
      />
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  padding: 12px 16px;
  margin-bottom: 20px;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.filter-item {
  width: 180px;
}

.filter-item.keyword {
  flex: 1;
  min-width: 200px;
  max-width: 360px;
}

.grid-wrap {
  min-height: 300px;
}

.book-card {
  overflow: hidden;
  cursor: pointer;
  margin-bottom: 16px;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.book-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(80, 62, 30, 0.09);
  border-color: var(--el-border-color-light);
}

.card-body {
  padding: 10px 12px 12px;
}

.title {
  font-weight: 600;
  line-height: 1.4;
  height: 2.8em;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 6px 0;
}

.chip {
  font-size: 12px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-secondary);
}

.views {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.price {
  color: var(--price-color);
  font-size: 17px;
  font-weight: 700;
  margin: 4px 0;
}

.meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}
</style>

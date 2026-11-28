<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getMyBooks,
  offlineBook,
  onlineBook,
  markBookSold,
  deleteBook,
  type MyBookVO,
} from '@/api/book'
import { fmtAmount } from '@/views/order/status'
import EmptyState from '@/components/EmptyState.vue'

const router = useRouter()

const PAGE_SIZE = 12

const activeTab = ref<number | undefined>(undefined)
const pageNum = ref(1)
const total = ref(0)
const loading = ref(false)
const list = ref<MyBookVO[]>([])

/** el-tabs 的 name 是字符串，全部用 '' 表示 */
const tabName = computed(() => (activeTab.value === undefined ? '' : String(activeTab.value)))

async function load() {
  loading.value = true
  try {
    const data = await getMyBooks({
      pageNum: pageNum.value,
      pageSize: PAGE_SIZE,
      status: activeTab.value,
    })
    list.value = data.list ?? []
    total.value = data.total ?? 0
  } catch {
    // 失败 toast 已由拦截器统一处理
  } finally {
    loading.value = false
  }
}

function onTabChange(name: number | string) {
  activeTab.value = name === '' ? undefined : Number(name)
  pageNum.value = 1
  load()
}

function changePage(p: number) {
  pageNum.value = p
  load()
}

function statusTagType(statusText: string): 'success' | 'info' | 'warning' {
  if (statusText === '在售中') return 'success'
  if (statusText === '已售出') return 'warning'
  return 'info'
}

/** 状态变更统一流程：确认 → 调接口 → 提示 → 重载列表 */
async function runAction(confirmMsg: string, action: () => Promise<unknown>, successMsg: string) {
  const ok = await ElMessageBox.confirm(confirmMsg, '确认操作', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '再想想',
  }).then(
    () => true,
    () => false,
  )
  if (!ok) return
  try {
    await action()
    ElMessage.success(successMsg)
    await load()
  } catch {
    // 失败由拦截器统一 toast
  }
}

const doOffline = (b: MyBookVO) =>
  runAction(`下架「${b.title}」后不再出现在列表，可随时重新上架。`, () => offlineBook(b.id), '已下架')
const doOnline = (b: MyBookVO) =>
  runAction(`重新上架「${b.title}」？`, () => onlineBook(b.id), '已上架')
const doSold = (b: MyBookVO) =>
  runAction(`确认「${b.title}」已售出？标记后不可再编辑/下架。`, () => markBookSold(b.id), '已标记售出')
const doRemove = (b: MyBookVO) =>
  runAction(`删除「${b.title}」后不可恢复，已完成订单仍保留记录。`, () => deleteBook(b.id), '已删除')

onMounted(load)
</script>

<template>
  <div class="my-books-page">
    <el-card shadow="never">
      <el-tabs :model-value="tabName" @tab-change="onTabChange">
        <el-tab-pane label="全部" name="" />
        <el-tab-pane label="在售中" name="1" />
        <el-tab-pane label="已下架" name="0" />
        <el-tab-pane label="已售出" name="2" />
      </el-tabs>

      <div v-loading="loading" class="grid-wrap">
        <el-row :gutter="16" v-if="list.length > 0">
          <el-col v-for="b in list" :key="b.id" :xs="24" :sm="12" :md="8" :lg="6">
            <el-card shadow="hover" class="book-card">
              <div class="cover-wrap" @click="router.push(`/book/detail/${b.id}`)">
                <img v-if="b.coverImg" class="cover" :src="b.coverImg" :alt="b.title" loading="lazy" />
                <!-- 封面缺失兜底（商品刚删除等场景） -->
                <div v-else class="cover" aria-hidden="true"></div>
                <el-tag class="status-tag" :type="statusTagType(b.statusText)" size="small">
                  {{ b.statusText }}
                </el-tag>
              </div>
              <div class="info">
                <p class="title" :title="b.title">{{ b.title }}</p>
                <p class="price">¥{{ fmtAmount(b.price) }}</p>
                <p class="meta">
                  <span>浏览 {{ b.viewCount }}</span>
                  <span>{{ b.createTime?.slice(0, 10) }}</span>
                </p>
                <!-- 操作按钮：按状态显示 -->
                <div class="btns">
                  <el-button v-if="b.status === 1" size="small" @click="doOffline(b)">下架</el-button>
                  <el-button v-if="b.status === 1" size="small" type="success" @click="doSold(b)">
                    标记售出
                  </el-button>
                  <el-button v-if="b.status === 0" size="small" type="primary" @click="doOnline(b)">
                    重新上架
                  </el-button>
                  <el-button size="small" type="danger" plain @click="doRemove(b)">删除</el-button>
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>
        <EmptyState v-else-if="!loading" description="还没有发布过图书">
          <el-button type="primary" @click="router.push('/book/publish')">去发布</el-button>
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
.my-books-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px;
}

.grid-wrap {
  min-height: 300px;
}

.book-card {
  margin-bottom: 16px;
}

.cover-wrap {
  position: relative;
  cursor: pointer;
}

.cover {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 4px;
  background: var(--el-fill-color-light);
}

.status-tag {
  position: absolute;
  top: 8px;
  left: 8px;
}

.info {
  padding: 8px 2px 2px;
}

.title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.price {
  color: var(--el-color-danger);
  font-weight: 700;
  margin: 4px 0;
}

.meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.btns {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.btns .el-button {
  margin-left: 0;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}
</style>

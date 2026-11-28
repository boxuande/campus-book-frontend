<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { banUser, getAdminUsers, unbanUser, type AdminUser } from '@/api/admin'
import { fmtTime } from '@/views/order/status'

const PAGE_SIZE = 10

const loading = ref(false)
const list = ref<AdminUser[]>([])
const total = ref(0)
const pageNum = ref(1)
const keyword = ref('')
const status = ref<number | ''>('')

onMounted(load)

async function load() {
  loading.value = true
  try {
    const data = await getAdminUsers({
      keyword: keyword.value.trim() || undefined,
      status: status.value === '' ? undefined : status.value,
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

/** 搜索/筛选变更：回第一页再查 */
function search() {
  pageNum.value = 1
  load()
}

async function toggleBan(row: AdminUser) {
  const banning = row.status === 1
  try {
    await ElMessageBox.confirm(
      banning
        ? `确定封禁用户「${row.nickname || row.username}」吗？封禁后立即无法登录与使用。`
        : `确定解除「${row.nickname || row.username}」的封禁吗？`,
      '确认操作',
      { type: 'warning', confirmButtonText: '确定', cancelButtonText: '再想想' },
    )
  } catch {
    return // 取消
  }
  try {
    if (banning) {
      await banUser(row.id)
      ElMessage.success('已封禁')
    } else {
      await unbanUser(row.id)
      ElMessage.success('已解封')
    }
    load()
  } catch {
    // 失败提示由拦截器统一处理
  }
}
</script>

<template>
  <div>
    <h2 class="page-title">用户管理</h2>

    <div class="paper-card toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索用户名 / 昵称"
        clearable
        class="search-input"
        @keyup.enter="search"
        @clear="search"
      />
      <el-select v-model="status" class="status-select" @change="search">
        <el-option label="全部状态" value="" />
        <el-option label="正常" :value="1" />
        <el-option label="封禁" :value="0" />
      </el-select>
      <el-button type="primary" plain @click="search">查询</el-button>
    </div>

    <el-table v-loading="loading" :data="list" class="table">
      <el-table-column label="用户" min-width="160">
        <template #default="{ row }">
          <div class="user-cell">
            <el-avatar :size="32" :src="row.avatar || undefined">{{ (row.nickname || row.username)?.slice(0, 1) }}</el-avatar>
            <div class="user-meta">
              <div class="user-name">{{ row.nickname || row.username }}</div>
              <div class="user-username">{{ row.username }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="信用分" width="90" prop="creditScore" />
      <el-table-column label="角色" width="90">
        <template #default="{ row }">
          <el-tag v-if="row.role === 1" type="warning" size="small">管理员</el-tag>
          <el-tag v-else type="info" size="small">用户</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
            {{ row.status === 1 ? '正常' : '封禁' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="注册时间" width="170">
        <template #default="{ row }">{{ fmtTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <!-- 管理员账号不允许封禁 -->
          <el-button
            v-if="row.role !== 1 && row.status === 1"
            link
            type="danger"
            @click="toggleBan(row)"
          >
            封禁
          </el-button>
          <el-button
            v-else-if="row.role !== 1 && row.status === 0"
            link
            type="success"
            @click="toggleBan(row)"
          >
            解封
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
  width: 240px;
}

.status-select {
  width: 130px;
}

.table {
  width: 100%;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  font-weight: 600;
}

.user-username {
  font-size: 12px;
  color: var(--el-text-color-secondary);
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

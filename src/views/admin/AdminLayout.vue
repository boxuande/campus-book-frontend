<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { Odometer, Reading, Tickets, User } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const userStore = useUserStore()

/** 管理端菜单 */
const MENUS = [
  { path: '/admin/stats', label: '数据概览', icon: Odometer },
  { path: '/admin/users', label: '用户管理', icon: User },
  { path: '/admin/books', label: '图书审核', icon: Reading },
  { path: '/admin/orders', label: '订单干预', icon: Tickets },
]

const activeMenu = computed(() => {
  const hit = MENUS.find((m) => route.path.startsWith(m.path))
  return hit ? hit.path : route.path
})
</script>

<template>
  <div class="admin-shell">
    <header class="admin-header">
      <div class="brand">
        <span class="brand-name">校园书摊 · 管理后台</span>
        <span class="brand-sub">仅管理员可见</span>
      </div>
      <div class="header-actions">
        <RouterLink to="/book/list" class="back-link">返回前台</RouterLink>
        <el-button link type="danger" @click="userStore.logout()">退出登录</el-button>
      </div>
    </header>

    <div class="admin-body">
      <aside class="admin-aside">
        <el-menu :default-active="activeMenu" router class="admin-menu">
          <el-menu-item v-for="m in MENUS" :key="m.path" :index="m.path">
            <el-icon><component :is="m.icon" /></el-icon>
            <span>{{ m.label }}</span>
          </el-menu-item>
        </el-menu>
      </aside>

      <main class="admin-main">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--el-bg-color-page);
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 24px;
  background: var(--paper-card-bg);
  border-bottom: 1px solid var(--el-border-color-extra-light);
}

.brand {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.brand-name {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  color: var(--el-color-primary);
}

.brand-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-link {
  font-size: 13px;
  color: var(--el-text-color-regular);
  text-decoration: none;
}

.back-link:hover {
  color: var(--el-color-primary);
}

.admin-body {
  display: flex;
  align-items: stretch;
}

.admin-aside {
  width: 180px;
  flex-shrink: 0;
  padding: 16px 10px;
}

.admin-menu {
  border-right: none;
  background: transparent;
}

.admin-main {
  flex: 1;
  min-width: 0;
  padding: 20px 24px 40px;
}
</style>

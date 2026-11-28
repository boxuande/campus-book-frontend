<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { useUnreadStore } from '@/stores/unread'

const route = useRoute()
const userStore = useUserStore()
const unreadStore = useUnreadStore()

/** 当前高亮的菜单项：详情/聊天等子页归到对应入口 */
const activeMenu = computed(() => {
  if (route.path.startsWith('/order')) return '/order/my-buy'
  if (route.path.startsWith('/message')) return '/message/conversations'
  return route.path
})

/** 移动端抽屉菜单：路由变化自动收起 */
const mobileOpen = ref(false)
const NAV_LINKS = [
  { path: '/book/list', label: '首页' },
  { path: '/book/publish', label: '发布图书' },
  { path: '/book/my', label: '我的发布' },
  { path: '/order/my-buy', label: '我的订单' },
  { path: '/message/conversations', label: '消息' },
  { path: '/user/profile', label: '个人中心' },
]
/** 未登录不展示「个人中心」（进守卫会弹回登录页，无意义） */
const visibleLinks = computed(() =>
  NAV_LINKS.filter((l) => l.path !== '/user/profile' || userStore.isLoggedIn).concat(
    // 仅管理员展示「管理后台」入口
    userStore.userInfo?.role === 1 ? [{ path: '/admin/stats', label: '管理后台' }] : [],
  ),
)
watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  },
)
</script>

<template>
  <header class="nav-bar">
    <div class="nav-inner">
      <RouterLink to="/book/list" class="brand">
        <span class="brand-mark">书</span>
        校园书摊
      </RouterLink>

      <!-- 桌面端：router 模式菜单，点击 index 对应路径直接跳转 -->
      <el-menu mode="horizontal" :default-active="activeMenu" router class="menu desktop-only">
        <el-menu-item index="/book/list">首页</el-menu-item>
        <el-menu-item index="/book/publish">发布图书</el-menu-item>
        <el-menu-item index="/book/my">我的发布</el-menu-item>
        <el-menu-item index="/order/my-buy">我的订单</el-menu-item>
        <el-menu-item index="/message/conversations">
          <el-badge
            :value="unreadStore.count"
            :hidden="unreadStore.count === 0"
            :max="99"
            class="unread-badge"
          >
            消息
          </el-badge>
        </el-menu-item>
        <el-menu-item v-if="userStore.userInfo?.role === 1" index="/admin/stats">管理后台</el-menu-item>
      </el-menu>

      <div class="right desktop-only">
        <template v-if="userStore.isLoggedIn">
          <RouterLink to="/user/profile" class="me-link" title="个人中心">
            <el-avatar :size="28" :src="userStore.userInfo?.avatar || undefined" class="me-avatar">
              {{ (userStore.userInfo?.nickname || userStore.userInfo?.username || '用')[0] }}
            </el-avatar>
            <span class="nickname">{{ userStore.userInfo?.nickname || userStore.userInfo?.username || '用户' }}</span>
          </RouterLink>
          <el-button link type="danger" @click="userStore.logout()">退出登录</el-button>
        </template>
        <template v-else>
          <RouterLink to="/login" class="auth-link">
            <el-button link type="primary">登录</el-button>
          </RouterLink>
          <RouterLink to="/register" class="auth-link">
            <el-button link>注册</el-button>
          </RouterLink>
        </template>
      </div>

      <!-- 移动端：汉堡按钮开抽屉 -->
      <el-icon class="burger" @click="mobileOpen = true"><Menu /></el-icon>
    </div>
  </header>

  <el-drawer v-model="mobileOpen" title="校园书摊" size="70%">
    <nav class="drawer-nav">
      <RouterLink
        v-for="link in visibleLinks"
        :key="link.path"
        :to="link.path"
        class="drawer-link"
        :class="{ active: activeMenu === link.path }"
      >
        {{ link.label }}
        <el-badge
          v-if="link.path === '/message/conversations' && unreadStore.count > 0"
          :value="unreadStore.count"
          :max="99"
        />
      </RouterLink>
    </nav>
    <div class="drawer-auth">
      <template v-if="userStore.isLoggedIn">
        <span class="drawer-user">{{ userStore.userInfo?.nickname || userStore.userInfo?.username || '用户' }}</span>
        <el-button type="danger" plain size="small" @click="userStore.logout()">退出登录</el-button>
      </template>
      <template v-else>
        <RouterLink to="/login" class="auth-link">
          <el-button type="primary" size="small">登录</el-button>
        </RouterLink>
        <RouterLink to="/register" class="auth-link">
          <el-button size="small">注册</el-button>
        </RouterLink>
      </template>
    </div>
  </el-drawer>
</template>

<style scoped>
.nav-bar {
  border-bottom: 1px solid var(--el-border-color-lighter);
  background: var(--paper-card-bg);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 16px;
  display: flex;
  align-items: center;
  gap: 24px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 700;
  color: var(--el-color-primary);
  text-decoration: none;
  white-space: nowrap;
}

.brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--el-color-primary);
  color: #fff;
  font-size: 17px;
  display: grid;
  place-items: center;
}

.menu {
  flex: 1;
  border-bottom: none;
}

/* 覆盖 horizontal menu 自带的底边线，避免和外层边框叠影 */
.menu :deep(.el-menu-item) {
  border-bottom: none;
}

.unread-badge {
  vertical-align: middle;
}

.right {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.me-link {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.me-avatar {
  background: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-size: 13px;
}

.nickname {
  color: var(--el-text-color-regular);
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.auth-link {
  text-decoration: none;
}

.burger {
  display: none;
  font-size: 22px;
  color: var(--el-text-color-primary);
  cursor: pointer;
}

/* 移动端：收起菜单与右侧用户区，露出汉堡 */
@media (max-width: 768px) {
  .desktop-only {
    display: none;
  }

  .nav-inner {
    justify-content: space-between;
    gap: 8px;
  }

  .burger {
    display: block;
  }
}

/* 抽屉内容 */
.drawer-nav {
  display: flex;
  flex-direction: column;
}

.drawer-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 4px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-primary);
  font-size: 15px;
}

.drawer-link.active {
  color: var(--el-color-primary);
  font-weight: 600;
}

.drawer-auth {
  margin-top: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.drawer-user {
  flex: 1;
  color: var(--el-text-color-regular);
}
</style>

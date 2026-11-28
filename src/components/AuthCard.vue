<template>
  <!-- 登录/注册共用：全屏居中卡片，不放顶栏 -->
  <div class="auth-page">
    <el-card class="auth-card" shadow="always">
      <slot />
    </el-card>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--el-bg-color-page);
}

.auth-card {
  width: min(380px, calc(100vw - 32px));
  padding: 8px 8px 4px;
  --el-card-bg-color: var(--paper-card-bg);
  border-color: var(--el-border-color-lighter);
}
</style>

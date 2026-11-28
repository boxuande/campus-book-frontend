<script setup lang="ts">
defineProps<{
  /** 空状态描述文字 */
  description?: string
}>()
</script>

<template>
  <div class="empty-state">
    <el-empty :description="description ?? '暂无数据'">
      <!-- 允许调用方塞动作按钮，如「返回列表」 -->
      <slot />
    </el-empty>
  </div>
</template>

<style scoped>
.empty-state {
  padding: 40px 0;
}
</style>

<script setup lang="ts">
defineProps<{
  /** 空状态描述文字 */
  description?: string
}>()
</script>

<template>
  <div class="empty-state">
    <el-empty :description="description ?? '暂无数据'" />
  </div>
</template>

<style scoped>
.empty-state {
  padding: 40px 0;
}
</style>

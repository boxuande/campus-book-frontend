<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getConversations, type ConversationVO } from '@/api/message'
import { useUnreadStore } from '@/stores/unread'
import { fmtTime } from '@/views/order/status'
import EmptyState from '@/components/EmptyState.vue'

const router = useRouter()
const unreadStore = useUnreadStore()

const loading = ref(false)
const list = ref<ConversationVO[]>([])

async function load() {
  loading.value = true
  try {
    const data = await getConversations()
    list.value = data.list ?? []
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  load()
  // 进入页面刷新全局未读数
  unreadStore.refresh()
})
</script>

<template>
  <div v-loading="loading" class="conv-page page-narrow">
    <el-card shadow="never">
      <div class="page-head">
        <h2 class="title">消息</h2>
        <el-badge v-if="unreadStore.count > 0" :value="unreadStore.count" class="unread-badge" />
      </div>

      <template v-if="list.length > 0">
        <div
          v-for="c in list"
          :key="c.peerId"
          class="conv-item"
          @click="router.push({ path: `/message/chat/${c.peerId}`, query: { name: c.peerNickname || '' } })"
        >
          <el-avatar :size="44" :src="c.peerAvatar || undefined">
            {{ (c.peerNickname || '匿')[0] }}
          </el-avatar>
          <div class="conv-mid">
            <p class="peer-name">{{ c.peerNickname || '匿名用户' }}</p>
            <p class="last-msg">{{ c.lastContent }}</p>
          </div>
          <div class="conv-right">
            <span class="time">{{ fmtTime(c.lastCreateTime) }}</span>
            <el-badge v-if="c.unreadCount > 0" :value="c.unreadCount" class="dot" />
          </div>
        </div>
      </template>
      <EmptyState v-else-if="!loading" description="暂无消息，去商品页和卖家打个招呼吧">
        <el-button type="primary" @click="router.push('/book/list')">去逛逛</el-button>
      </EmptyState>
    </el-card>
  </div>
</template>

<style scoped>
.conv-page {
  min-height: 300px;
}

.page-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.title {
  margin: 0;
  font-size: 18px;
}

.conv-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 8px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  cursor: pointer;
}

.conv-item:last-child {
  border-bottom: none;
}

.conv-item:hover {
  background: var(--el-fill-color-lighter);
}

.conv-mid {
  flex: 1;
  min-width: 0;
}

.peer-name {
  font-weight: 600;
  margin-bottom: 4px;
}

.last-msg {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conv-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex-shrink: 0;
}

.time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>

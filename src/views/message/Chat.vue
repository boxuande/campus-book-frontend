<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getChatMessages, sendMessage, type MessageVO } from '@/api/message'
import { useUnreadStore } from '@/stores/unread'
import { fmtTime } from '@/views/order/status'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const unreadStore = useUnreadStore()

const peerId = Number(route.params.userId)
const PAGE_SIZE = 20

const loading = ref(false)
/** 历史消息追加中（上拉更多） */
const loadingMore = ref(false)
const messages = ref<MessageVO[]>([])
const pageNum = ref(1)
const total = ref(0)
const hasMore = computed(() => messages.value.length < total.value)

/** 对方昵称：会话页跳转时带 ?name=，兜底显示用户 id */
const peerName = computed(() => (route.query.name as string) || `用户${peerId}`)

const draft = ref('')
const listRef = ref<HTMLElement>()

/** 滚动到底部（新消息 / 首屏） */
function scrollToBottom(smooth = false) {
  nextTick(() => {
    listRef.value?.scrollTo({
      top: listRef.value.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    })
  })
}

async function loadFirst() {
  loading.value = true
  try {
    const data = await getChatMessages(peerId, 1, PAGE_SIZE)
    messages.value = data.list ?? []
    total.value = data.total ?? 0
    pageNum.value = 1
    // 后端返回前已标记已读，刷新全局未读数
    unreadStore.refresh()
    scrollToBottom()
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loading.value = false
  }
}

/** 滚动到顶部：加载更早的一页并 prepend，保持滚动位置不跳动 */
async function loadMore() {
  if (!hasMore.value || loadingMore.value || loading.value) return
  loadingMore.value = true
  try {
    const el = listRef.value
    const prevHeight = el?.scrollHeight ?? 0
    const prevTop = el?.scrollTop ?? 0

    const next = pageNum.value + 1
    const data = await getChatMessages(peerId, next, PAGE_SIZE)
    // 后端是 offset 分页，若期间有新消息会把边界"推"出重复项，按 id 去重
    const known = new Set(messages.value.map((m) => m.id))
    const older = (data.list ?? []).filter((m) => !known.has(m.id))
    if (older.length === 0) {
      total.value = messages.value.length
      return
    }
    messages.value = [...older, ...messages.value]
    pageNum.value = next
    // 等新节点渲染完后，把滚动位置补偿回来
    await nextTick()
    if (el) {
      el.scrollTop = el.scrollHeight - prevHeight + prevTop
    }
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loadingMore.value = false
  }
}

function onScroll() {
  const el = listRef.value
  if (el && el.scrollTop <= 0 && hasMore.value && !loadingMore.value && !loading.value) {
    loadMore()
  }
}

async function handleSend() {
  const content = draft.value.trim()
  if (!content) return
  try {
    await sendMessage({ toUserId: peerId, content })
    // 本地追加新气泡（接口只回消息 id，直接用本地数据构造）
    messages.value.push({
      id: Date.now(),
      content,
      bookId: null,
      bookTitle: null,
      bookCoverImg: null,
      isRead: 0,
      createTime: new Date().toISOString(),
      fromUserId: 0,
      toUserId: peerId,
      isMine: true,
    })
    draft.value = ''
    scrollToBottom(true)
  } catch {
    // 失败（如对方不存在）由拦截器统一提示
  }
}

onMounted(loadFirst)
</script>

<template>
  <div class="chat-page">
    <el-card shadow="never" class="chat-card" :body-style="{ padding: 0 }">
      <!-- 顶部：对方昵称 -->
      <div class="chat-head">
        <el-button text @click="router.push('/message/conversations')">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <span class="peer-title">{{ peerName }}</span>
      </div>

      <!-- 消息区 -->
      <div
        ref="listRef"
        v-loading="loading"
        class="msg-list"
        @scroll.passive="onScroll"
      >
        <p v-if="loadingMore" class="loading-more">加载更早的消息...</p>
        <p v-if="!hasMore && messages.length > 0" class="no-more">没有更早的消息了</p>

        <EmptyState v-if="!loading && messages.length === 0" description="还没有消息，打个招呼吧" />

        <div
          v-for="m in messages"
          :key="m.id"
          class="msg-row"
          :class="{ mine: m.isMine }"
        >
          <div class="bubble-wrap">
            <!-- 关联商品小卡片 -->
            <div
              v-if="m.bookId"
              class="book-card"
              @click.stop="router.push(`/book/detail/${m.bookId}`)"
            >
              <img class="book-cover" :src="m.bookCoverImg || ''" :alt="m.bookTitle || '商品'" />
              <span class="book-title">{{ m.bookTitle || '查看商品' }}</span>
            </div>
            <div class="bubble" :class="{ mine: m.isMine }">{{ m.content }}</div>
            <p class="msg-time">{{ fmtTime(m.createTime) }}</p>
          </div>
        </div>
      </div>

      <!-- 输入区 -->
      <div class="input-area">
        <el-input
          v-model="draft"
          placeholder="输入消息..."
          maxlength="500"
          @keyup.enter="handleSend"
        />
        <el-button type="primary" :disabled="!draft.trim()" @click="handleSend">发送</el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.chat-page {
  max-width: 640px;
  margin: 0 auto;
  padding: 16px;
}

.chat-card {
  display: flex;
  flex-direction: column;
}

.chat-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.peer-title {
  font-weight: 600;
}

.msg-list {
  height: 480px;
  overflow-y: auto;
  padding: 12px;
  background: var(--el-fill-color-lighter);
}

.loading-more,
.no-more {
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin: 4px 0 8px;
}

.msg-row {
  display: flex;
  margin-bottom: 12px;
}

.msg-row.mine {
  justify-content: flex-end;
}

.bubble-wrap {
  max-width: 72%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.msg-row.mine .bubble-wrap {
  align-items: flex-end;
}

.bubble {
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-blank);
  color: var(--el-text-color-primary);
  word-break: break-word;
  white-space: pre-wrap;
  font-size: 14px;
  line-height: 1.5;
}

.bubble.mine {
  background: var(--el-color-primary);
  color: #fff;
}

.msg-time {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.book-card {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--el-fill-color-blank);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 6px 10px;
  margin-bottom: 6px;
  cursor: pointer;
}

.book-card:hover {
  border-color: var(--el-color-primary);
}

.book-cover {
  width: 32px;
  height: 42px;
  object-fit: cover;
  border-radius: 3px;
  background: var(--el-fill-color-light);
}

.book-title {
  font-size: 13px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.input-area {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
@media (max-width: 640px) {
  .chat-page {
    padding: 0;
  }

  /* 全宽卡片：贴边、去圆角 */
  .chat-card {
    border-radius: 0;
    border-left: none;
    border-right: none;
  }

  .msg-list {
    height: calc(100vh - 132px);
  }
}
</style>

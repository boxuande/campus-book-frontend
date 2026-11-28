import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getUnreadCount } from '@/api/message'

/** 全局未读消息数：App 轮询、聊天页已读后都会更新这里 */
export const useUnreadStore = defineStore('unread', () => {
  const count = ref(0)

  /** 从后端拉取未读总数（仅登录状态下调用有意义；401 由拦截器统一踢登录） */
  async function refresh(): Promise<void> {
    try {
      count.value = await getUnreadCount()
    } catch {
      // 拉取失败保持现值，不打断页面
    }
  }

  /** 清零（进入聊天页已读后 / 退出登录时） */
  function clear(): void {
    count.value = 0
  }

  return { count, refresh, clear }
})

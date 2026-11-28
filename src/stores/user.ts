import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getMe, type UserInfo } from '@/api/user'
import { removeToken } from '@/utils/auth'
import { useUnreadStore } from '@/stores/unread'
import router from '@/router'

// UserInfo 类型定义在 api/user.ts（与本 store 保持同形），此处兼容性再导出
export type { UserInfo }

export const useUserStore = defineStore('user', () => {
  /** 当前登录用户，null 表示未拉取/未登录 */
  const userInfo = ref<UserInfo | null>(null)

  /** 是否已登录（以 userInfo 是否拉取成功为准） */
  const isLoggedIn = computed(() => userInfo.value !== null)

  /** 拉取当前登录用户信息：GET /api/user/me */
  async function fetchUserInfo(): Promise<UserInfo> {
    const data = await getMe()
    userInfo.value = data
    return data
  }

  /** 退出登录：清 token + 清用户信息 + 清未读数 + 跳登录页 */
  function logout(): void {
    removeToken()
    userInfo.value = null
    useUnreadStore().clear()
    router.push('/login')
  }

  return { userInfo, isLoggedIn, fetchUserInfo, logout }
})

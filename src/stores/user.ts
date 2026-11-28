import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import request from '@/utils/request'
import { removeToken } from '@/utils/auth'
import { useUnreadStore } from '@/stores/unread'
import router from '@/router'

/** 后端 UserVO（不含密码），返回体字段以登录/详情接口为准 */
export interface UserInfo {
  id: number
  username: string
  nickname: string | null
  avatar: string | null
  phone: string | null
  creditScore: number | null
  createTime: string | null
}

export const useUserStore = defineStore('user', () => {
  /** 当前登录用户，null 表示未拉取/未登录 */
  const userInfo = ref<UserInfo | null>(null)

  /** 是否已登录（以 userInfo 是否拉取成功为准） */
  const isLoggedIn = computed(() => userInfo.value !== null)

  /** 拉取当前登录用户信息：GET /api/user/me */
  async function fetchUserInfo(): Promise<UserInfo> {
    // 第二个泛型参数让返回类型等于解包后的 data 而非 AxiosResponse
    const data = await request.get<UserInfo, UserInfo>('/user/me')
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

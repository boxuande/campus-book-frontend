import request from '@/utils/request'

/** 登录返回体（后端 LoginVO：token + user，用户信息由 fetchUserInfo 统一拉取） */
export interface LoginVO {
  token: string
}

/** 后端 UserVO（不含密码） */
export interface UserInfo {
  id: number
  username: string
  nickname: string | null
  avatar: string | null
  phone: string | null
  creditScore: number | null
  createTime: string | null
}

export function login(data: { username: string; password: string }) {
  return request.post<LoginVO, LoginVO>('/user/login', data)
}

/** 注册（后端 RegisterDTO：username 3-20、password 6-20；phone 暂未入库） */
export function register(data: {
  username: string
  password: string
  nickname?: string
  phone?: string
}) {
  return request.post<number, number>('/user/register', data)
}

/** 当前登录用户信息 */
export function getMe() {
  return request.get<UserInfo, UserInfo>('/user/me')
}

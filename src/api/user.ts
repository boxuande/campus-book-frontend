import request from '@/utils/request'

/** 登录/改密返回体（后端 LoginVO：token + user） */
export interface LoginVO {
  token: string
  user: UserInfo
}

/** 后端 UserVO（不含密码） */
export interface UserInfo {
  id: number
  username: string
  nickname: string | null
  avatar: string | null
  phone: string | null
  creditScore: number | null
  /** 角色:0普通用户,1管理员 */
  role: 0 | 1
  createTime: string | null
}

export function login(data: { username: string; password: string }) {
  return request.post<LoginVO, LoginVO>('/user/login', data)
}

/** 注册（后端 RegisterDTO：username 3-20、password 6-20） */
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

/** 更新资料（昵称/头像/手机号，仅更新提供的字段），返回最新用户信息 */
export function updateProfile(data: { nickname?: string; phone?: string; avatar?: string }) {
  return request.put<UserInfo, UserInfo>('/user/update', data)
}

/** 修改密码：返回新 token + 用户信息（调用方应强制重新登录） */
export function updatePassword(data: { oldPassword: string; newPassword: string }) {
  return request.put<LoginVO, LoginVO>('/user/password', data)
}

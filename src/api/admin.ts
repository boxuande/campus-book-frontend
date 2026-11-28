import request from '@/utils/request'
import type { PageResult } from '@/api/book'

/** 管理端用户列表项（后端 AdminUserVO） */
export interface AdminUser {
  id: number
  username: string
  nickname: string | null
  avatar: string | null
  phone: string | null
  creditScore: number | null
  /** 角色:0普通用户,1管理员 */
  role: 0 | 1
  /** 账号状态:1正常,0封禁 */
  status: 0 | 1
  createTime: string | null
}

/** 管理端图书列表项（后端 AdminBookVO，含全部状态） */
export interface AdminBook {
  id: number
  title: string
  description: string | null
  price: string
  originalPrice: string | null
  coverImg: string | null
  category: string
  sellerId: number
  sellerNickname: string | null
  /** 状态:0下架,1在售,2已售出 */
  status: 0 | 1 | 2
  statusText: string
  viewCount: number
  createTime: string | null
}

/** 管理端订单列表项（后端 AdminOrderVO） */
export interface AdminOrder {
  id: number
  orderNo: string
  bookId: number
  bookTitle: string | null
  bookCoverImg: string | null
  amount: string
  status: 0 | 1 | 2 | 3
  statusText: string
  remark: string | null
  createTime: string | null
  finishTime: string | null
  buyerId: number
  buyerNickname: string | null
  sellerId: number
  sellerNickname: string | null
}

/** 管理端数据概览（后端 AdminStatsVO） */
export interface AdminStats {
  userTotal: number
  userBanned: number
  bookOnSale: number
  bookOffline: number
  bookSold: number
  orderUnpaid: number
  orderToPickup: number
  orderFinished: number
  orderCancelled: number
  /** 成交总额（BigDecimal 序列化为字符串） */
  turnover: string
  todayNewUsers: number
  todayNewOrders: number
  trend: { date: string; newUsers: number; newOrders: number }[]
}

// ---------- 数据概览 ----------

export function getStats() {
  return request.get<AdminStats, AdminStats>('/admin/stats')
}

// ---------- 用户管理 ----------

export function getAdminUsers(params: {
  keyword?: string
  status?: number | ''
  pageNum?: number
  pageSize?: number
}) {
  return request.get<PageResult<AdminUser>, PageResult<AdminUser>>('/admin/user/list', {
    params,
  })
}

export function banUser(id: number) {
  return request.put<null, null>(`/admin/user/ban/${id}`)
}

export function unbanUser(id: number) {
  return request.put<null, null>(`/admin/user/unban/${id}`)
}

// ---------- 图书审核 ----------

export function getAdminBooks(params: {
  keyword?: string
  status?: number | ''
  category?: string
  pageNum?: number
  pageSize?: number
}) {
  return request.get<PageResult<AdminBook>, PageResult<AdminBook>>('/admin/book/list', {
    params,
  })
}

export function adminOfflineBook(id: number) {
  return request.put<null, null>(`/admin/book/offline/${id}`)
}

export function adminOnlineBook(id: number) {
  return request.put<null, null>(`/admin/book/online/${id}`)
}

export function adminDeleteBook(id: number) {
  return request.delete<null, null>(`/admin/book/${id}`)
}

// ---------- 订单干预 ----------

export function getAdminOrders(params: {
  status?: number | ''
  orderNo?: string
  pageNum?: number
  pageSize?: number
}) {
  return request.get<PageResult<AdminOrder>, PageResult<AdminOrder>>('/admin/order/list', {
    params,
  })
}

export function adminCancelOrder(id: number) {
  return request.put<null, null>(`/admin/order/cancel/${id}`)
}

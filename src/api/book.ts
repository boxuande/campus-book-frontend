import request from '@/utils/request'

/** 图书列表项（后端 BookVO） */
export interface BookVO {
  id: number
  title: string
  price: string
  coverImg: string
  category: string
  viewCount: number
  createTime: string
  sellerId: number
  sellerNickname: string | null
  sellerAvatar: string | null
}

/** 分页返回体（后端 PageResult<T>） */
export interface PageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

/** 列表查询参数（后端 BookQueryDTO），sortBy 白名单：newest/price_asc/price_desc */
export interface BookQuery {
  pageNum?: number
  pageSize?: number
  keyword?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  sortBy?: 'newest' | 'price_asc' | 'price_desc'
}

export function getBookList(params: BookQuery) {
  return request.get<PageResult<BookVO>, PageResult<BookVO>>('/book/list', { params })
}

/** 图书详情（后端 BookDetailVO，卖家电话仅登录可见） */
export interface BookDetailVO extends BookVO {
  description: string | null
  originalPrice: string | null
  /** 0下架 1在售 2已售出 */
  status: number
  sellerPhone: string | null
}

export function getBookDetail(id: number | string) {
  return request.get<BookDetailVO, BookDetailVO>(`/book/detail/${id}`)
}

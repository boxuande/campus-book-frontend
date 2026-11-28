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

/** 分类固定选项（发布/列表共用，后端校验这四个值） */
export const BOOK_CATEGORIES = ['教材', '考研', '小说', '其他'] as const

/** 发布/编辑请求体（后端 BookPublishDTO / BookUpdateDTO） */
export interface BookPublishPayload {
  title: string
  category: string
  price: number
  originalPrice?: number
  coverImg: string
  description?: string
}

export function publishBook(data: BookPublishPayload) {
  return request.post<number, number>('/book/publish', data)
}

/** 编辑为部分更新，后端 PUT /api/book/update/:id */
export function updateBook(id: number | string, data: BookPublishPayload) {
  return request.put<null, null>(`/book/update/${id}`, data)
}

/** 图片上传：后端限 jpg/jpeg/png ≤5MB，返回 /uploads/... 相对路径 */
export function uploadFile(file: File) {
  const form = new FormData()
  form.append('file', file)
  return request.post<string, string>('/file/upload', form)
}

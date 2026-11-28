import request from '@/utils/request'

/** 下单返回体（后端 Map：orderId + orderNo） */
export interface OrderCreateResult {
  orderId: number
  orderNo: string
}

export function createOrder(data: { bookId: number; remark?: string }) {
  return request.post<OrderCreateResult, OrderCreateResult>('/order/create', data)
}

/** 订单状态码：0待付款 1待自提 2已完成 3已取消 */
export type OrderStatus = 0 | 1 | 2 | 3

/** 我的订单列表项（后端 OrderVO） */
export interface OrderVO {
  id: number
  orderNo: string
  bookId: number
  bookTitle: string
  bookCoverImg: string
  amount: string
  status: OrderStatus
  statusText: string
  /** 卖家在列表页展示取货码用，其余状态可能为 null */
  pickupCode: string | null
  createTime: string
  counterpartyNickname: string | null
}

/** 订单详情（后端 OrderDetailVO） */
export interface OrderDetail {
  orderNo: string
  amount: string
  status: OrderStatus
  statusText: string
  pickupCode: string | null
  remark: string | null
  createTime: string
  finishTime: string | null
  bookId: number
  bookTitle: string
  bookCoverImg: string
  buyerId: number
  buyerNickname: string | null
  buyerPhone: string | null
  sellerId: number
  sellerNickname: string | null
  sellerPhone: string | null
}

export interface OrderListResult {
  list: OrderVO[]
  total: number
  pageNum: number
  pageSize: number
}

function pageParams(pageNum: number, pageSize: number, status?: OrderStatus) {
  return {
    pageNum,
    pageSize,
    status,
  }
}

export function getMyBuyOrders(pageNum: number, pageSize: number, status?: OrderStatus) {
  return request.get<OrderListResult, OrderListResult>('/order/my-buy', {
    params: pageParams(pageNum, pageSize, status),
  })
}

export function getMySellOrders(pageNum: number, pageSize: number, status?: OrderStatus) {
  return request.get<OrderListResult, OrderListResult>('/order/my-sell', {
    params: pageParams(pageNum, pageSize, status),
  })
}

export function getOrderDetail(id: number | string) {
  return request.get<OrderDetail, OrderDetail>(`/order/detail/${id}`)
}

export function payOrder(id: number | string) {
  return request.put<null, null>(`/order/pay/${id}`)
}

export function finishOrder(id: number | string) {
  return request.put<null, null>(`/order/finish/${id}`)
}

export function cancelOrder(id: number | string) {
  return request.put<null, null>(`/order/cancel/${id}`)
}

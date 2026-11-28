import request from '@/utils/request'

/** 下单返回体（后端 Map：orderId + orderNo） */
export interface OrderCreateResult {
  orderId: number
  orderNo: string
}

export function createOrder(data: { bookId: number; remark?: string }) {
  return request.post<OrderCreateResult, OrderCreateResult>('/order/create', data)
}

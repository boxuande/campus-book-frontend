import type { OrderStatus } from '@/api/order'

/** 状态筛选下拉项 */
export const STATUS_FILTERS: { label: string; value: OrderStatus | '' }[] = [
  { label: '全部', value: '' },
  { label: '待付款', value: 0 },
  { label: '待自提', value: 1 },
  { label: '已完成', value: 2 },
  { label: '已取消', value: 3 },
]

/** 状态 → el-tag 颜色 */
export const STATUS_TAG_TYPE: Record<OrderStatus, 'warning' | 'primary' | 'success' | 'info'> = {
  0: 'warning',
  1: 'primary',
  2: 'success',
  3: 'info',
}

/** 状态文字（后端 statusText 缺失时的兜底） */
export const STATUS_TEXT: Record<OrderStatus, string> = {
  0: '待付款',
  1: '待自提',
  2: '已完成',
  3: '已取消',
}

/** "2026-11-28T12:00:00" → "2026-11-28 12:00" */
export function fmtTime(v: string | null | undefined): string {
  return v ? v.replace('T', ' ').slice(0, 16) : '—'
}

/** 金额统一两位小数（后端 BigDecimal 序列化为字符串） */
export function fmtAmount(v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === '') return ''
  return Number(v).toFixed(2)
}

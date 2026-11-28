import request from '@/utils/request'

/** 会话列表项（后端 ConversationVO） */
export interface ConversationVO {
  peerId: number
  peerNickname: string | null
  peerAvatar: string | null
  lastContent: string
  lastCreateTime: string
  lastMsgId: number
  unreadCount: number
}

/** 私信（后端 MessageVO），isMine 为后端计算的"是否我发出" */
export interface MessageVO {
  id: number
  content: string
  bookId: number | null
  bookTitle: string | null
  bookCoverImg: string | null
  isRead: number
  createTime: string
  fromUserId: number
  toUserId: number
  isMine: boolean
}

export interface MessagePageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

export function getConversations(pageNum = 1, pageSize = 50) {
  return request.get<MessagePageResult<ConversationVO>, MessagePageResult<ConversationVO>>(
    '/message/conversations',
    { params: { pageNum, pageSize } },
  )
}

/** 聊天记录：第 1 页为最新一页（页内正序）；后端返回前自动标记已读，无需单独 mark-read 接口 */
export function getChatMessages(otherUserId: number | string, pageNum = 1, pageSize = 20) {
  return request.get<MessagePageResult<MessageVO>, MessagePageResult<MessageVO>>(
    `/message/chat/${otherUserId}`,
    { params: { pageNum, pageSize } },
  )
}

export function sendMessage(data: { toUserId: number; bookId?: number; content: string }) {
  return request.post<number, number>('/message/send', data)
}

export function getUnreadCount() {
  return request.get<number, number>('/message/unread-count')
}

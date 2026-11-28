import axios from 'axios'
import { ElMessage } from 'element-plus'
import { getToken, removeToken } from './auth'

/** 后端统一返回体 Result<T>：{ code, msg, data } */
interface Result<T = unknown> {
  code: number
  msg: string
  data: T
}

/** 清除登录态并跳转登录页（已在 /login 时不重复跳） */
function redirectToLogin() {
  removeToken()
  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 10000,
})

// 请求拦截器：自动携带 token
request.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器：解包 Result，不做无感刷新
request.interceptors.response.use(
  (response) => {
    const res = response.data as Result
    if (res.code === 200) {
      return res.data as never
    }
    // 后端 HTTP 恒为 200，未登录/token 过期也以 code=401 返回业务体
    if (res.code === 401) {
      redirectToLogin()
      return Promise.reject(new Error(res.msg || '未登录'))
    }
    ElMessage.error(res.msg || '操作失败')
    // 业务码挂在 error 上，调用方可按 code 分支处理（如 403 无权限页）
    const err = new Error(res.msg || '操作失败') as Error & { code?: number }
    err.code = res.code
    return Promise.reject(err)
  },
  (error) => {
    if (error.response?.status === 401) {
      redirectToLogin()
      return Promise.reject(error)
    }
    ElMessage.error('网络异常')
    return Promise.reject(error)
  },
)

export default request

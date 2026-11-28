# CampusBook 校园二手书系统（前端）

前后端分离的校园二手书交易平台（前端）。后端见 [campus-_book](../campus-_book)（含接口清单与数据库设计）。

## 技术栈

- Vue 3.5（Composition API + `<script setup>`）+ TypeScript
- Vite 8（dev 端口 5173）
- vue-router 5（history 模式 + 全局守卫）
- Pinia 4（user / unread 两个 store）
- Element Plus 2.14（全量注册）+ @element-plus/icons-vue
- axios 1.x（统一封装见 `src/utils/request.ts`）

## 快速开始

1. Node 版本要求 `^22.18.0 || >=24.12.0`
2. 后端先起：`campus-_book` 执行 `mvn spring-boot:run`（8080，MySQL 库 `campus_book`）
3. `npm install`
4. `npm run dev` → [http://localhost:5173](http://localhost:5173)
5. 构建与检查：`npm run build`（含 vue-tsc 类型检查）/ `npm run lint`

### 环境变量

`.env` 可选，不配置走默认值：

| 变量 | 默认 | 说明 |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | 后端 API 地址（直连，CORS 已在后端放行 localhost） |

注意：后端返回的图片是相对路径 `/uploads/<日期>/<uuid>.<ext>`，dev 下由 vite 代理 `/uploads` → 8080；**生产建议前后端同源部署**（前端产物交由 Spring Boot 静态映射），相对路径即天然可用。

## 项目结构

```
src
├── api              接口层，唯一允许发请求的地方（双泛型解包 Result.data）
│   ├── book.ts      列表/详情/发布/编辑/上传 + BOOK_CATEGORIES 共享分类常量
│   ├── order.ts     下单/付款/完成/取消/订单列表/详情
│   ├── message.ts   会话/聊天/发送/未读数
│   └── user.ts      登录/注册/me + UserInfo 类型
├── utils
│   ├── request.ts   axios 实例 + 拦截器（见下方约定）
│   └── auth.ts      token 存取（localStorage key: campus_trade_token）
├── stores
│   ├── user.ts      userInfo / isLoggedIn / fetchUserInfo / logout
│   └── unread.ts    全局未读数（App 每 30s 轮询刷新）
├── router           路由表 + 登录守卫（requiresAuth）
├── components       AuthCard(登录注册居中卡片) / CoverUpload(封面上传) / EmptyState
└── views
    ├── user         Login / Register
    ├── book         List(搜索筛选排序分页) / Detail(下单入口) / Publish(发布+?id 编辑)
    ├── order        MyOrders(买卖双 Tab) / OrderDetail(时间线/取货码/403 空状态)
    └── message      Conversations / Chat(气泡/上拉分页/商品卡片)
```

## 关键约定

1. **返回体解包**：后端 `Result<T>` 恒 HTTP 200，拦截器按 `code===200` 解包 `data` 返回；业务错误 toast `msg` 并 reject（`error.code` 可分支，订单详情 403 用到）
2. **登录态**：token 存 `localStorage['campus_trade_token']`，请求头 `Authorization: Bearer <token>`；**不做无感刷新**，401（HTTP 或业务 code 双形态）直接清 token 跳 `/login`
3. **路由守卫**：`meta.requiresAuth` 未登录 → `/login?redirect=原路径`；已登录访问 /login、/register → `/book/list`；未匹配路径兜底 → `/book/list`
4. **状态颜色**：待付款-warning / 待自提-primary / 已完成-success / 已取消-info（`views/order/status.ts` 共享）
5. **金额展示**：统一 `fmtAmount` 两位小数（Jackson 3 会去掉 BigDecimal 尾零）
6. **未读轮询**：App.vue 每 30s 调 `unread-count`（仅登录态）；进入聊天页后端自动标记已读并刷新 store

## 测试账号

联调数据（真实库）：`e2e_seller` / `e2e_buyer`，密码均 `123456`；另有种子用户 `tom` / `jerry`（密码自行查看数据库）。

## 已知事项

- `/book/my`、`/user/profile` 为占位页
- 编辑模式提交同样要求必填（防止部分更新把字段清空）
- 上传仅 jpg/jpeg/png ≤5MB，前后端双重校验
- 私信为 30s 轮询 + 上拉分页（offset 分页竞态由前端按消息 id 去重兜底）

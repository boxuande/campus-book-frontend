<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getStats, type AdminStats } from '@/api/admin'
import { fmtAmount } from '@/views/order/status'

const loading = ref(false)
const stats = ref<AdminStats | null>(null)

/** 趋势柱高：按两组数据的全局最大值归一，纯 CSS 渲染不引图表库 */
const trendBars = computed(() => {
  if (!stats.value) return []
  const max = Math.max(
    1,
    ...stats.value.trend.map((t) => Math.max(t.newUsers, t.newOrders)),
  )
  return stats.value.trend.map((t) => ({
    date: t.date,
    newUsers: t.newUsers,
    newOrders: t.newOrders,
    userHeight: Math.round((t.newUsers / max) * 100),
    orderHeight: Math.round((t.newOrders / max) * 100),
  }))
})

onMounted(load)

async function load() {
  loading.value = true
  try {
    stats.value = await getStats()
  } catch {
    // 失败提示由拦截器统一处理
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-loading="loading">
    <h2 class="page-title">数据概览</h2>

    <template v-if="stats">
      <!-- 核心指标卡片 -->
      <div class="stat-grid">
        <div class="paper-card stat-card">
          <div class="stat-label">用户总数</div>
          <div class="stat-value">{{ stats.userTotal }}</div>
          <div class="stat-sub">封禁中 {{ stats.userBanned }}</div>
        </div>
        <div class="paper-card stat-card">
          <div class="stat-label">图书（在售 / 下架 / 已售出）</div>
          <div class="stat-value">{{ stats.bookOnSale }} / {{ stats.bookOffline }} / {{ stats.bookSold }}</div>
          <div class="stat-sub">在售 {{ stats.bookOnSale }} 本</div>
        </div>
        <div class="paper-card stat-card">
          <div class="stat-label">订单总数</div>
          <div class="stat-value">
            {{ stats.orderUnpaid + stats.orderToPickup + stats.orderFinished + stats.orderCancelled }}
          </div>
          <div class="stat-sub">
            待付款 {{ stats.orderUnpaid }} · 待自提 {{ stats.orderToPickup }} · 已完成 {{ stats.orderFinished }}
          </div>
        </div>
        <div class="paper-card stat-card">
          <div class="stat-label">成交总额</div>
          <div class="stat-value price">¥ {{ fmtAmount(stats.turnover) }}</div>
          <div class="stat-sub">已完成订单金额合计</div>
        </div>
        <div class="paper-card stat-card">
          <div class="stat-label">今日新增</div>
          <div class="stat-value">{{ stats.todayNewUsers }} / {{ stats.todayNewOrders }}</div>
          <div class="stat-sub">新增用户 / 新增订单</div>
        </div>
      </div>

      <!-- 近 7 天趋势（纯 CSS 柱状图） -->
      <div class="paper-card trend-card">
        <div class="block-label">近 7 天新增趋势</div>
        <div class="trend-chart">
          <div v-for="bar in trendBars" :key="bar.date" class="trend-col">
            <div class="trend-bars">
              <div class="bar user" :style="{ height: bar.userHeight + '%' }" :title="`用户 ${bar.newUsers}`"></div>
              <div class="bar order" :style="{ height: bar.orderHeight + '%' }" :title="`订单 ${bar.newOrders}`"></div>
            </div>
            <div class="trend-date">{{ bar.date }}</div>
          </div>
        </div>
        <div class="trend-legend">
          <span class="legend-item"><i class="dot user"></i>新增用户</span>
          <span class="legend-item"><i class="dot order"></i>新增订单</span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.stat-card {
  padding: 16px 18px;
}

.stat-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.stat-value {
  margin-top: 8px;
  font-size: 22px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.stat-value.price {
  color: var(--price-color);
}

.stat-sub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.trend-card {
  padding: 16px 18px;
}

.block-label {
  font-weight: 700;
  padding-left: 8px;
  margin-bottom: 14px;
  border-left: 3px solid var(--el-color-primary);
}

.trend-chart {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  height: 160px;
  padding: 0 8px;
}

.trend-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.trend-bars {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
  flex: 1;
}

.bar {
  width: 14px;
  border-radius: 3px 3px 0 0;
  min-height: 2px;
}

.bar.user {
  background: var(--el-color-primary);
}

.bar.order {
  background: var(--price-color);
}

.trend-date {
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 6px;
}

.trend-legend {
  display: flex;
  gap: 18px;
  margin-top: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.dot.user {
  background: var(--el-color-primary);
}

.dot.order {
  background: var(--price-color);
}
</style>

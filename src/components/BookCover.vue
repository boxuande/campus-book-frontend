<script setup lang="ts">
import { computed, ref, watch } from 'vue'

/**
 * 封面组件：有图显示图片；无图或图片 404 时渲染「书名首字 + 按书名生成的暖色渐变」占位，
 * 替代裸 img 破图时的 alt 文本。宽随父容器，比例固定 3:4。
 */
const props = withDefaults(
  defineProps<{
    src?: string | null
    title: string
    /** 占位首字大小档：sm=列表卡片，lg=详情页 */
    size?: 'sm' | 'lg'
  }>(),
  { src: '', size: 'sm' },
)

/** 图片加载失败（如历史数据的文件已丢失）也回退到占位块 */
const errored = ref(false)
watch(
  () => props.src,
  () => {
    errored.value = false
  },
)
const showImage = computed(() => !!props.src && !errored.value)

/** 6 组纸感配色 [浅底, 深底, 文字]，按书名哈希取一组，同一本书颜色稳定 */
const PALETTES: Array<[string, string, string]> = [
  ['#eef3f6', '#d8e5ed', '#2f5d7c'],
  ['#f6f1e7', '#eadfc6', '#8a6d3b'],
  ['#eef4ee', '#d9e7da', '#3e6b4f'],
  ['#f7efe9', '#eddacd', '#a05a3c'],
  ['#f1eff7', '#dedbee', '#5b5490'],
  ['#f5f0f3', '#e6d8e3', '#7d4f6d'],
]

const scheme = computed<[string, string, string]>(() => {
  let hash = 0
  for (const ch of props.title) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0
  return PALETTES[hash % PALETTES.length] ?? PALETTES[0]!
})

const firstChar = computed(() => (props.title || '').trim().charAt(0) || '书')
</script>

<template>
  <img v-if="showImage" class="cover" :src="src ?? undefined" :alt="title" loading="lazy" @error="errored = true" />
  <div
    v-else
    class="cover placeholder"
    :style="{ background: `linear-gradient(155deg, ${scheme[0]} 0%, ${scheme[1]} 100%)` }"
  >
    <span class="char" :class="size" :style="{ color: scheme[2] }">{{ firstChar }}</span>
    <span class="caption" :style="{ color: scheme[2] }">{{ title }}</span>
  </div>
</template>

<style scoped>
.cover {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.placeholder {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.char {
  font-family: var(--font-serif);
  font-weight: 600;
  line-height: 1;
  opacity: 0.9;
}

.char.sm {
  font-size: 56px;
}

.char.lg {
  font-size: 96px;
}

.caption {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 8px;
  font-size: 12px;
  opacity: 0.75;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>

<template>
  <div class="summary-card-wrapper" v-if="list.length">
    <div v-for="(item, index) in list" :key="item.subId ?? item.id ?? index" class="summary-card-item"
      :class="getThemeClass(index)" @click="emit('cardClick', item, index)">
      <!-- 内容 -->
      <div class="item-content">
        <div class="item-header">
          <div class="item-title">
            <el-icon class="item-icon">
              <component :is="getIcon(index)" />
            </el-icon>
            <span class="item-label" :title="item.displayName">{{ item.displayName }}</span>
          </div>
          <span v-if="showSubCode && item.subCode" class="item-code">{{ item.subCode }}</span>
        </div>

        <!-- 含税 / 不含税目标、已发生与进度条 -->
        <div class="progress-wrapper">
          <div v-for="p in getProgressList(item)" :key="p.label" class="progress-row">
            <div class="progress-line">
              <span class="progress-label">{{ p.label }}目标：</span>
              <span class="progress-value">{{ formatThousandWithPlaces(p.target, deci) }}</span>
              <span class="progress-label">{{ p.label }}已发生：</span>
              <span class="progress-value">{{ formatThousandWithPlaces(p.actual, deci) }}</span>
            </div>
            <div class="progress-bar-line">
              <el-progress :percentage="p.progress.percent" :show-text="false" :stroke-width="6"
                :color="p.progress.over ? '#e08a4a' : p.color" />
              <span class="progress-percent" :class="{ 'is-over': p.progress.over }">
                {{ p.progress.text }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BigNumber, formatPercent, formatThousandWithPlaces } from '@/utils/big-number'
import {
  Money,
  Location,
  OfficeBuilding,
  Document,
  Coin,
  Wallet,
  Tickets,
  DataLine,
} from '@element-plus/icons-vue'
import { computed } from 'vue'

// ---------- 类型定义 ----------
interface CostItem {
  subCode?: string
  subName: string
  subId?: number | string
  subLevel?: number
  costAmt?: number | string | null
  costExclAmt?: number | string | null
  children?: any[]
  id?: string
  [key: string]: any
}

interface Props {
  /** 顶级科目数据（已汇总），直接传接口返回的数组 */
  data?: CostItem[]
  /** 金额单位后缀，不想显示可传 '' */
  unit?: string
  /** 是否显示科目编码 */
  showSubCode?: boolean
}

// ---------- Props ----------
const props = withDefaults(defineProps<Props>(), {
  data: () => [],
  unit: '万元',
  showSubCode: false,
})

// ---------- Emits ----------
const emit = defineEmits<{
  (e: 'cardClick', item: CostItem, index: number): void
}>()

const deci = computed(() => (props.unit === '万元' ? 4 : 2))

// ---------- 进度计算：已发生 ÷ 目标 ----------
const calcProgress = (target: any, actual: any) => {
  const targetNum = new BigNumber(target || 0)
  const actualNum = new BigNumber(actual || 0)
  const rawPercent = targetNum.isGreaterThan(0)
    ? actualNum.dividedBy(targetNum).times(100).toNumber()
    : 0
  return {
    // 进度条封顶 100%，超过部分只体现在文字上
    percent: Math.min(Math.max(rawPercent, 0), 100),
    text: rawPercent === 0 ? '0%' : formatPercent(rawPercent, false),
    over: rawPercent > 100,
  }
}

// ---------- 列表过滤（只展示顶级科目，过滤空项）----------
const list = computed<CostItem[]>(() => {
  const items = (props.data || []).filter((item) => item && item.subName)
  if (!items.length) return []

  const total = items.reduce(
    (acc, cur) => {
      acc.costAmt = new BigNumber(acc.costAmt).plus(cur.costAmt || 0).toNumber()
      acc.costExclAmt = new BigNumber(acc.costExclAmt).plus(cur.costExclAmt || 0).toNumber()
      acc.dynAmt = new BigNumber(acc.dynAmt).plus(cur.dynAmt || 0).toNumber()
      acc.dynExclAmt = new BigNumber(acc.dynExclAmt).plus(cur.dynExclAmt || 0).toNumber()
      return acc
    },
    { subName: '合计', costAmt: 0, costExclAmt: 0, dynAmt: 0, dynExclAmt: 0, subId: '__total__' } as CostItem
  )
  // 每张卡片都挂上进度数据（含税 / 不含税口径一致），仅展示名称加"合计"后缀
  const withProgress = (item: CostItem, displayName: string): CostItem => ({
    ...item,
    displayName,
    taxProgress: calcProgress(item.costAmt, item.dynAmt),
    exclProgress: calcProgress(item.costExclAmt, item.dynExclAmt),
  })

  return [
    withProgress(total, '目标合计'),
    ...items.map((item) => withProgress(item, `${item.subName}合计`)),
  ]
})

// ---------- 卡片内两组进度配置 ----------
const getProgressList = (item: CostItem) => [
  {
    label: '含税',
    target: item.costAmt,
    actual: item.dynAmt,
    progress: item.taxProgress,
    color: '#14a098',
  },
  {
    label: '不含税',
    target: item.costExclAmt,
    actual: item.dynExclAmt,
    progress: item.exclProgress,
    color: '#6c8cf5',
  },
]

// ---------- 主题 / 图标循环 ----------
const THEME_CLASSES = [
  'theme-total',
  'theme-blue',
  'theme-green',
  'theme-orange',
  'theme-purple',
]
const ICONS = [Money, Location, OfficeBuilding, Document, Coin, Wallet, Tickets, DataLine]

const getThemeClass = (index: number) => THEME_CLASSES[index % THEME_CLASSES.length]
const getIcon = (index: number) => ICONS[index % ICONS.length]
</script>

<style lang="scss" scoped>
// ========================================
// 统计卡片容器
// ========================================
.summary-card-wrapper {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); // 宽屏四张一行，窄屏自动换行
  align-items: stretch;
  gap: 12px;
  margin-bottom: 10px;
}

// ========================================
// 卡片基础样式
// ========================================
.summary-card-item {
  position: relative;
  min-width: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #e9eef5;
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.03);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;

  // 左侧主题色装饰条
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: var(--card-accent, #14a098);
    border-radius: 10px 0 0 10px;
  }

  &:hover {
    box-shadow: 0 6px 16px rgba(16, 24, 40, 0.06);
    transform: translateY(-1px);
    border-color: #dbe4f2;
  }

  .item-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;

    .item-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      .item-title {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;

        .item-icon {
          flex: none;
          font-size: 16px;
        }
      }

      .item-label {
        min-width: 0;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0.2px;
        color: #334155;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item-code {
        flex: none;
        padding: 1px 6px;
        font-size: 11px;
        color: #64748b;
        background: #f1f5f9;
        border-radius: 4px;
      }
    }

    // 四张卡片统一：目标金额 + 已发生金额 + 进度条
    .progress-wrapper {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 4px;
      min-width: 0;

      .progress-row {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;

        .progress-line {
          display: flex;
          align-items: center;
          gap: 4px;
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
          font-size: 12px;
          font-variant-numeric: tabular-nums;

          .progress-label {
            flex: none;
            color: #7c8a9e;
          }

          .progress-value {
            flex: 1 1 0;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            font-weight: 600;
            color: #1f2d3d;
          }
        }

        .progress-bar-line {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          padding-right: 2px;

          :deep(.el-progress) {
            flex: 1;
            min-width: 0;

            .el-progress-bar__outer {
              background-color: #eef2f7;
              border-radius: 999px;
            }

            .el-progress-bar__inner {
              border-radius: 999px;
            }
          }

          .progress-percent {
            flex: none;
            width: 42px;
            text-align: right;
            font-size: 12px;
            font-weight: 600;
            color: #64748b;
            font-variant-numeric: tabular-nums;

            &.is-over {
              color: #e08a4a;
              font-weight: 600;
            }
          }
        }
      }
    }
  }
}

// ========================================
// 主题配色（按索引循环）
// ========================================
// 0. 主色（青绿）
.theme-total {
  --card-accent: #14a098;

  .item-icon {
    color: #14a098;
  }
}

// 1. 浅蓝
.theme-blue {
  --card-accent: #6c8cf5;

  .item-icon {
    color: #6c8cf5;
  }
}

// 2. 浅绿
.theme-green {
  --card-accent: #35b58a;

  .item-icon {
    color: #35b58a;
  }
}

// 3. 浅橙
.theme-orange {
  --card-accent: #e0a267;

  .item-icon {
    color: #e0a267;
  }
}

// 4. 浅紫
.theme-purple {
  --card-accent: #9b8cea;

  .item-icon {
    color: #9b8cea;
  }
}

// ========================================
// 响应式：缩小图标与字号
// ========================================
@media (max-width: 1440px) {
  .summary-card-wrapper {
    gap: 10px;
  }

  .summary-card-item {
    padding: 8px 10px;
    gap: 8px;

    .item-icon {
      font-size: 15px;
    }

    .item-content .progress-wrapper .progress-line {
      font-size: 11px;
    }
  }
}
</style>
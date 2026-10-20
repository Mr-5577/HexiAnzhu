<template>
    <div class="alloc-stats-card" v-loading="loading" :element-loading-text="'加载中...'">
        <!-- 应分摊 -->
        <div class="stat-item" style="--stat-color: var(--stat-color-should)">
            <div class="stat-label">应分摊笔数</div>
            <div class="stat-value">
                <span class="num">{{ formatCount(data.shouldAllocCount) }}</span>
                <span class="unit">笔</span>
            </div>
        </div>

        <div class="stat-divider" />

        <!-- 已分摊 -->
        <div class="stat-item" style="--stat-color: var(--stat-color-done)">
            <div class="stat-label">已分摊笔数</div>
            <div class="stat-value">
                <span class="num">{{ formatCount(data.allocatedCount) }}</span>
                <span class="unit">笔</span>
            </div>
        </div>

        <div class="stat-divider" />

        <!-- 待分摊（含细分） -->
        <div class="stat-item stat-item--wait" style="--stat-color: var(--stat-color-wait)">
            <div class="stat-label">待分摊笔数</div>
            <div class="stat-value">
                <span class="num">{{ formatCount(data.waitAllocCount) }}</span>
                <span class="unit">笔</span>
            </div>
            <div class="stat-desc" v-if="hasWaitDetail">
                其中
                <span class="desc-item">土建 <b>{{ formatCount(detail.civil) }}</b></span>
                <span class="desc-dot">·</span>
                <span class="desc-item">安装 <b>{{ formatCount(detail.install) }}</b></span>
                <span class="desc-dot">·</span>
                <span class="desc-item">装修 <b>{{ formatCount(detail.decoration) }}</b></span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

defineOptions({ name: "AllocStatsCard" });

/** 待分摊细分 */
export interface AllocWaitDetail {
    civil?: number;      // 土建
    install?: number;    // 安装
    decoration?: number; // 装修
}

/** 统计卡片数据 */
export interface AllocStatsData {
    shouldAllocCount?: number;      // 应分摊笔数
    allocatedCount?: number;        // 已分摊笔数
    waitAllocCount?: number;        // 待分摊笔数
    waitAllocDetail?: AllocWaitDetail;
}

interface Props {
    /** 统计数据 */
    data?: AllocStatsData;
    /** 加载态 */
    loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    data: () => ({}),
    loading: false,
});

const detail = computed<AllocWaitDetail>(() => props.data.waitAllocDetail ?? {});

const hasWaitDetail = computed(() => {
    const d = detail.value;
    return (d.civil ?? 0) > 0 || (d.install ?? 0) > 0 || (d.decoration ?? 0) > 0;
});

const formatCount = (v?: number) => {
    if (v == null || Number.isNaN(Number(v))) return "0";
    return Number(v).toLocaleString("zh-CN");
};
</script>

<style scoped lang="scss">
.alloc-stats-card {
    /* ===== 可主题化变量（外部可覆盖） ===== */
    --stat-color-should: #0a649c;
    /* 应分摊：主色 */
    --stat-color-done: #16a34a;
    /* 已分摊：完成绿 */
    --stat-color-wait: #ea580c;
    /* 待分摊：待办橙 */

    display: flex;
    align-items: stretch;
    width: 100%;
    box-sizing: border-box;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    overflow: hidden;
    margin-bottom: 10px;
}

.stat-item {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 10px 20px;
}

.stat-divider {
    width: 1px;
    margin: 14px 0;
    background: #eef2f6;
    flex-shrink: 0;
}

.stat-label {
    display: flex;
    align-items: center;
    font-size: 13px;
    color: #64748b;
    margin-bottom: 6px;

    &::before {
        content: "";
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--stat-color);
        margin-right: 6px;
    }
}

.stat-value {
    display: flex;
    align-items: baseline;
    gap: 4px;
    color: var(--stat-color);

    .num {
        font-size: 26px;
        font-weight: 600;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
    }

    .unit {
        font-size: 12px;
        font-weight: 500;
        color: #94a3b8;
    }
}

.stat-desc {
    margin-top: 6px;
    font-size: 12px;
    color: #94a3b8;
    line-height: 1.5;

    b {
        color: #475569;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
    }

    .desc-dot {
        margin: 0 4px;
        color: #cbd5e1;
    }
}
</style>
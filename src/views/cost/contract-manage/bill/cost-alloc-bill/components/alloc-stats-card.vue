<template>
    <div class="alloc-stats-card" v-loading="loading" element-loading-text="加载中...">

        <!-- 应分摊 -->
        <div class="stat-item stat-item--should">
            <div class="stat-icon">
                <el-icon>
                    <Document />
                </el-icon>
            </div>
            <div class="stat-content">
                <span class="stat-label">应分摊笔数</span>
                <span class="stat-value">
                    {{ formatCount(data.shouldAllocCount) }}
                    <span class="stat-unit">笔</span>
                </span>
            </div>
        </div>

        <!-- 已分摊 -->
        <div class="stat-item stat-item--done">
            <div class="stat-icon">
                <el-icon>
                    <CircleCheck />
                </el-icon>
            </div>
            <div class="stat-content">
                <span class="stat-label">已分摊笔数</span>
                <span class="stat-value">
                    {{ formatCount(data.allocatedCount) }}
                    <span class="stat-unit">笔</span>
                </span>
            </div>
        </div>

        <!-- 待分摊（细分并入数字行） -->
        <div class="stat-item stat-item--wait">
            <div class="stat-icon">
                <el-icon>
                    <Clock />
                </el-icon>
            </div>
            <div class="stat-content">
                <span class="stat-label">待分摊笔数</span>
                <span class="stat-value">
                    {{ formatCount(data.waitAllocCount) }}
                    <span class="stat-unit">笔</span>
                    <span v-if="hasWaitDetail" class="stat-detail">
                        <span v-if="detail.civil">土建 <b>{{ formatCount(detail.civil) }}</b></span>
                        <span v-if="detail.install">安装 <b>{{ formatCount(detail.install) }}</b></span>
                        <span v-if="detail.decoration">装修 <b>{{ formatCount(detail.decoration) }}</b></span>
                    </span>
                </span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Document, CircleCheck, Clock } from "@element-plus/icons-vue";

defineOptions({ name: "AllocStatsCard" });

export interface AllocWaitDetail {
    civil?: number;
    install?: number;
    decoration?: number;
}

export interface AllocStatsData {
    shouldAllocCount?: number;
    allocatedCount?: number;
    waitAllocCount?: number;
    waitAllocDetail?: AllocWaitDetail;
}

interface Props {
    data?: AllocStatsData;
    loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    data: () => ({}),
    loading: false,
});

const detail = computed(() => props.data.waitAllocDetail ?? {});
const hasWaitDetail = computed(() => {
    const d = detail.value;
    return !!(d.civil || d.install || d.decoration);
});

const formatCount = (v?: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? n.toLocaleString("zh-CN") : "0";
};
</script>

<style scoped lang="scss">
.alloc-stats-card {
    --c-should: #2563eb;
    --c-should-deep: #1d4ed8;
    --c-should-soft: #eef4ff;
    --c-done: #10b981;
    --c-done-deep: #047857;
    --c-done-soft: #e9fbf3;
    --c-wait: #f59e0b;
    --c-wait-deep: #b45309;
    --c-wait-soft: #fff6e5;

    /* 只做容器：横向排列 + 间距，不再承载卡片背景/圆角/阴影 */
    display: flex;
    align-items: stretch;
    gap: 12px;
    width: 100%;
    box-sizing: border-box;
    margin-bottom: 8px;
}

/* 每个统计项都是独立卡片 */
.stat-item {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    position: relative;

    /* ===== 独立卡片样式 ===== */
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 18px -12px rgba(15, 23, 42, 0.12);
    overflow: hidden;

    /* 左侧彩色竖条：区分三种类型，短条悬浮更精致 */
    &::before {
        content: "";
        position: absolute;
        left: 0;
        top: 10px;
        bottom: 10px;
        width: 3px;
        border-radius: 0 3px 3px 0;
        background: var(--c);
    }

    &--should {
        --c: var(--c-should);
        --c-deep: var(--c-should-deep);
        --c-soft: var(--c-should-soft);
    }

    &--done {
        --c: var(--c-done);
        --c-deep: var(--c-done-deep);
        --c-soft: var(--c-done-soft);
    }

    &--wait {
        --c: var(--c-wait);
        --c-deep: var(--c-wait-deep);
        --c-soft: var(--c-wait-soft);
    }
}

/* 左侧图标块 */
.stat-icon {
    flex: 0 0 auto;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: var(--c-soft);
    color: var(--c);
    font-size: 18px;

    /* 让内部 el-icon 跟随 */
    .el-icon {
        font-size: 18px;
    }
}

/* 右侧文字上下结构 */
.stat-content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    gap: 1px;
}

.stat-label {
    font-size: 12px;
    line-height: 1.4;
    color: #64748b;
}

.stat-value {
    font-size: 20px;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--c-deep);
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    column-gap: 4px;
    row-gap: 2px;
}

.stat-unit {
    font-size: 11px;
    font-weight: 500;
    color: #94a3b8;
}

/* 待分摊细分：并入 value 行 */
.stat-detail {
    display: inline-flex;
    align-items: baseline;
    flex-wrap: wrap;
    margin-left: 2px;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0;
    line-height: 1.4;
    color: #94a3b8;

    span {
        display: inline-flex;
        align-items: baseline;
        gap: 2px;
    }

    span+span::before {
        content: "·";
        margin: 0 5px;
        color: #cbd5e1;
    }

    b {
        font-weight: 600;
        color: var(--c-deep);
        font-variant-numeric: tabular-nums;
    }
}
</style>
<template>
    <div class="stats-card">
        <div class="stat-item stat-item-blue">
            <div class="stat-icon"><el-icon>
                    <Box />
                </el-icon></div>
            <div class="stat-content">
                <span class="stat-label">接收产值</span>
                <span class="stat-value">{{ fmt(recvProdVal) }}<span class="stat-unit">元</span></span>
            </div>
        </div>
        <div class="stat-item stat-item-green">
            <div class="stat-icon"><el-icon>
                    <Document />
                </el-icon></div>
            <div class="stat-content">
                <span class="stat-label">申报产值</span>
                <span class="stat-value">{{ fmt(applyProdVal) }}<span class="stat-unit">元</span></span>
            </div>
        </div>
        <div class="stat-item stat-item-orange">
            <div class="stat-icon"><el-icon>
                    <Money />
                </el-icon></div>
            <div class="stat-content">
                <span class="stat-label">申报应付</span>
                <span class="stat-value">{{ fmt(applyPayAmt) }}<span class="stat-unit">元</span></span>
            </div>
        </div>
        <div class="stat-item stat-item-cyan">
            <div class="stat-icon"><el-icon>
                    <CircleCheck />
                </el-icon></div>
            <div class="stat-content">
                <span class="stat-label">成本确认产值</span>
                <span class="stat-value">{{ fmt(costProdVal) }}<span class="stat-unit">元</span></span>
            </div>
        </div>
        <div class="stat-item stat-item-red">
            <div class="stat-icon"><el-icon>
                    <Wallet />
                </el-icon></div>
            <div class="stat-content">
                <span class="stat-label">成本确认应付</span>
                <span class="stat-value">{{ fmt(costPayAmt) }}<span class="stat-unit">元</span></span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Box, Document, Money, CircleCheck, Wallet } from "@element-plus/icons-vue";
import { formatThousandWithPlaces } from "@/utils/big-number";

defineOptions({ name: "material-report-stats-card" });

withDefaults(
    defineProps<{
        recvProdVal?: number;
        applyProdVal?: number;
        applyPayAmt?: number;
        costProdVal?: number;
        costPayAmt?: number;
    }>(),
    {
        recvProdVal: 0,
        applyProdVal: 0,
        applyPayAmt: 0,
        costProdVal: 0,
        costPayAmt: 0,
    },
);

const fmt = (val: number) => formatThousandWithPlaces(val ?? 0);
</script>

<style lang="scss" scoped>
.stats-card {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 0;
    background: #fff;
    border-radius: 12px;
    padding: 14px 24px;
    margin-bottom: 16px;
    border: 1px solid #edf2f7;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
    flex-shrink: 0;

    .stat-item {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 140px;
        padding: 4px 0;

        .stat-icon {
            width: 40px;
            height: 40px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            flex-shrink: 0;
        }

        .stat-content {
            display: flex;
            flex-direction: column;
            gap: 1px;
            min-width: 0;
        }

        .stat-label {
            font-size: 13px;
            color: #718096;
            font-weight: 400;
            white-space: nowrap;
        }

        .stat-value {
            font-size: 20px;
            font-weight: 700;
            color: #1a2332;
            font-variant-numeric: tabular-nums;
            letter-spacing: 0.3px;

            .stat-unit {
                font-size: 13px;
                font-weight: 600;
                color: #4a5568;
                opacity: 0.8;
            }
        }

        &.stat-item-blue {
            .stat-icon {
                background: #e8f0fe;
                color: #5b8dd9;
            }

            .stat-value {
                color: #5b8dd9;
            }
        }

        &.stat-item-green {
            .stat-icon {
                background: #e8f5e9;
                color: #66bb6a;
            }

            .stat-value {
                color: #66bb6a;
            }
        }

        &.stat-item-orange {
            .stat-icon {
                background: #fdf6ec;
                color: #d9a656;
            }

            .stat-value {
                color: #d9a656;
            }
        }

        &.stat-item-cyan {
            .stat-icon {
                background: #e3f0ff;
                color: #4a8fc1;
            }

            .stat-value {
                color: #4a8fc1;
            }
        }

        &.stat-item-red {
            .stat-icon {
                background: #fde8e8;
                color: #d96c6c;
            }

            .stat-value {
                color: #d96c6c;
            }
        }
    }

    @media screen and (max-width: 1200px) {
        .stat-item {
            min-width: 120px;
        }
    }
}
</style>
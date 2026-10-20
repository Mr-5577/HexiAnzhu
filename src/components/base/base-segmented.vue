<!-- 轻量级切换tab组件 -->
<template>
    <div class="base-segmented-wrapper">
        <el-segmented v-model="innerValue" :options="options" :size="size" v-bind="$attrs" />
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

defineOptions({ name: "BaseSegmented", inheritAttrs: false });

type OptionItem = string | number | Record<string, any>;

interface Props {
    /** 当前选中值 */
    modelValue?: string | number;
    /** 选项：支持 (string|number)[] 或 { label, value }[] */
    options: OptionItem[];
    /** 尺寸，与 el-segmented 保持一致 */
    size?: "small" | "default" | "large";
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: "",
    size: "default",
});

const emit = defineEmits<{
    (e: "update:modelValue", value: string | number): void;
}>();

const innerValue = computed({
    get: () => props.modelValue,
    set: (val) => emit("update:modelValue", val),
});
</script>

<style scoped lang="scss">
.base-segmented-wrapper {
    display: inline-block;

    /* ============ 主题变量（外部可覆盖） ============ */
    --bs-bg: #f4f7fb;
    /* 容器底：极浅蓝灰，明亮通透 */
    --bs-item-color: #64748b;
    /* 未选中：中性灰，不抢眼 */
    --bs-item-color-hover: #334155;
    /* hover：加深一档 */
    --bs-item-color-active: #0a649c;
    /* 选中文字：主色 */
    --bs-thumb-bg: linear-gradient(
            /* 选中滑块：主色淡彩微渐变 */
            180deg,
            rgba(10, 100, 156, 0.13) 0%,
            rgba(10, 100, 156, 0.07) 100%);
    --bs-thumb-ring: rgba(10, 100, 156, 0.18);
    /* 选中滑块内环，勾勒边界 */
    --bs-radius: 10px;
    /* 容器圆角 */
    --bs-padding: 3px;
    /* 容器内边距 */
    --bs-item-radius: calc(var(--bs-radius) - var(--bs-padding));
    /* 同心圆角 */

    :deep(.el-segmented) {
        /* 让 EP 原生选中背景透明，选中态由滑块自己呈现 */
        --el-segmented-item-selected-color: var(--bs-item-color-active);
        --el-segmented-item-selected-bg-color: transparent;
        --el-segmented-item-hover-bg-color: transparent;

        padding: var(--bs-padding);
        height: 36px;
        box-sizing: border-box;
        background: var(--bs-bg);
        border-radius: var(--bs-radius);
    }

    :deep(.el-segmented__group) {
        gap: 2px;
    }

    :deep(.el-segmented__item) {
        border-radius: var(--bs-item-radius);
        color: var(--bs-item-color);
        font-size: 14px;
        font-weight: 500;
        transition: color 0.2s ease;
    }

    :deep(.el-segmented__item:hover:not(.is-selected)) {
        color: var(--bs-item-color-hover);
    }

    :deep(.el-segmented__item.is-selected) {
        color: var(--bs-item-color-active);
        font-weight: 600;
        /* text-shadow 代替字重跳变，避免切换时文字宽度抖动 */
        text-shadow: 0 0 0.35px currentColor;
    }

    /* 选中滑块本体：淡彩 + 内环，明亮不压抑 */
    :deep(.el-segmented__item-selected) {
        border-radius: var(--bs-item-radius);
        background: var(--bs-thumb-bg);
        box-shadow: inset 0 0 0 1px var(--bs-thumb-ring);
        transition:
            left 0.28s cubic-bezier(0.4, 0, 0.2, 1),
            width 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    }

    :deep(.el-segmented__item-label) {
        padding: 0 6px;
        line-height: 30px;
        /* 36 - 3*2 = 30，垂直居中 */
    }

    /* 键盘可达性 */
    :deep(.el-segmented__item-input:focus-visible + .el-segmented__item-label) {
        border-radius: var(--bs-item-radius);
        outline: 2px solid var(--el-color-primary);
        outline-offset: -2px;
    }
}
</style>
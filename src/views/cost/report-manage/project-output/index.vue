<template>
    <div class="project-output-page">
        <!-- 顶部切换 -->
        <div class="tabs-header">
            <BaseSegmented v-model="activeTab" :options="filterOptions" />
        </div>
        <!-- 内容区 -->
        <div class="tab-body">
            <OutputOverview v-show="activeTab === 'output-overview'" />
            <BatchTabulation v-show="activeTab === 'batch-tabulation'" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useMenuStore } from "@/stores/menu-store";
import BaseSegmented from "@/components/base/base-segmented.vue";
import OutputOverview from "./output-overview.vue";
import BatchTabulation from "./batch-tabulation.vue";
import { PERMISSIONS } from "@/constants/permission.ts";

defineOptions({ name: "project-output" });

const menuStore = useMenuStore();

const activeTab = ref<"output-overview" | "batch-tabulation">("output-overview");
const tabOptions = [
    { label: "项目产值概览", value: "output-overview" },
    { label: "批量制表", value: "batch-tabulation" },
];
const filterOptions = computed(() => {
    // 有批量制表按钮权限，则显示批量制表选项
    if (menuStore.hasExactPermission(PERMISSIONS.BATCH_TABULATION_EXPORT)) {
        return tabOptions;
    } else {
        return tabOptions.filter(item => item.value !== "batch-tabulation");
    }
});

</script>

<style lang="scss" scoped>
.project-output-page {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
    min-height: 0;
}

.tabs-header {
    padding: 10px 15px;
    background: #fff;
    border-radius: 8px 8px 0 0;
}

.tab-body {
    flex: 1;
    overflow: hidden;
    min-height: 0;
}
</style>
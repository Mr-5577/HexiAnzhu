<template>
    <div class="cost-alloc-bill-page">
        <!-- 顶部切换 -->
        <div class="tabs-header">
            <BaseSegmented v-model="activeTab" :options="tabOptions" />
        </div>
        <!-- 内容区 -->
        <div class="tab-body">
            <AllocOverview v-show="activeTab === 'alloc-overview'" @view-Detail="viewBillDetail" />
            <BillDetail ref="billDetailRef" v-show="activeTab === 'bill-detail'" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from "vue";
import BaseSegmented from "@/components/base/base-segmented.vue";
import AllocOverview from "./alloc-overview.vue";
import BillDetail from "./bill-detail.vue";

defineOptions({ name: "cost-alloc-bill" });

const activeTab = ref<"alloc-overview" | "bill-detail">("alloc-overview");

const tabOptions = [
    { label: "合同/事项分摊概览", value: "alloc-overview" },
    { label: "单据明细", value: "bill-detail" },
];

const billDetailRef = ref<InstanceType<typeof BillDetail>>();

const viewBillDetail = (row: any) => {
    activeTab.value = "bill-detail";
    nextTick(() => {
        const params = {
            ownerId: row.ownerId,
            ownerType: row.ownerType,
            itemNo: row.itemNo,
            itemName: row.itemName,
        }
        billDetailRef.value?.searchDetailByLocate(params);
    });
};
</script>

<style lang="scss" scoped>
.cost-alloc-bill-page {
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
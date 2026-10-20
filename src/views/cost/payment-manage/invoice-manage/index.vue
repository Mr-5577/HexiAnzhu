<template>
  <div class="invoice-manage-page">
    <!-- 使用建设占位组件 -->
    <BuildingPlaceholder v-if="false" />
    <template v-else>
      <!-- 顶部切换 -->
      <div class="tabs-header">
        <el-segmented v-model="activeTab" :options="tabOptions" size="default" />
      </div>
      <!-- 内容区 -->
      <div class="tab-body">
        <InvoiceLedger v-show="activeTab === 'invoice-ledger'" @view-invoice="handleViewInvoice" />
        <InvoiceVerification ref="verificationRef" v-show="activeTab === 'invoice-verification'" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from "vue";
import InvoiceLedger from "./invoice-ledger/index.vue";
import InvoiceVerification from "./invoice-verification/index.vue";

defineOptions({ name: "invoice-manage" });

const activeTab = ref<"invoice-ledger" | "invoice-verification">("invoice-ledger");

// 支持字符串数组或对象数组
const tabOptions = [
  { label: "合同发票台账", value: "invoice-ledger" },
  { label: "发票总览列表", value: "invoice-verification" },
];

const verificationRef = ref<InstanceType<typeof InvoiceVerification>>();
/** 台账点击"查看发票"→ 切 tab + 带参查询 */
const handleViewInvoice = (row: any) => {
  activeTab.value = "invoice-verification";

  nextTick(() => {
    let params = {
      itemNo: row.itemNo,
      itemName: row.itemName,
      conId: undefined,
      billId: undefined,
      rowType: undefined,
      processId: undefined,
    }
    if (row.rowType === "CON") {
      params.conId = row.conId
    } else {
      params.billId = row.billId || undefined
      params.rowType = row.rowType || undefined
      params.processId = row.processId || undefined
    }
    verificationRef.value?.searchInvoiceByLocate(params);
  });
};
</script>

<style lang="scss" scoped>
.invoice-manage-page {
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

  :deep(.el-segmented) {
    --el-segmented-item-selected-color: #fff;
    --el-segmented-item-selected-bg-color: transparent;
    --el-segmented-item-hover-bg-color: #eef2f6;
    padding: 3px;
    background: #f4f6f8;
    border-radius: 10px;
    height: 36px;
    box-sizing: border-box;
  }

  :deep(.el-segmented__group) {
    gap: 2px;
  }

  :deep(.el-segmented__item) {
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    color: #4e5969;
    transition: color 0.25s ease;
  }

  :deep(.el-segmented__item:hover:not(.is-selected)) {
    color: #0a649c; // hover 时给主色提示
  }

  :deep(.el-segmented__item.is-selected) {
    color: #fff;
    font-weight: 600;
  }

  :deep(.el-segmented__item-selected) {
    border-radius: 8px;
    background: linear-gradient(135deg, #0a649c 0%, #063958 100%);
    box-shadow: 0 2px 8px rgba(10, 100, 156, 0.28); // 主色投影
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  :deep(.el-segmented__item-label) {
    padding: 0 22px;
    line-height: 30px;
  }
}

.tab-body {
  flex: 1;
  overflow: hidden;
  min-height: 0; // 关键：flex 子项允许收缩
}
</style>
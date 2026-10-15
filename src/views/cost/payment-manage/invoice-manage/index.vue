<template>
  <div class="invoice-manage-page">
    <BuildingPlaceholder v-if="false" />
    <div class="content" v-else>
      <!-- 顶部切换 -->
      <div class="tabs-header">
        <el-segmented v-model="activeTab" :options="tabOptions" size="default" />
      </div>

      <!-- 内容区：用 v-if 按需挂载，省内存 -->
      <div class="tab-body">
        <InvoiceLedger v-if="activeTab === 'invoice-ledger'" />
        <InvoiceVerification v-else-if="activeTab === 'invoice-verification'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import InvoiceLedger from "./invoice-ledger/index.vue";
import InvoiceVerification from "./invoice-verification/index.vue";

defineOptions({ name: "invoice-manage" });

const activeTab = ref<"invoice-ledger" | "invoice-verification">("invoice-ledger");

// 支持字符串数组或对象数组
const tabOptions = [
  { label: "合同发票台账", value: "invoice-ledger" },
  { label: "发票核验明细", value: "invoice-verification" },
];
</script>

<style lang="scss" scoped>
.invoice-manage-page {
  width: 100%;
  height: 100%;
  display: flex;
}

.content {
  width: 100%;
  height: 100%;
  flex: 1;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;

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
}
</style>
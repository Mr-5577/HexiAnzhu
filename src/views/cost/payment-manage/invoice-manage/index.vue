<template>
  <div class="invoice-manage-page">
    <BuildingPlaceholder v-if="false" />
    <template v-else>
      <!-- 顶部切换 -->
      <div class="tabs-header">
        <BaseSegmented v-model="activeTab" :options="tabOptions" />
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
import BaseSegmented from "@/components/base/base-segmented.vue";

defineOptions({ name: "invoice-manage" });

const activeTab = ref<"invoice-ledger" | "invoice-verification">("invoice-ledger");

const tabOptions = [
  { label: "合同发票台账", value: "invoice-ledger" },
  { label: "发票明细列表", value: "invoice-verification" },
];

const verificationRef = ref<InstanceType<typeof InvoiceVerification>>();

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
    };
    if (row.rowType === "CON") {
      params.conId = row.conId;
    } else {
      params.billId = row.billId || undefined;
      params.rowType = row.rowType || undefined;
      params.processId = row.processId || undefined;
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
}

.tab-body {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}
</style>
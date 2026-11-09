<!-- 发票明细 弹窗 -->
<template>
  <base-modal v-model="dialogVisible" title="发票明细" width="1000px" :showConfirmButton="false" :showCancelButton="false"
    @close="handleClose">
    <div class="invoice-detail-content">
      <vxe-editable-table v-model="invoiceList" :columns="invoiceColumns" :loading="tableLoading" :readonly="true"
        :show-footer="true" :pagination="false" :height="'400px'">
      </vxe-editable-table>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { invoiceManageApi } from "@/api/cost/payment-manage/invoice-manage-api";
import { formatPercent, formatThousandWithPlaces, roundToTwo, toBig } from "@/utils/big-number";

interface Props {
  modelValue: boolean;
  invId?: number | undefined;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  invId: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val) => emit("update:modelValue", val),
});

const tableLoading = ref(false);
const invoiceList = ref<any[]>([]);

const invoiceColumns: TableColumnItem[] = [

  { type: "index", label: "序号", width: 60 },
  { prop: "itemName", label: "项目名称", width: 200 },
  { prop: "size", label: "规格" },
  { prop: "unit", label: "单位" },
  { prop: "num", label: "数量" },
  { prop: "price", label: "单价", formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "totalAmt", label: "不含税金额", formatter: (val) => formatThousandWithPlaces(val), showSummary: true },
  { prop: "taxRate", label: "税率", formatter: (val) => formatPercent(val) },
  { prop: "taxAmt", label: "税额", formatter: (val) => formatThousandWithPlaces(val), showSummary: true },
  { prop: "totalTaxAmt", label: "含税金额", formatter: (val) => formatThousandWithPlaces(val), showSummary: true },
];
/** 含税金额 = 不含税金额 × (1 + 税率)，四舍五入两位 */
const calcTotalTaxAmt = (item: any): number => {
  const totalAmt = toBig(item.totalAmt);
  const taxRate = toBig(item.taxRate);
  return roundToTwo(totalAmt.times(taxRate.plus(1)));
};

// 获取发票明细
const getInvoiceDetail = async () => {
  if (!props?.invId) return;
  try {
    tableLoading.value = true;
    invoiceList.value = [];
    const res = await invoiceManageApi.getInvoiceDetail({ invId: props.invId })
    if (res.code === 200) {
      const list = res.data || [];
      invoiceList.value = list.map((item: any) => ({
        ...item,
        totalTaxAmt: calcTotalTaxAmt(item),
      }));
    }
  } catch (error) {
    console.error("获取发票明细失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

const handleClose = () => {
  dialogVisible.value = false;
};

// 监听弹窗显示，打开时拉取发票明细
watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      getInvoiceDetail();
    } else {
      invoiceList.value = [];
    }
  },
);
</script>

<style lang="scss" scoped>
.invoice-detail-content {
  padding-right: 8px;
  box-sizing: border-box;
}
</style>
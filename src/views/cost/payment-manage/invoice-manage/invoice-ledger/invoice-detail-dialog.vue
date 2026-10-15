<!-- 发票台账详情 弹窗 -->
<template>
  <base-modal v-model="dialogVisible" title="发票台账详情" width="1300px" :showConfirmButton="false" :showCancelButton="false"
    @close="handleClose">
    <div class="invoice-detail-content">
      <!-- 基本信息 -->
      <el-descriptions :column="4" class="info-descriptions" border>
        <el-descriptions-item label-width="100px" label="业务板块">
          {{ rowData?.segName || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="项目名称">
          {{ rowData?.projName || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="合同名称" :span="2">
          {{ rowData?.conName || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="合同编号">
          {{ rowData?.conSysNo || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="供应商名称">
          {{ rowData?.supName || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="合同金额">
          {{ formatThousandWithPlaces(rowData?.signAmt) }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="结算状态">
          {{ rowData?.settleStatus ?? "-" }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="累计请款">
          {{ formatThousandWithPlaces(rowData?.sumPayAmt) }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="发票金额">
          {{ formatThousandWithPlaces(rowData?.sumInvoiceAmt) }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="欠费金额">
          {{ formatThousandWithPlaces(rowData?.sumOwedInvoiceAmt) }}
        </el-descriptions-item>
        <el-descriptions-item label-width="100px" label="发票数">
          {{ rowData?.sumInvoiceCount ?? 0 }}
        </el-descriptions-item>
      </el-descriptions>

      <!-- 发票列表 -->
      <div class="invoice-list-section">
        <div class="title">发票列表</div>
        <vxe-editable-table v-model="invoiceList" :columns="invoiceColumns" :loading="tableLoading" :readonly="true"
          :pagination="false" :height="'300px'">
          <template #status="{ row }">
            <el-tag size="small" :type="getEnumType(invoiceStatusEnum, row.status)">
              {{ getEnumLabel(invoiceStatusEnum, row.status) }}
            </el-tag>
          </template>
        </vxe-editable-table>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { invoiceManageApi } from "@/api/cost/payment-manage/invoice-manage-api";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { getEnumLabel, getEnumType } from "@/utils/enum";

interface Props {
  modelValue: boolean;
  rowData?: any;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  rowData: null,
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

// 发票查验状态枚举（按实际业务调整）
const invoiceStatusEnum = [
  { value: 0, label: "待查验", type: "info" },
  { value: 1, label: "查验通过", type: "success" },
  { value: 2, label: "查验失败", type: "danger" },
];

const invoiceColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "invNo", label: "发票编号", minWidth: 180 },
  { prop: "invType", label: "发票类型", minWidth: 180 },
  { prop: "bizNo", label: "报销单号", width: 150 },
  { prop: "compName", label: "开票方", minWidth: 180 },
  {
    prop: "invAmt",
    label: "含税金额",
    width: 120,
    formatter: (val) => formatThousandWithPlaces(val),
  },
  {
    prop: "reqAmt",
    label: "请款金额",
    width: 120,
    formatter: (val) => formatThousandWithPlaces(val),
  },
  {
    prop: "reqDate",
    label: "开票日期",
    width: 100,
    formatter: (val) => (val ? String(val).split(" ")[0] : "-"),
  },
  { slot: "status", label: "查验结果", width: 100, slots: { default: "status" } },
];

// 获取发票明细
const getInvoiceDetail = async () => {
  if (!props.rowData?.billId) return;
  try {
    tableLoading.value = true;
    invoiceList.value = [];
    const res = await invoiceManageApi.getInvoiceDetail({
      billId: props.rowData.billId,
      srcType: props.rowData.srcType,
    });
    if (res.code === 200) {
      invoiceList.value = res.data || [];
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

.info-descriptions {
  margin-bottom: 16px;

  :deep(.el-descriptions__label) {
    margin-right: 0;
  }

  :deep(.el-descriptions__body) {
    .el-descriptions__table {
      table-layout: fixed;
    }

    .el-descriptions__table td {
      word-wrap: break-word;
      word-break: break-all;
      white-space: normal;
    }
  }
}

.invoice-list-section {
  .title {
    font-size: 16px;
    font-weight: bold;
    margin-bottom: 12px;
    padding-left: 12px;
    box-sizing: border-box;
    position: relative;

    &::before {
      content: "";
      width: 4px;
      height: 16px;
      background: linear-gradient(180deg, #409eff, #66b1ff);
      border-radius: 2px;
      position: absolute;
      left: 0;
      top: 5px;
    }
  }
}
</style>
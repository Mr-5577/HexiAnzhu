<!-- 发票冲账明细卡片（来票冲账时，对上传的发票总金额做分摊） -->
<!--
  用法：
  <invoice-split-card ref="invcSplitRef" v-model="invcSplitTable" :invoice-amt="receivedInvoiceAmt"
    :readonly="isReadonly" src-type="NCON_FEE" card-id="card-invcSplit" />

  校验（保存/提交时调用，需 await）：
  if (!(await invcSplitRef.value?.validate())) return false;

  保存参数（组装接口数据）：
  const invcSplits = invcSplitRef.value?.getSaveData() || [];
-->
<template>
  <FormCard ref="formCardRef" :id="cardId" icon="🧮" :title="title" v-model:collapsed="collapsed">
    <div class="split-toolbar" v-if="!readonly">
      <el-button type="primary" size="small" @click="handleAdd">
        新增分摊明细
      </el-button>
    </div>
    <vxe-editable-table ref="invoiceSplitTableRef" v-model="tableData" :columns="columns" :rowKey="'uuid'"
      :readonly="readonly" :pagination="false" :minHeight="'140px'" :maxHeight="'230px'"
      @data-change="handleDataChange">
      <template #actions="{ row }">
        <el-button link type="danger" v-if="!readonly" @click="handleDelete(row)">
          删除
        </el-button>
      </template>
    </vxe-editable-table>
    <div class="total-summary">
      分摊金额合计：<span>{{ formatDecimal(totalAmt) }}</span>
      <span v-if="toBig(invoiceAmt).isZero()" class="total-error">
        （请先上传发票，当前发票总金额为 0）
      </span>
      <span v-else-if="!isMatched" class="total-error">
        （必须等于发票总金额 {{ formatDecimal(invoiceAmt) }}）
      </span>
      <span v-else class="total-success">（等于发票总金额）</span>
    </div>
  </FormCard>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage } from "element-plus";
import { v4 as uuidv4 } from "uuid";
import { EditableColumn } from "@/components/base/vxe-editable-table.vue";
import FormCard from "@/components/base/base-form-card.vue";
import { toBig, formatDecimal, BigNumber, formatThousandWithPlaces } from "@/utils/big-number.ts";

defineOptions({ name: "invoice-split-card" });

interface Props {
  /** 分摊明细列表 */
  modelValue?: any[];
  /** 发票总金额（来自发票登记，分摊合计必须等于它） */
  invoiceAmt?: number | string;
  /** 是否只读 */
  readonly?: boolean;
  /** 卡片标题 */
  title?: string;
  /** 卡片 DOM id（悬浮导航定位用） */
  cardId?: string;
  /** 业务类型：NCON_FEE-费用报销 NCON_CST-非合同建安支付 CON_PAY-合同支付 */
  srcType?: string;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => [],
  invoiceAmt: 0,
  readonly: false,
  title: "发票冲账明细",
  cardId: "card-invcSplit",
  srcType: "NCON_FEE",
});

const emit = defineEmits<{
  (e: "update:modelValue", data: any[]): void;
}>();

const formCardRef = ref();
const invoiceSplitTableRef = ref();
// 卡片折叠状态
const collapsed = ref(false);

// 分摊明细（与父组件 v-model 双向同步）
const tableData = computed({
  get: () => props.modelValue || [],
  set: (val: any[]) => emit("update:modelValue", val),
});

// 分摊金额合计
const totalAmt = computed(() => {
  let total = new BigNumber(0);
  tableData.value.forEach((item) => {
    total = total.plus(toBig(item.splitAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 分摊合计是否等于发票总金额
const isMatched = computed(() =>
  toBig(totalAmt.value).isEqualTo(toBig(props.invoiceAmt || 0)),
);

const columns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "splitDesc", label: "分摊摘要", editable: true, editType: "input", minWidth: 240, placeholder: "请输入分摊摘要",
    editRules: [
      {
        field: "splitDesc",
        required: true,
        message: "请输入分摊摘要",
      },
      {
        validator: ({ cellValue }) => {
          // 排除纯空格
          if (cellValue && !String(cellValue).trim()) {
            return new Error("分摊摘要不能为空");
          }
        },
      },
    ],
  },
  {
    prop: "splitAmt", label: "分摊金额", editable: true, editType: "number", width: 300, min: 0, placeholder: "请输入分摊金额",
    formatter: (val) => formatThousandWithPlaces(val),
    editRules: [
      {
        field: "splitAmt",
        required: true,
        message: "请输入分摊金额",
      },
      {
        validator: ({ cellValue }) => {
          // 空值交给 required 处理
          if (cellValue === null || cellValue === undefined || cellValue === "") {
            return;
          }
          const amt = toBig(cellValue);
          if (amt.isNaN() || !amt.isFinite()) {
            return new Error("金额格式不正确");
          }
          // 分摊金额必须大于 0
          if (!amt.isGreaterThan(0)) {
            return new Error("分摊金额必须大于0");
          }
        },
      },
    ],
  },
  { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
]);

// 单据ID字段名：合同支付用 conBillId，非合同（费用报销/建安支付）用 nconBillId
const billIdField = computed(() => (props.srcType === "CON_PAY" ? "conBillId" : "nconBillId"));

const handleAdd = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    [billIdField.value]: undefined,
    splitDesc: "",
    splitAmt: 0,
  };
  tableData.value = [...tableData.value, newRowData];
};

const handleDelete = (row: any) => {
  tableData.value = tableData.value.filter((item) => item.uuid !== row.uuid);
};

const handleDataChange = ({ row, field, newValue }) => {
  // 分摊金额只能大于 0
  if (field === "splitAmt") {
    const amt = toBig(newValue || 0);
    if (amt.isLessThanOrEqualTo(0)) {
      ElMessage.error("分摊金额必须大于0");
      row.splitAmt = 0;
    }
  }
};

const scrollToCard = () => {
  formCardRef.value?.$el?.scrollIntoView({ behavior: "smooth", block: "center" });
};

/**
 * 表格单元格校验（摘要必填非空、金额必填且大于0）
 * vxe 校验不通过时 errMap 为对象，通过时为 null/undefined
 */
const validateTable = async (): Promise<boolean> => {
  try {
    const errMap = await invoiceSplitTableRef.value?.validate();
    return !errMap;
  } catch {
    return false;
  }
};

/**
 * 校验：必须分摊发票总金额，且分摊金额合计等于发票总金额
 * @returns 是否通过（不通过时已弹出提示并滚动到卡片）
 */
const validate = async (): Promise<boolean> => {
  const rows = tableData.value || [];
  if (!rows.length) {
    ElMessage.error(`请添加${props.title}，分摊上传的发票总金额！`);
    scrollToCard();
    return false;
  }

  // 单元格级校验：摘要必填、金额必填且必须大于0
  if (!(await validateTable())) {
    ElMessage.error(`请检查${props.title}列表，完善后提交！`);
    scrollToCard();
    return false;
  }

  // 分摊金额合计必须等于上传的发票总金额
  const splitTotal = toBig(totalAmt.value);
  const invoiceTotal = toBig(props.invoiceAmt || 0);
  if (!splitTotal.isEqualTo(invoiceTotal)) {
    ElMessage.error(
      `${props.title}分摊金额合计(${splitTotal.decimalPlaces(2).toString()})必须等于发票总金额(${invoiceTotal.decimalPlaces(2).toString()})`,
    );
    scrollToCard();
    return false;
  }

  return true;
};

/** 组装保存参数（接口提交用） */
const getSaveData = () => {
  const idField = billIdField.value;
  return (tableData.value || []).map((item: any) => ({
    id: item.id,
    [idField]: item[idField],
    splitDesc: item.splitDesc ? String(item.splitDesc).trim() : "",
    splitAmt: item.splitAmt || 0,
  }));
};

/** 清空分摊明细（切换请款类型等场景用） */
const clear = () => {
  tableData.value = [];
};

defineExpose({
  validate, // 校验
  getSaveData, // 组装保存参数
  validateTable, // 表格单元格校验
  clear, // 清空分摊明细
  scrollToCard, // 滚动到卡片
});
</script>

<style scoped lang="scss">
.split-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}

.total-summary {
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  border-radius: 4px;
  margin-top: 10px;

  span {
    color: #f56c6c;
    font-size: 18px;
  }

  .total-error {
    color: #f56c6c;
    font-size: 14px;
    font-weight: normal;
  }

  .total-success {
    color: #67c23a;
    font-size: 14px;
    font-weight: normal;
  }
}
</style>

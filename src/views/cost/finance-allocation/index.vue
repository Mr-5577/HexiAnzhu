<!-- 财务分摊 -->
<template>
  <div class="finance-allocation-page">
    <!-- 支付明细 -->
    <el-card class="base-card" shadow="never">
      <div class="header-top">
        <h2>财务分摊</h2>
      </div>
      <div class="card-header">
        <span>
          <el-icon>
            <List />
          </el-icon>
          报销明细
        </span>
        <div>
          <el-button type="primary" :loading="submitLoading" v-if="!props.isDialogMode && !isView && !isAccounted"
            @click="handleSubmit">
            确认分摊
          </el-button>
        </div>
      </div>

      <base-table :columns="mainColumns" :tableData="mainTableData" :rowKey="'uuid'" :pagination="false"
        :show-toolbar="false" :auto-height="false" :height="'100%'" :border="true" :stripe="true" :isExpandAll="true">
        <!-- 展开行：显示明细子表格 -->
        <template #expand="{ row }">
          <div class="expand-table-wrapper">
            <div class="expand-title">拆分明细</div>
            <template v-if="!isView">
              <editable-table ref="getDedTableRef(row)" :row-key="'uuid'" v-model="row.finaDs" :columns="detailColumns"
                :pagination="false" :highlight-current-row="false" :show-summary="false" :compactEmpty="true"
                :editable="true" :on-save="handleSave" :max-height="'150px'">
                <template #actions="{ row: detailRow, $index }">
                  <!-- <el-button type="primary" link :disabled="detailRow?._disableSplit" @click="handleSplitDetail(row, detailRow, $index)">
                    拆分
                  </el-button> -->
                  <!-- 必须保留一条数据并且regPayAmtSum已付金额大于0就不能删除 -->
                  <!-- <el-button type="danger" link :disabled="row.finaDs?.length <= 1 || detailRow?.regPayAmtSum > 0" @click="handleDeleteDetail(row, $index)">
                    删除
                  </el-button> -->
                  <!-- <el-button type="primary" link :disabled="!detailRow?._canSplit"
                    @click="handleSplitDetail(row, detailRow, $index)">
                    拆分
                  </el-button> -->
                  <el-button type="primary" link :disabled="!canSplitDetail(row, detailRow)"
                    @click="handleSplitDetail(row, detailRow, $index)">
                    拆分
                  </el-button>
                  <el-button type="danger" link :disabled="row.finaDs?.length <= 1 || !detailRow?._canDelete"
                    @click="handleDeleteDetail(row, $index)">
                    删除
                  </el-button>
                </template>
              </editable-table>
            </template>

            <template v-else>
              <base-table :columns="viewColumns" :tableData="row.finaDs || []" :rowKey="'uuid'" :pagination="false"
                :show-toolbar="false" :auto-height="false" :max-height="'150px'" :border="true" :stripe="true"
                :isExpandAll="true" :compactEmpty="true"></base-table>
            </template>
          </div>
        </template>

        <!-- 差额 -->
        <template #diffAmount="{ row }">
          <span :class="getDiffClass(getDiffAmount(row))">
            {{ formatMoney(getDiffAmount(row)) }}
          </span>
        </template>
      </base-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, shallowRef, computed, markRaw } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { List } from "@element-plus/icons-vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRoute, useRouter } from "vue-router";
import { v4 as uuidv4 } from "uuid";
import EditableTable from "@/components/base/editable-table.vue";
import { EditableColumn } from "@/components/base/editable-table.vue";
import { buildTree } from "@/utils/tree";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { financeAllocationApi } from "@/api/cost/contract-manage/finance-allocation-api";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api";
import { toBig, formatDecimal, BigNumber } from "@/utils/big-number.ts";
import { payRegisterApi } from "@/api/cost/payment-manage/payment-register-api.ts";

defineOptions({ name: "finance-allocation" });

interface Props {
  isDialogMode?: boolean; // 是否为弹窗模式
  bizType?: string; // 业务类型，NCON_CST:非合同请款  NCON_FEE:非合同费用报销  CON_PAY:合同支付
  dialogMode?: string; // 弹窗模式， view  edit
  bizBillId?: number; // 业务单据ID
  bizId?: number; // 业务ID
}

const props = withDefaults(defineProps<Props>(), {
  isDialogMode: false, // 页面模式，默认非弹窗
  bizType: "NCON_CST", // 业务类型  NCON_CST:非合同请款  NCON_FEE:非合同费用报销  CON_PAY:合同支付
  dialogMode: "edit", // 弹窗模式
  bizBillId: undefined,
  bizId: undefined,
});

const router = useRouter();
const route = useRoute();

// 单据ID
let billId = route.query?.billId ? Number(route.query.billId) : undefined;
// 业务ID
let bizId = route.query?.bizId ? Number(route.query.bizId) : undefined;
// 业务类型，例：NCON_FEE
let bizType: any = route.query?.bizType ? route.query.bizType : "";
// 支付单据入库状态
const isAccounted = ref(false);

// 只要是erp页面弹窗打开就是查看模式，OA调用打开则根据参数mode控制
const isView = computed(() => {
  return false // ERP和OA打开都能编辑
  // return route.query.mode == "view" || props.dialogMode == "view";
});

const submitLoading = ref(false);
// 科目列表
const subjectOptions = shallowRef([]);
// 组织列表
const orgOptions = shallowRef([]);

// 存储子表格ref的映射
const detailTableRefs = reactive<Record<string | number, any>>({});

// 获取子表格ref
const getDedTableRef = (row: any) => {
  return (el: any) => {
    if (el) {
      detailTableRefs[row.id] = el;
    }
  };
};
/**
 * 动态判断某行能否拆分（依赖主表差额，因此不能只用静态 _canSplit）
 * 来源1：行内余量 finaSubAmt > regPayAmtSum
 * 来源2：金额 == 实付 且 主表还有未分配差额（差额给新行）
 */
const canSplitDetail = (parentRow: any, detailRow: any): boolean => {
  if (isAccounted.value) return false;
  if (!detailRow?._canEdit) return false;

  const regPay = toBig(detailRow.regPayAmtSum || 0);
  const finaAmt = toBig(detailRow.finaSubAmt || 0);

  // 来源1：行内有余量，分摊金额 < 实付：不合法
  if (finaAmt.isGreaterThan(regPay)) return true;

  // 来源2：金额 == 实付 且 主表还有未分配差额
  if (finaAmt.isEqualTo(regPay) && regPay.isGreaterThan(0)) {
    const mainAmt = toBig(parentRow.payAmt || 0);
    const detailTotal = toBig(getDetailTotal(parentRow.finaDs));
    return mainAmt.isGreaterThan(detailTotal);
  }

  // 无实付 + 金额为 0：空行不再拆
  if (finaAmt.isZero()) return false;

  return false;
};
// 计算明细行可操作状态
const calcRowState = (detail: any) => {
  /**
   * 1、已入账--不允许调整
   * 2、未入账，不拆分行，允许修改科目
   * 3、未入账，如果无实付金额，允许拆分
   * 4、未入账，如果有实付金额，拆分的原科目金额必须>=实付。其余可拆分
   */
  // 规则1：已入账，全锁
  if (isAccounted.value) {
    return {
      _isAccounted: true,
      _canEdit: false,
      _canSplit: false,
      _canDelete: false,
      _minAmount: 0,
    };
  }
  const regPay = toBig(detail.regPayAmtSum || 0); // 已付金额
  const finaAmt = toBig(detail.finaSubAmt || 0); // 分摊金额
  const hasPaid = regPay.isGreaterThan(0);
  return {
    _isAccounted: false,
    _canEdit: true,                                // 规则2/3/4 都能改科目
    _canSplit: finaAmt.isGreaterThan(regPay),      // 规则4：有实付时,金额>实付才可拆
    _canDelete: !hasPaid,                          // 有实付不可删
    _minAmount: regPay.toNumber(),                 // 金额下限=实付
  };
};

// 刷新单行状态
const refreshRowState = (row: any) => {
  Object.assign(row, calcRowState(row));
};

// 获取差额样式类（与之前保持一致）
const getDiffClass = (diff: number): string => {
  if (diff === 0) return "diff-zero";
  if (diff > 0) return "diff-positive";
  return "diff-negative";
};

// 获取明细合计
const getDetailTotal = (finaDs: any[]): number => {
  if (!finaDs || finaDs.length === 0) return 0;
  let total = new BigNumber(0);
  finaDs.forEach((item) => {
    total = total.plus(toBig(item.finaSubAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
};
// 获取差额（主表金额 - 明细合计）
const getDiffAmount = (row: any): number => {
  const mainAmount = toBig(row.payAmt || 0);
  const detailTotal = toBig(getDetailTotal(row.finaDs));
  return mainAmount.minus(detailTotal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
};

// 格式化金额（保留两位小数，带千分位）
const formatMoney = (value: number): string => {
  const dec = toBig(value);
  const parts = dec.toFixed(2).split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1] || '00';
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${formattedInteger}.${decimalPart}`;
};

// 主表列配置
const mainColumns = computed<TableColumnItem[]>(() => [
  { type: "expand", width: "50", slot: "expand" },
  { type: "index", label: "序号", width: 60 },
  { prop: "payDesc", label: "摘要", minWidth: 200 },
  { prop: "payWayName", label: "付款方式", width: 100 },
  { prop: "bankName", label: "收款开户行", minWidth: 150 },
  { prop: "accountName", label: "收款账户名", width: 150 },
  { prop: "bankAccount", label: "收款账号", minWidth: 150 },
  { prop: "payAmt", label: "实际请款金额", minWidth: 120 },
  { prop: "totalRegPayAmtSum", label: "已付金额", minWidth: 120 },
  {
    slot: "diffAmount",
    label: "差额",
    minWidth: 120,
  },
]);

// 子表格列配置
const detailColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60 },
  {
    prop: "finaSubDesc",
    label: "摘要",
    minWidth: 120,
    editable: true,
    editType: "input",
    showOverflowTooltip: false,
    // 有regPayAmtSum字段并且值大于0表示已支付，不可编辑
    // disabled: (row: any) => {
    //   const regPayAmt = Number(row.regPayAmtSum) || 0;
    //   return regPayAmt > 0;
    // },
    disabled: (row: any) => !row._canEdit,
  },
  {
    prop: "finaOrgId",
    label: "所属组织",
    minWidth: 100,
    editable: true,
    editType: "cascader",
    showOverflowTooltip: false,

    optionLabelField: "orgName",
    optionValueField: "id",
    options: orgOptions.value || [],
    showAllLevels: false,
    filterable: true, // 启用过滤
    cascaderProps: {
      children: "children", // 指定子节点字段名
      label: "orgName", // 指定标签字段名
      value: "id", // 指定值字段名
      emitPath: false, // 只返回叶子节点的值
      showAllLevels: false, // 不显示所有层级
      checkStrictly: false,
    },
    // 有regPayAmtSum字段并且值大于0表示已支付，不可编辑
    // disabled: (row: any) => {
    //   const regPayAmt = Number(row.regPayAmtSum) || 0;
    //   return regPayAmt > 0;
    // },
    disabled: (row: any) => !row._canEdit,
  },
  {
    prop: "finaSubId",
    label: "科目名称",
    minWidth: 100,
    editable: true,
    editType: "cascader",
    showOverflowTooltip: false,

    optionLabelField: "subName",
    optionValueField: "id",
    options: subjectOptions.value || [],
    showAllLevels: false,
    cascaderProps: {
      children: "children", // 指定子节点字段名
      label: "subName", // 指定标签字段名
      value: "id", // 指定值字段名
      emitPath: false, // 只返回叶子节点的值
      showAllLevels: false, // 不显示所有层级
      checkStrictly: false,
      filterable: true, // 启用过滤
    },
    // 有regPayAmtSum字段并且值大于0表示已支付，不可编辑
    // disabled: (row: any) => {
    //   const regPayAmt = Number(row.regPayAmtSum) || 0;
    //   return regPayAmt > 0;
    // },
    disabled: (row: any) => !row._canEdit,
  },
  {
    prop: "finaSubAmt",
    label: "分摊金额",
    minWidth: 100,
    editable: true,
    editType: "number",
    showOverflowTooltip: false,
    // disabled: (row: any) => row._disableSplit,
    disabled: (row: any) => !row._canEdit,
  },
  {
    label: "操作",
    width: 180,
    slot: "actions",
    fixed: "right",
  },
]);
const viewColumns = [
  { type: "index", label: "序号", width: 60 },
  { prop: "finaSubDesc", label: "摘要", minWidth: 120 },
  { prop: "finaOrgName", label: "所属组织", minWidth: 100 },
  { prop: "finaSubName", label: "科目名称", minWidth: 100 },
  { prop: "finaSubAmt", label: "分摊金额", minWidth: 100 },
];

const mainTableData = ref([]);

// 保存单元格数据
const handleSave = async ({ row, column, newValue, oldValue, rowIndex }) => {
  // console.log("保存行数据:", row, column, newValue, oldValue, rowIndex);
  if (column === "finaSubAmt") {
    const regPay = toBig(row.regPayAmtSum || 0);
    const newAmt = toBig(newValue || 0);

    if (newAmt.isLessThanOrEqualTo(0)) {
      ElMessage.warning("分摊金额必须大于 0");
      refreshRowState(row);        // 刷新状态
      return;
    }
    if (regPay.isGreaterThan(0) && newAmt.isLessThan(regPay)) {
      ElMessage.warning(
        `分摊金额不能小于已实付 ${regPay.decimalPlaces(2).toString()}`
      );
      refreshRowState(row);        // 刷新状态
      return;
    }
  }
  refreshRowState(row);
};

// 拆分明细（新增一行）
// const handleSplitDetail = (parentRow: any, detailRow: any, index: number) => {
//   if (detailRow._isAccounted) {
//     ElMessage.warning("已入账，不允许调整");
//     return;
//   }

//   const regPay = toBig(detailRow.regPayAmtSum || 0);
//   const finaAmt = toBig(detailRow.finaSubAmt || 0);
//   const mainAmt = toBig(parentRow.payAmt || 0);
//   const detailTotal = toBig(getDetailTotal(parentRow.finaDs));
//   const diff = mainAmt.minus(detailTotal); // 主表未分配差额

//   let newAmt: number; // 新行默认金额

//   if (finaAmt.isGreaterThan(regPay)) {
//     // 来源1：行内有余量 → 新行拿走余量，原行保留实付
//     newAmt = finaAmt.minus(regPay).toNumber();
//     detailRow.finaSubAmt = regPay.toNumber();
//   } else if (finaAmt.isEqualTo(regPay) && diff.isGreaterThan(0)) {
//     // 来源2：金额 == 实付，且主表有未分配差额 → 原行不变，新行 = 差额
//     newAmt = diff.toNumber();
//   } else {
//     ElMessage.warning(
//       regPay.isGreaterThan(0)
//         ? "本行金额已全部实付，且主表无未分配差额"
//         : "本行无可拆分金额"
//     );
//     return;
//   }

//   const isConPay = props.bizType === "CON_PAY" || bizType === "CON_PAY";
//   const newDetail: any = {
//     uuid: uuidv4(),
//     id: undefined,
//     payWayId: parentRow.payWayId,
//     finaSubDesc: detailRow.finaSubDesc || "",
//     finaOrgId: undefined,
//     finaSubId: undefined,
//     finaSubAmt: newAmt,
//     regPayAmtSum: 0,
//     pmWayId: detailRow.pmWayId,
//     ...(isConPay
//       ? { conBillId: detailRow.conBillId || undefined }
//       : { nconBillId: detailRow.nconBillId || undefined }),
//   };

//   refreshRowState(detailRow);
//   Object.assign(newDetail, calcRowState(newDetail));

//   parentRow.finaDs = [...parentRow.finaDs, newDetail];
// };
// 拆分明细（新增一行）
const handleSplitDetail = (parentRow: any, detailRow: any, index: number) => {
  if (detailRow._isAccounted) {
    ElMessage.warning("已入账，不允许调整");
    return;
  }

  const regPay = toBig(detailRow.regPayAmtSum || 0);
  const finaAmt = toBig(detailRow.finaSubAmt || 0);
  const mainAmt = toBig(parentRow.payAmt || 0);
  const detailTotal = toBig(getDetailTotal(parentRow.finaDs));
  const diff = mainAmt.minus(detailTotal); // 主表未分配差额

  let newAmt: number;

  if (regPay.isGreaterThan(0)) {
    // 有实付：原行 = 实付；新行 = 实际请款 - 其他行合计 - 实付
    const otherTotal = detailTotal.minus(finaAmt);
    newAmt = mainAmt.minus(otherTotal).minus(regPay).toNumber();
  } else {
    // 无实付：原行不变；新行 = 差额（>= 0）
    newAmt = diff.isGreaterThan(0) ? diff.toNumber() : 0;
  }

  if (newAmt < 0) {
    ElMessage.warning("拆分后金额为负，请检查分摊数据");
    return;
  }

  // ★★★ 核心修复：通过 uuid 找到 mainTableData 里的对应对象 ★★★
  const mainDetail = parentRow.finaDs.find(
    (d: any) => d.uuid === detailRow.uuid,
  );
  if (mainDetail && regPay.isGreaterThan(0)) {
    mainDetail.finaSubAmt = regPay.toNumber(); // 改 mainTableData 里的对象
    refreshRowState(mainDetail);
  }

  const isConPay = props.bizType === "CON_PAY" || bizType === "CON_PAY";
  const newDetail: any = {
    uuid: uuidv4(),
    id: undefined,
    payWayId: parentRow.payWayId,
    finaSubDesc: detailRow.finaSubDesc || "",
    finaOrgId: undefined,
    finaSubId: undefined,
    finaSubAmt: newAmt,
    regPayAmtSum: 0,
    pmWayId: detailRow.pmWayId,
    ...(isConPay
      ? { conBillId: detailRow.conBillId || undefined }
      : { nconBillId: detailRow.nconBillId || undefined }),
  };
  Object.assign(newDetail, calcRowState(newDetail));

  // 替换数组，触发 editable-table 的 watch 重新深拷贝
  parentRow.finaDs = [...parentRow.finaDs, newDetail];
};

// 删除明细
const handleDeleteDetail = async (parentRow: any, index: number) => {

  const detail = parentRow.finaDs[index];

  if (detail?._isAccounted) {
    ElMessage.warning("已入账，不允许删除");
    return;
  }

  if (!detail?._canDelete) {
    ElMessage.warning("已实付的明细不允许删除");
    return;
  }

  // 必须保留至少一行明细
  if (parentRow.finaDs.length <= 1) {
    ElMessage.warning("至少保留一行明细，无法删除");
    return;
  }
  parentRow.finaDs = parentRow.finaDs.filter(
    (_: any, i: number) => i !== index,
  );
};

// 校验单条明细是否完整
const validateDetailRow = (
  detailRow: any,
): { valid: boolean; message: string } => {
  // 定义必填字段列表
  const requiredFields = [
    { key: "finaSubDesc", label: "摘要" },
    { key: "finaOrgId", label: "所属组织" },
    { key: "finaSubId", label: "科目名称" },
    { key: "finaSubAmt", label: "分摊金额" },
  ];

  for (const field of requiredFields) {
    const value = detailRow[field.key];
    // 检查是否为空：undefined、null、空字符串、NaN（对于数字）
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      (typeof value === "number" && isNaN(value))
    ) {
      return {
        valid: false,
        message: `请填写 "${field.label}"`,
      };
    }
    // 金额特殊校验：必须大于0
    if (field.key === "finaSubAmt" && Number(value) <= 0) {
      return {
        valid: false,
        message: "分摊金额必须大于 0",
      };
    }
  }

  return { valid: true, message: "" };
};

// 校验数据是否通过
const validateData = () => {
  // 先校验所有明细是否填写完整
  for (const row of mainTableData.value) {
    for (const detail of row.finaDs || []) {
      const { valid, message } = validateDetailRow(detail);
      if (!valid) {
        ElMessage.warning(message);
        return false; // ✅ 立即终止，不再继续执行
      }
    }
  }

  // 明细校验通过后，再校验差额
  for (const row of mainTableData.value) {
    const diff = toBig(getDiffAmount(row));
    if (!diff.isZero()) {
      ElMessage.warning(
        `报销事项 "${row.payDesc || row.tenderNo || "未命名"}" 存在差额，请检查明细金额`,
      );
      return false;
    }
  }

  return true;
};
// 校验拆分明细是否已支付，有regPayAmtSum字段并且值大于0表示已支付
const validateDetails = (data: any[]) => {
  const safeData = data ?? [];
  const errors: string[] = [];
  // for (const item of safeData) {
  //   for (const detail of item.finaDs || []) {
  //     const { finaSubAmt, regPayAmtSum, finaSubDesc } = detail;
  //     // 只校验有 regPayAmtSum 字段且大于 0 的明细 - 使用 BigNumber
  //     if (regPayAmtSum !== undefined && regPayAmtSum !== null) {
  //       const regAmt = toBig(regPayAmtSum);
  //       const amt = toBig(finaSubAmt || 0);
  //       if (regAmt.isGreaterThan(0)) {
  //         if (amt.isLessThanOrEqualTo(0)) {
  //           errors.push(`分摊金额必须大于0`);
  //         } else if (amt.isGreaterThan(regAmt)) {
  //           errors.push(`拆分明细“${finaSubDesc}”分摊金额不能超过已付 ${regAmt.decimalPlaces(2).toString()}`);
  //         }
  //       }
  //     }
  //   }
  // }
  for (const item of safeData) {
    for (const detail of item.finaDs || []) {
      const { finaSubAmt, regPayAmtSum, finaSubDesc, _isAccounted } = detail;
      // if (_isAccounted) continue; // 已入账的明细不需要校验

      const regAmt = toBig(regPayAmtSum || 0);
      const amt = toBig(finaSubAmt || 0);

      if (amt.isLessThanOrEqualTo(0)) {
        errors.push(`明细“${finaSubDesc}”分摊金额必须大于0`);
        continue;
      }
      // 规则4：有实付时，金额不能小于实付
      if (regAmt.isGreaterThan(0) && amt.isLessThan(regAmt)) {
        errors.push(
          `明细“${finaSubDesc}”分摊金额不能小于已实付 ${regAmt.decimalPlaces(2).toString()}`
        );
      }
    }
  }
  return { valid: !errors.length, msg: errors.join('；') };
};
// 提交确认支付
const handleSubmit = async () => {
  console.log("提交数据:", mainTableData.value);
  // 规则1：已入账不允许提交
  if (isAccounted.value) {
    ElMessage.warning("已入账，不允许调整");
    return false;
  }
  if (!mainTableData.value || mainTableData.value.length === 0) {
    ElMessage.warning("没有可提交的数据");
    return false;
  }

  // 验拆分明细是否已支付，有regPayAmtSum字段并且值大于0表示已支付
  const { valid, msg } = validateDetails(mainTableData.value);
  if (!valid) {
    ElMessage.error(msg);
    return false;
  }
  const allValid = validateData();
  if (!allValid) return false;

  submitLoading.value = true;

  const detailList =
    mainTableData.value?.flatMap((item) => item.finaDs ?? []) ?? [];

  const newData = detailList.map((item) => {
    const {
      uuid,
      _canEdit,
      _canSplit,
      _canDelete,
      _isAccounted,
      _minAmount,
      _disableSplit,
      ...rest
    } = item;
    return {
      ...rest,
      allocStatus: 1, // 分摊状态,0-未分摊 1-已分摊 2-部分分摊
      // 确保金额是数字类型，保留两位小数
      finaSubAmt: toBig(rest.finaSubAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber()
    }
  });
  console.log("财务分摊提交数据:", newData);
  try {
    let res;
    if (bizType === "CON_PAY") {
      // 合同支付财务分摊
      res = await financeAllocationApi.saveConAlloc(newData);
      if (res.code === 200) {
        res = await paymentRequestApi.saveConPayFlow({ billId: billId, allowEdit: true });
      }
    } else if (bizType === "NCON_CST") {
      // 非合同建安支付财务分摊
      res = await financeAllocationApi.saveNconAlloc(newData);
      if (res.code === 200) {
        // 分摊成功后更新流程
        res = await cstPaymentApi.saveNconCstPaymentFlow({
          id: bizId,
          allowEdit: true,
        });
      }
    } else if (bizType === "NCON_FEE") {
      // 非合同费用支付财务分摊
      res = await financeAllocationApi.saveNconAlloc(newData);
      if (res.code === 200) {
        // 分摊成功后更新流程
        res = await feePaymentApi.saveNconFeePaymentFlow({
          id: bizId,
          allowEdit: true,
        });
      }
    } else {
      throw new Error(`未知的业务类型: ${bizType}`);
    }

    if (res?.code === 200) {
      ElMessage.success("保存成功");
      return true;
    }
  } catch (error) {
    return false;
  } finally {
    submitLoading.value = false;
  }
};

// 获取业务板块下的费用组织
const getFinaOrgListBySegId = async (segId: number) => {
  if (!segId) return;
  try {
    const res = await dictionaryApi.getFinaOrgList({ segId: segId });
    if (res.code === 200) {
      const list = res.data || [];
      const orgTreeData: any = buildTree(list);
      orgOptions.value = orgTreeData || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};
// 获取业务板块下的费用科目
const getFinaSubjectListBySegId = async (segId: number) => {
  if (!segId) return;
  try {
    const res = await dictionaryApi.getFinaSubjectList({ segId: segId });
    if (res.code === 200) {
      const list = res.data || [];
      const subTreeData: any = buildTree(list);
      subjectOptions.value = subTreeData || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};

/**
 * 处理财务分摊数据（通用）
 * @param list 后端分摊明细列表
 * @param billField 账单ID字段名：'conBillId' | 'nconBillId'
 * @param logLabel 日志标签
 */
const processAllocData = (
  list: any[],
  billField: 'conBillId' | 'nconBillId',
  logLabel = '财务分摊'
) => {
  console.log(`处理${logLabel}数据`, list);
  if (!list || list.length === 0) return;

  mainTableData.value = list.map((item) => {
    const hasFinaDs = item?.finaDs && item.finaDs.length > 0;
    let finaDs;

    if (hasFinaDs) {
      // 有数据：使用原有数据，记录补充 uuid
      finaDs = item.finaDs.map((fd: any) => {
        // // 使用当前行自己的 regPayAmtSum 和 finaSubAmt 判断
        // const regAmt = toBig(fd.regPayAmtSum || 0); // 已付金额
        // const finaAmt = toBig(fd.finaSubAmt || 0);
        // // 判断是否可拆分： 分摊金额 == 已付金额  不可拆分
        // const canSplit = finaAmt.isEqualTo(regAmt);
        // return { ...fd, uuid: uuidv4(), _disableSplit: canSplit };

        const state = calcRowState(fd);       // ← 用统一函数
        return { ...fd, uuid: uuidv4(), regPayAmtSum: fd.regPayAmtSum || 0, ...state };
      });
    } else if (!isView.value) {
      // 没有数据：添加一行默认数据
      const defaultRow: any = {
        uuid: uuidv4(),
        id: undefined,
        [billField]: item[billField],
        payWayId: undefined, // 赋值当前报销明细行的ID
        pmWayId: item.id,
        finaSubDesc: item.payDesc,
        finaOrgId: undefined,
        finaSubId: undefined,
        finaSubAmt: item.payAmt || 0,
        regPayAmtSum: 0,
      };
      finaDs = [{ ...defaultRow, ...calcRowState(defaultRow) }];
    }
    //  计算已付金额合计
    const totalRegPayAmtSum = finaDs.reduce(
      (sum: BigNumber, fd: any) => sum.plus(toBig(fd.regPayAmtSum || 0)),
      new BigNumber(0)
    ).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();

    return { ...item, totalRegPayAmtSum, finaDs: finaDs ?? [] };
  });
};

// 获取轻量级财务分摊详情
const getAllocDetail = async () => {
  // 必须先查询支付单据详情，得到入库状态
  await getPaymentDetail();
  // 合同支付
  if (bizType === "CON_PAY") {
    await getConAllocDetail();
  }
  // 非合同建安支付、费用报销
  if (bizType === "NCON_CST" || bizType === "NCON_FEE") {
    await getNconAllocDetail();
  }
};
// 查询支付单据详情，得到入库状态
const getPaymentDetail = async () => {
  if (!billId) return;
  try {
    const res = await payRegisterApi.getConfirmDetail({ bizBillId: billId, bizType: bizType });
    if (res.code === 200) {
      if (res.data) {
        const { status } = res.data;
        if (status === 1) {
          // status === 1 已入库（已入账）
          isAccounted.value = true;
        } else {
          isAccounted.value = false;
        }
      } else {
        isAccounted.value = false;
      }
    }
  } catch (error) {
    console.error("获取支付详情失败:", error);
  }
}
// 获取合同财务分摊详情
const getConAllocDetail = async () => {
  if (!billId) return;
  try {
    // 合同查询轻量级详情信息
    const res = await contractLedgerApi.getConInfoLite({ conBillId: billId });
    // console.log("合同轻量级详情", res);
    if (res.code == 200 && res.data) {
      await getFinaOrgListBySegId(res.data?.segId); // 获取业务板块下的费用组织
      await getFinaSubjectListBySegId(res.data?.segId); // 获取业务板块下的费用科目
      await getConFinanceAllocDetaiByBillId();
    }
  } catch (error) {
    console.error("获取合同详情失败:", error);
  }
}
// 获取非合同财务分摊详情
const getNconAllocDetail = async () => {
  if (!billId) return;
  try {
    // 非合同查询轻量级详情信息
    const res = await feePaymentApi.getNconInfoLite({ nconBillId: billId });
    // console.log("非合同轻量级详情", res);
    if (res.code == 200 && res.data) {
      // 定义字段映射,非合同查看详情返回的字段名映射
      const fieldMapping = {
        NCON_CST: "payment", // 非合同建安支付
        NCON_FEE: "fee", // 费用报销
      };
      // 获取对应的字段名
      const dataKey = fieldMapping[bizType as string] || "";
      const detailData = dataKey ? res.data[dataKey] || null : null;
      if (detailData) {
        await getFinaOrgListBySegId(detailData?.segId); // 获取业务板块下的费用组织
        await getFinaSubjectListBySegId(detailData?.segId); // 获取业务板块下的费用科目
      }
      await getNconFinanceAllocDetaiByBillId();
    }
  } catch (error) {
    console.error("获取非合同详情失败:", error);
  }
}
// 通过传入的合同单据ID查询财务分摊数据进行分摊，查询分摊详情
const getConFinanceAllocDetaiByBillId = async () => {
  if (!billId) return;
  try {
    const res = await financeAllocationApi.getConAlloc({ conBillId: billId });
    // console.log("合同分摊详情", res);
    if (res.code == 200) {
      const list = res.data || [];
      // 合同支付财务分摊数据
      processAllocData(list, 'conBillId', '合同支付分摊');
    }
  } catch (error) { }
};
// 通过传入的非合同单据ID查询财务分摊数据进行分摊，查询分摊详情
const getNconFinanceAllocDetaiByBillId = async () => {
  if (!billId) return;
  try {
    const res = await financeAllocationApi.getNconAlloc({ nconBillId: billId });
    // console.log("非合同分摊详情", res);
    if (res.code == 200) {
      const list = res.data || [];
      // 非合同请款、费用报销财务分摊数据
      processAllocData(list, 'nconBillId', '非合同分摊');
    }
  } catch (error) { }
};


onMounted(async () => {
  // 判断是不是弹窗模式
  if (props.isDialogMode) {
    billId = props?.bizBillId
    bizId = props?.bizId
    bizType = props?.bizType
  }
  await getAllocDetail();
});

defineExpose({
  // 校验
  validateData: validateData,
  handleSubmit: handleSubmit,
  validateDetails: validateDetails,
  // 获取全部数据
  getData: () => mainTableData.value,
});
</script>

<style scoped lang="scss">
.finance-allocation-page {
  max-width: 1600px;
  margin: 0 auto;
  padding: 16px;
  background: #f3f4f6;
  font-size: 14px;
  height: 100vh;
  min-height: 100vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;

  .base-card {
    flex: 1;
    margin-bottom: 0;
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;

    :deep(.el-card__body) {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 20px;
    }
  }

  .header-top {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    flex-shrink: 0;

    h2 {
      font-size: 18px;
      font-weight: 700;
      color: #1f2937;
      margin: 0;
    }
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    font-size: 15px;
    margin-bottom: 15px;
    flex-shrink: 0;

    .el-icon {
      color: #2563eb;
      margin-right: 6px;
    }
  }

  .expand-table-wrapper {
    padding: 8px 0;

    .expand-title {
      font-size: 13px;
      font-weight: 500;
      color: #409eff;
      margin-bottom: 6px;
      padding-left: 8px;
      border-left: 3px solid #409eff;
    }
  }
}

// 差额颜色样式
.diff-zero {
  color: #67c23a; // 绿色
  font-weight: 600;
}

.diff-positive {
  color: #e6a23c; // 橙色（正差额）
  font-weight: 600;
}

.diff-negative {
  color: #f56c6c; // 红色（负差额）
  font-weight: 600;
}
</style>
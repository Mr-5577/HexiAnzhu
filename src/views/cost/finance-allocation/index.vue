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
        <el-button type="primary" :loading="submitLoading" v-if="!props.isDialogMode && !isView && !isAccounted"
          @click="handleSubmit">
          确认分摊
        </el-button>
      </div>
      <vxe-editable-table ref="financeVxeTableRef" v-model="mainTableData" :columns="mainColumns" :rowKey="'uuid'"
        :readonly="true" :pagination="false" :expand-config="expandConfig">
        <!-- 总待分摊金额 -->
        <template #diffAmount="{ row }">
          <span :class="getDiffClass(getDiffAmount(row))">
            {{ formatThousandWithPlaces(getDiffAmount(row)) }}
          </span>
        </template>

        <!-- 展开行：显示明细子表格 -->
        <template #expandContent="{ row }">
          <div class="expand-table-wrapper">
            <div class="expand-head">
              <div class="expand-title">
                拆分明细({{ getDetailView(row).length }})
                <span class="offset-tip" v-if="hiddenCount(row) > 0">
                  已隐藏 {{ hiddenCount(row) }} 条已冲销明细
                </span>
              </div>
              <!-- 每个明细表独立控制是否显示已冲销明细，默认关闭；仅该行存在冲销明细时出现 -->
              <el-switch v-if="offsetedCount(row) > 0" v-model="row._showOffseted" size="small" active-text="显示已冲销" />
            </div>
            <vxe-editable-table :model-value="getDetailView(row)" :columns="detailColumns" :rowKey="'uuid'"
              :readonly="isView" :pagination="false" :height="'150px'" @data-change="handleRowChange">
              <template #actions="{ row: detailRow, rowIndex }">
                <el-button type="primary" link :disabled="!canSplitDetail(row, detailRow)"
                  @click="handleSplitDetail(row, detailRow)">
                  拆分
                </el-button>
                <el-button type="danger" link :disabled="row.finaDs?.length <= 1 || !detailRow?._canDelete"
                  @click="handleDeleteDetail(row, detailRow)">
                  删除
                </el-button>
                <el-button :disabled="!detailRow?.id" type="primary" link @click="viewOffsetDetail(detailRow)">
                  冲销详情
                </el-button>
              </template>
            </vxe-editable-table>
          </div>
        </template>
      </vxe-editable-table>
    </el-card>

    <!-- 查看已冲销应付明细 -->
    <OffsetDetailDialog v-model="offsetDialogVisible" :current-row="currentOffsetRow" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, shallowRef, computed, markRaw } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { List } from "@element-plus/icons-vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRoute, useRouter } from "vue-router";
import { v4 as uuidv4 } from "uuid";
import { EditableColumn } from "@/components/base/editable-table.vue";
import { buildTree } from "@/utils/tree";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { financeAllocationApi } from "@/api/cost/contract-manage/finance-allocation-api";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api";
import { toBig, BigNumber, formatThousandWithPlaces } from "@/utils/big-number.ts";
import OffsetDetailDialog from "@/components/business/offset-detail-dialog.vue";
import { payRegisterApi } from "@/api/cost/payment-manage/payment-register-api.ts";

defineOptions({ name: "finance-allocation" });

/**
 * @name bizType-类型声明 
 * NCON_CST:非合同请款  NCON_FEE:非合同费用报销  CON_PAY:合同支付
 */
interface Props {
  isDialogMode?: boolean; // 是否为弹窗模式
  bizType?: string; // 业务类型，NCON_CST:非合同请款  NCON_FEE:非合同费用报销  CON_PAY:合同支付
  dialogMode?: string; // 弹窗模式， view  edit
  bizBillId?: number; // 业务单据ID
  bizId?: number; // 业务ID
}

const props = withDefaults(defineProps<Props>(), {
  isDialogMode: false, // 页面模式，默认非弹窗
  bizType: "NCON_CST", // 业务类型
  dialogMode: "edit", // 弹窗模式
  bizBillId: undefined,
  bizId: undefined,
});

const router = useRouter();
const route = useRoute();

// ===== 展开行配置 =====
const expandConfig = {
  // 点击行是否展开/收起
  trigger: "default", // 'default' | 'row' | 'cell'
  expandAll: true, // 是否默认展开所有行
  accordion: false, // 是否同时只允许展开一行
  showIcon: true, // 是否显示展开图标
  // 图标展开方向
  iconOpen: "vxe-icon-square-minus",
  iconClose: "vxe-icon-square-plus",
};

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
// 主表数据
const mainTableData = ref([]);
// 科目列表
const subjectOptions = shallowRef([]);
// 组织列表
const orgOptions = shallowRef([]);
const offsetDialogVisible = ref(false);
const currentOffsetRow = ref(null);

// ===== 是否显示「已冲销」明细（每个明细表一个开关，默认不显示）=====
// 仅控制表格展示的数据，row.finaDs 始终保留全量，提交/差额/合计/校验都不受影响
// 开关状态挂在主行(row._showOffseted)上，不会进入提交数据

/** 明细行是否已冲销（有应付冲销金额） */
const isOffsetedDetail = (detail: any): boolean =>
  toBig(detail?.offsetedAmt ?? 0).abs().isGreaterThan(0);

/** 该行已冲销明细条数（不受开关影响，用于决定是否渲染开关） */
const offsetedCount = (row: any): number =>
  (row.finaDs || []).filter((d: any) => isOffsetedDetail(d)).length;

/**
 * 表格展示用的明细数据
 * - 该行开关打开：直接返回原数组（与改造前行为一致）
 * - 开关关闭且存在已冲销行：返回过滤后的数组
 * 过滤后数组按行缓存，保证引用稳定，避免每次渲染新建数组导致表格被反复重置
 */
const detailViewCache = new WeakMap<object, { source: any[]; flag: boolean; list: any[] }>();

const getDetailView = (row: any): any[] => {
  const source: any[] = row.finaDs || [];
  const flag = !!row._showOffseted;
  if (flag) return source;
  const list = source.filter((d) => !isOffsetedDetail(d));
  if (list.length === source.length) return source; // 没有可隐藏的行，用原数组
  const cached = detailViewCache.get(row);
  if (cached && cached.source === source && cached.flag === flag) {
    return cached.list;
  }
  detailViewCache.set(row, { source, flag, list });
  return list;
};

/** 当前行被隐藏的已冲销明细条数 */
const hiddenCount = (row: any): number =>
  (row.finaDs?.length || 0) - getDetailView(row).length;

/**
 * 已付毛额（含已被「实付冲销」冲走的部分）
 */
const getRegPayGross = (detail: any): BigNumber => {
  if (detail?.regPayAmtGross !== undefined && detail?.regPayAmtGross !== null) {
    return toBig(detail.regPayAmtGross);
  }
  return toBig(detail?.regPayAmtSum ?? 0).plus(toBig(detail?.regOffsetedAmt ?? 0));
};

/**
 * 已付净额（扣除「实付冲销」后的实际已付）
 *
 * 页面统一展示净额，优先取后端算好的 paidAmt（净值口径）；
 * 老接口不返回时用「已付毛额 − 已生效应付冲销」兜底，避免直接显示 0。
 */
const getRegPayNet = (detail: any): BigNumber => {
  if (detail?.paidAmt !== undefined && detail?.paidAmt !== null) {
    return toBig(detail.paidAmt);
  }
  return getRegPayGross(detail).minus(toBig(detail?.regOffsetedAmt ?? 0));
};
/**
 * 分摊行可下调的金额下限：max(已付毛额, 已生效应付冲销)
 *
 * 分摊金额既是「应付原值」也是该行冲销上限，改到小于任一历史金额都会产生
 * 「单行冲销额 > 分摊额」的坏数据（净应付为负、冲销明细挂空），后端同样会拦。
 */
const getAllocFloor = (detail: any): BigNumber =>
  BigNumber.max(getRegPayGross(detail), toBig(detail?.offsetedAmt ?? 0));

/**
 * 联动刷新分摊行的净额展示字段：净分摊 = 毛额 − 应付冲销，未付 = 净分摊 − 净已付
 *
 * 行数据的 finaSubAmt 始终是毛额（落库口径），净额只在展示与录入边界换算；
 * 改分摊金额、拆分后都调本函数，保证「分摊金额/未付金额」与毛额同步。
 */
const refreshUnpaidAmt = (row: any) => {
  const offsetedAmt = toBig(row.offsetedAmt || 0);
  // 净分摊 = 分摊金额（毛） − 已生效应付冲销，等价后端 payableAmt
  row.payableAmt = toBig(row.finaSubAmt || 0)
    .minus(offsetedAmt)
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
    .toNumber();
  // 未付 = 净分摊 − 净已付
  row.unpaidAmt = toBig(row.payableAmt)
    .minus(getRegPayNet(row))
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
    .toNumber();
};

/**
 * 动态判断某行能否拆分（依赖主表差额，因此不能只用静态状态字段）
 * 规则3：无实付金额且无应付冲销（含负数冲账）允许拆分，仅金额为 0 的空行不拆
 * 规则4：有实付金额或已生效应付冲销时，原行金额必须 > max(实付毛额, 已冲销) 才可拆；
 *       或金额 == 该下限且主表还有未分配差额（差额给新行）
 */
const canSplitDetail = (parentRow: any, detailRow: any): boolean => {
  if (isAccounted.value) return false;
  if (!detailRow?._canEdit) return false;

  const floor = getAllocFloor(detailRow);
  const finaAmt = toBig(detailRow.finaSubAmt || 0);

  // 规则4：有实付金额或已生效应付冲销
  if (floor.isGreaterThan(0)) {
    // 行内有余量：分摊金额 > 下限，允许拆
    if (finaAmt.isGreaterThan(floor)) return true;
    // 金额 == 下限 且 主表还有未分配差额（差额给新行）
    if (finaAmt.isEqualTo(floor)) {
      const mainAmt = toBig(parentRow.payAmt || 0);
      const detailTotal = toBig(getDetailTotal(parentRow.finaDs));
      return mainAmt.isGreaterThan(detailTotal);
    }
    return false;
  }

  // 规则3：无实付金额且无冲销 —— 允许拆分（含负数冲账），空行不拆
  return !finaAmt.isZero();
};
// 计算明细行可操作状态
const calcRowState = (detail: any) => {
  /**
   * 二维判断模型：
   * - 已付次数(regPayCount) 只管删除：有已付记录不可删（无论金额是否为 0）
   * - 已付毛额(regPayAmtGross，含已被实付冲销的部分) 只管金额下限与拆分约束
   *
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
      _canDelete: false,
    };
  }
  const paidCount = Number(detail.regPayCount || 0); // 已付次数
  const hasPaidRecord = paidCount > 0; // 有已付记录
  // 已生效应付冲销：冲销明细挂在该分摊行上，删行会让明细悬空、应付被重复扣减，后端会拒绝
  const hasOffset = toBig(detail.offsetedAmt ?? 0).abs().isGreaterThan(0);
  return {
    _isAccounted: false,
    // _canEdit: true,               // 规则2/3/4 都能改科目
    _canEdit: !hasOffset,               // 规则2/3/4 都能改科目
    _canDelete: !hasPaidRecord && !hasOffset,   // 有已付记录或已冲销不可删
    _hasPaidRecord: hasPaidRecord,
    _hasOffset: hasOffset,
  };
};

// 刷新单行状态
const refreshRowState = (row: any) => {
  Object.assign(row, calcRowState(row));
};

// 获取差额样式类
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

// 主表列配置
const mainColumns = computed<TableColumnItem[]>(() => [
  { type: "expand", width: 40, slots: { content: 'expandContent' } },
  { type: "index", label: "序号", width: 60 },
  { prop: "payDesc", label: "摘要", minWidth: 200 },
  { prop: "payWayName", label: "支付方式", width: 90 },
  { prop: "bankName", label: "收款方开户行", minWidth: 150 },
  { prop: "accountName", label: "收款方账户名", width: 150 },
  { prop: "bankAccount", label: "收款方账号", minWidth: 150 },
  // 总应分摊金额按净额展示 = 请款金额 − 已生效应付冲销（毛额 payAmt 仍用于差额与拆分计算）
  { prop: "payAmtNet", label: "总应分摊金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  // 已付金额按净额展示，已取消「已付被冲销」列
  { prop: "totalPaidNet", label: "已付金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { slots: { default: 'diffAmount' }, label: "总待分摊金额", width: 120 },
]);

// 子表格列配置
const detailColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60 },
  {
    prop: "finaSubDesc", label: "摘要", minWidth: 200, editable: true, editType: "input",
    disabled: (row: any) => !row._canEdit,
    editRules: [
      { field: "finaSubDesc", required: true, message: "请输入摘要" },
    ],
  },
  {
    prop: "finaOrgId", label: "所属组织", width: 160, editable: true, editType: "cascader",
    options: orgOptions.value || [],
    cascaderProps: {
      childrenField: "children", // 指定子节点字段名
      labelField: "orgName", // 指定标签字段名
      valueField: "id", // 指定值字段名
      emitPath: false, // 只返回叶子节点的值
      showAllLevels: false, // 不显示所有层级
      checkStrictly: false,
    },
    disabled: (row: any) => !row._canEdit,
    editRules: [
      { field: "finaOrgId", required: true, message: "请选择所属组织" },
    ],
  },
  {
    prop: "finaSubId", label: "科目名称", width: 200, editable: true, editType: "cascader",
    options: subjectOptions.value || [],
    cascaderProps: {
      childrenField: "children", // 指定子节点字段名
      labelField: "subName", // 指定标签字段名
      valueField: "id", // 指定值字段名
      emitPath: false, // 只返回叶子节点的值
      showAllLevels: false, // 不显示所有层级
      checkStrictly: false,
    },
    disabled: (row: any) => !row._canEdit,
    editRules: [
      { field: "finaSubId", required: true, message: "请选择科目名称" },
    ],
  },
  {
    // 净分摊金额 = 分摊金额（毛） − 已生效应付冲销；录入的是净额，保存前反算回毛额 finaSubAmt
    prop: "payableAmt", label: "分摊金额", width: 140, editable: true, editType: "number",
    disabled: (row: any) => !row._canEdit,
    formatter: (val) => formatThousandWithPlaces(val),
    editRules: [
      { field: "payableAmt", required: true, message: "请输入分摊金额" },
    ],
  },
  {
    // 已付净额：已付毛额扣减实付冲销后的金额
    prop: "regPayAmtGross", label: "已付金额", width: 130, editable: false,
    formatter: (_val, row) => formatThousandWithPlaces(getRegPayNet(row).toNumber()),
  },
  {
    // 后端口径：分摊金额 − 应付冲销 − (已付毛额 − 实付冲销)
    prop: "unpaidAmt", label: "未付金额", width: 130, editable: false,
    formatter: (val) => formatThousandWithPlaces(val),
  },
  { label: "操作", width: 180, slots: { default: "actions" }, editable: false, fixed: "right" },
]);
const viewOffsetDetail = (data) => {
  currentOffsetRow.value = {
    finaAllocId: data.id,
    bizType: bizType
  };
  offsetDialogVisible.value = true;
}
// 子表格数据编辑
const handleRowChange = (params) => {
  console.log("params", params);
  const { field, newValue, row } = params
  // 分摊金额列展示并录入净额（已扣减应付冲销），落库字段 finaSubAmt 仍是毛额
  if (field === "payableAmt") {
    const offsetedAmt = toBig(row.offsetedAmt || 0);
    const floor = getAllocFloor(row); // 毛额下限：max(已付毛额, 已冲销应付)
    // 换算为净额下限，业务规则与原毛额口径严格等价
    const netFloor = floor.minus(offsetedAmt);
    const newAmt = toBig(newValue || 0);

    // 开关仍按毛额下限判断：netFloor 可能为 0（应付冲销 ≥ 已付毛额），
    // 此时只需拦负数，与改动前的毛额判定严格等价
    if (floor.isGreaterThan(0) && newAmt.isLessThan(netFloor)) {
      ElMessage.warning(
        `分摊金额不能小于 ${netFloor.decimalPlaces(2).toString()}（已扣减冲销）`
      );
      row.finaSubAmt = floor.toNumber(); // 毛额回填到该行金额下限
      refreshUnpaidAmt(row);       // 净分摊 / 未付金额跟着分摊金额走
      refreshRowState(row);        // 刷新状态
      return;
    }
    // 净额录入 → 反算毛额：finaSubAmt = 净额 + 已冲销应付
    row.finaSubAmt = newAmt
      .plus(offsetedAmt)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toNumber();
    refreshUnpaidAmt(row);
  }
  refreshRowState(row);
}

// 拆分明细（新增一行）
const handleSplitDetail = (parentRow: any, detailRow: any) => {
  // console.log("handleSplitDetail", parentRow, detailRow);
  if (detailRow._isAccounted) {
    ElMessage.warning("已入账，不允许调整");
    return;
  }

  const floor = getAllocFloor(detailRow);
  const finaAmt = toBig(detailRow.finaSubAmt || 0);
  const mainAmt = toBig(parentRow.payAmt || 0);
  const detailTotal = toBig(getDetailTotal(parentRow.finaDs));
  const diff = mainAmt.minus(detailTotal); // 主表未分配差额

  let newAmt: number;

  if (floor.isGreaterThan(0)) {
    // 有实付或已冲销：原行 = 金额下限（max(已付毛额, 已冲销)，否则原行承载不了历史冲销）；
    // 新行 = 实际请款 - 其他行合计 - 下限
    const otherTotal = detailTotal.minus(finaAmt);
    newAmt = mainAmt.minus(otherTotal).minus(floor).toNumber();
  } else {
    // 无实付、无冲销：原行不变；新行 = 差额（>= 0）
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
  if (mainDetail && floor.isGreaterThan(0)) {
    mainDetail.finaSubAmt = floor.toNumber(); // 改 mainTableData 里的对象
    refreshUnpaidAmt(mainDetail);              // 未付金额跟着分摊金额走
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
    payableAmt: newAmt, // 新行无冲销，净分摊 = 毛额
    regPayAmtSum: 0,
    regPayAmtGross: 0,
    paidAmt: 0,
    regPayCount: 0,
    offsetedAmt: 0,
    regOffsetedAmt: 0,
    unpaidAmt: newAmt, // 新行没有实付/冲销，未付 = 分摊金额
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
// 注意：明细表格可能处于「隐藏已冲销行」的过滤视图，表格索引与 finaDs 不一致，
// 因此这里传明细行对象，用 uuid 定位到 finaDs 里的真实位置
const handleDeleteDetail = async (parentRow: any, detailRow: any) => {
  const list: any[] = parentRow.finaDs || [];
  const index = list.findIndex((d: any) => d?.uuid === detailRow?.uuid);
  const detail = index > -1 ? list[index] : detailRow;

  if (detail?._isAccounted) {
    ElMessage.warning("已入账，不允许删除");
    return;
  }

  if (!detail?._canDelete) {
    ElMessage.warning(
      detail?._hasOffset
        ? "该明细已被请款冲销单冲销，不允许删除，请先作废对应冲销单"
        : "已支付的明细不允许删除"
    );
    return;
  }

  // 必须保留至少一行明细
  if (list.length <= 1) {
    ElMessage.warning("至少保留一行明细，无法删除");
    return;
  }
  parentRow.finaDs =
    index > -1
      ? list.filter((_: any, i: number) => i !== index)
      : list.filter((d: any) => d !== detailRow);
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
    // 金额不能为 0（冲账场景允许负数，故只拦截等于 0 的情况）
    if (field.key === "finaSubAmt" && Number(value) === 0) {
      return {
        valid: false,
        message: "分摊金额不能为 0",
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

  // 明细校验通过后，再校验总待分摊金额
  for (const row of mainTableData.value) {
    const diff = toBig(getDiffAmount(row));
    if (!diff.isZero()) {
      ElMessage.warning(
        `报销事项 "${row.payDesc || row.tenderNo || "未命名"}" 的总待分摊金额不为 0，请检查明细金额`,
      );
      return false;
    }
  }

  return true;
};
// 校验拆分明细：分摊金额不得小于该行金额下限 max(已付毛额, 已生效应付冲销)
const validateDetails = (data: any[]) => {
  const safeData = data ?? [];
  const errors: string[] = [];
  for (const item of safeData) {
    for (const detail of item.finaDs || []) {
      const { finaSubAmt, finaSubDesc, _isAccounted } = detail;
      // if (_isAccounted) continue; // 已入账的明细不需要校验

      const floor = getAllocFloor(detail);
      const amt = toBig(finaSubAmt || 0);

      // if (amt.isLessThanOrEqualTo(0)) {
      //   errors.push(`明细“${finaSubDesc}”分摊金额必须大于0`);
      //   continue;
      // }
      // 规则4：有实付或已冲销时，金额不能低于下限（毛额口径校验，提示按净额展示）
      if (floor.isGreaterThan(0) && amt.isLessThan(floor)) {
        const netFloor = floor.minus(toBig(detail.offsetedAmt || 0));
        errors.push(
          `明细“${finaSubDesc}”分摊金额不能小于 ${netFloor.decimalPlaces(2).toString()}（已扣减冲销）`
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

  // 校验拆分明细：分摊金额不得小于该行已付毛额（含已被实付冲销的部分）
  const { valid, msg } = validateDetails(mainTableData.value);
  if (!valid) {
    ElMessage.error(msg);
    return false;
  }
  // 校验数据是否完整
  const allValid = validateData();
  if (!allValid) return false;

  submitLoading.value = true;

  const detailList =
    mainTableData.value?.flatMap((item) => item.finaDs ?? []) ?? [];

  const newData = detailList.map((item) => {
    const { uuid, _canEdit, _canDelete, _isAccounted, ...rest } = item;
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
        const state = calcRowState(fd);       // ← 用统一函数
        return {
          ...fd,
          uuid: uuidv4(),
          regPayAmtSum: fd.regPayAmtSum || 0,
          // 毛额：后端单列 regPayAmtGross；老接口只给净额时用「净额 + 已生效实付冲销」反推
          regPayAmtGross: fd.regPayAmtGross
            ?? toBig(fd.regPayAmtSum || 0).plus(fd.regOffsetedAmt || 0).toNumber(),
          offsetedAmt: fd.offsetedAmt || 0,
          regOffsetedAmt: fd.regOffsetedAmt || 0,
          regPayCount: fd.regPayCount || 0,
          // 净分摊：后端 payableAmt 优先，缺字段时用「分摊金额 − 已冲销应付」兜底
          payableAmt:
            fd.payableAmt ??
            toBig(fd.finaSubAmt || 0).minus(fd.offsetedAmt || 0).toNumber(),
          ...state,
        };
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
        payableAmt: item.payAmt || 0, // 未发生过冲销，净分摊 = 请款金额
        regPayAmtSum: 0,
        regPayAmtGross: 0,
        paidAmt: 0,
        regPayCount: 0,
        offsetedAmt: 0,
        regOffsetedAmt: 0,
        unpaidAmt: item.payAmt || 0, // 未发生过实付/冲销，未付 = 分摊金额
      };
      finaDs = [{ ...defaultRow, ...calcRowState(defaultRow) }];
    }
    // 主表汇总：已付金额与请款金额均按净额展示；毛额 payAmt 仍用于差额校验与拆分计算
    const sumBy = (list: any[], pick: (fd: any) => BigNumber) =>
      list
        .reduce((sum: BigNumber, fd: any) => sum.plus(pick(fd)), new BigNumber(0))
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
        .toNumber();
    const totalOffsetedAmt = sumBy(finaDs ?? [], (fd) => toBig(fd.offsetedAmt || 0));
    const totalPaidNet = sumBy(finaDs ?? [], (fd) => getRegPayNet(fd));
    // 实际请款金额（净） = 请款金额 − 已生效应付冲销
    const payAmtNet = toBig(item.payAmt || 0)
      .minus(totalOffsetedAmt)
      .decimalPlaces(2, BigNumber.ROUND_HALF_UP)
      .toNumber();

    // _showOffseted：该明细表的「显示已冲销」开关，默认关闭（仅前端状态，不参与提交）
    return { ...item, payAmtNet, totalPaidNet, finaDs: finaDs ?? [], _showOffseted: false };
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
  console.log("billId", billId, "bizId", bizId, "bizType", bizType);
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
    background: #f7f9fc;
    padding: 8px 8px 8px 30px;
    box-sizing: border-box;
    // 拆分明细标题行 + 右侧「显示已冲销」开关
    .expand-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
      padding-right: 8px;
    }

    .expand-title {
      font-size: 13px;
      font-weight: 500;
      color: #409eff;
      padding-left: 8px;
      position: relative;

      &::before {
        content: "";
        position: absolute;
        left: 0px;
        top: 55%;
        transform: translateY(-50%);
        width: 3px;
        height: 13px;
        background: #409eff;
        border-radius: 4px;
      }

      .offset-tip {
        margin-left: 8px;
        font-size: 12px;
        font-weight: 400;
        color: #909399;
      }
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
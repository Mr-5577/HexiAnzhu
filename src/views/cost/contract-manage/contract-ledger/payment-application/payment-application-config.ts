import { computed, type ComputedRef, type Ref } from "vue";
import type { EditableColumn } from "@/components/base/editable-table.vue";
import type { NavCard } from "@/composables/use-form-layout";
import {
  AddProcessSrcEnum,
  invoiceStatusEnum,
} from "@/constants/contract-manage/enums";
import { getEnumLabel } from "@/utils/enum";
import {
  formatPercent,
  formatThousandWithPlaces,
  toBig,
} from "@/utils/big-number";
import { safeFormatDate } from "@/utils/date-util";

/** 悬浮定位栏配置 */
// —— 悬浮定位栏（仅用于界面风格，不影响逻辑）——
export const NAV_CARDS: NavCard[] = [
  { id: "card-base", icon: "📋", label: "合同信息" },
  { id: "card-pay", icon: "💰", label: "付款申请" },
  { id: "card-account", icon: "💳", label: "收款账号" },
  { id: "card-ded", icon: "⚖️", label: "奖罚调整" },
  { id: "card-wrOff", icon: "📊", label: "产值核销明细" },
  { id: "card-payway", icon: "📜", label: "付款方式" },
  { id: "card-invoice", icon: "🧾", label: "发票信息" },
  { id: "card-invcSplit", icon: "🧮", label: "发票冲账明细" },
  { id: "card-brokAnnex", icon: "📊", label: "佣金明细表" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];

export const createInvcColumns = () => {
  return [
    { type: "index", label: "序号", width: 60 },
    { prop: "invNo", label: "发票号", minWidth: 150 },
    {
      // 发票状态（0=待查验 1=合格发票 2=待人工审核 3=人工通过 4=人工拒绝）
      prop: "status",
      label: "发票状态",
      width: 100,
      formatter: (val) => {
        const target = getEnumLabel(invoiceStatusEnum, val || 0);
        return target || "--";
      },
    },
    {
      prop: "isValid",
      label: "查验状态",
      width: 100,
      formatter: (val) => (val ? "查验成功" : "查验失败"),
    },
    {
      prop: "isRepeat",
      label: "是否重复",
      width: 90,
      formatter: (val) => (val ? "是" : "否"),
    },
    {
      prop: "validateMsg",
      label: "查验描述",
      width: 150,
      formatter: (value, row) => {
        const { isValid, badStatus } = row;
        const isBad = Number(badStatus) === 1;
        // 查验成功：不看描述原值，仅由 badStatus 决定（0-正常 1-购方主体不一致）
        if (isValid) {
          return isBad ? "正常，购方主体不一致" : "正常";
        }
        // 查验失败：显示描述原值，badStatus=1 时拼接提示
        return isBad
          ? value
            ? `${value}，购方主体不一致`
            : "购方主体不一致"
          : value || "";
      },
    },
    { prop: "invDate", label: "开票日期", minWidth: 120 },
    {
      prop: "totalAmt",
      label: "发票总金额",
      minWidth: 120,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "notTaxAmt",
      label: "不含税金额",
      minWidth: 120,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "taxAmt",
      label: "税额",
      minWidth: 120,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "taxRate",
      label: "税率",
      width: 90,
      formatter: (val) => formatPercent(val),
    },
    { prop: "invType", label: "发票类型", minWidth: 120 },
    { label: "发票附件", minWidth: 160, slots: { default: "annexName" } },
    {
      label: "操作",
      width: 200,
      slots: { default: "actions" },
      fixed: "right",
    },
  ];
};

// ==================== 产值核销明细 ====================
/**
 * 产值核销明细列配置（数据源：VoConProdValCanUse）
 * 成本确认值 = 该产值行的额度；已核销值 = 历史核销单（审批中/已审批）占用；可核销值 = 两者之差
 */
export const createWrOffColumns = () => {
  return computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    { prop: "prodBillNo", label: "产值单号", width: 200, editable: false },
    {
      prop: "prodValPeriod",
      label: "产值期间",
      width: 120,
      editable: false,
      // 显示 年-月
      formatter: (val) => safeFormatDate(val),
    },
    { prop: "payTypeName", label: "款项类型", width: 110, editable: false },
    {
      prop: "costProdVal",
      label: "成本确认产值",
      width: 140,
      editable: false,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "costPayAmt",
      label: "成本确认应付",
      width: 140,
      editable: false,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    // { prop: "usedProdVal", label: "已核销产值", width: 140, editable: false, formatter: (val) => formatThousandWithPlaces(val) },
    // {
    //   prop: "usedPayAmt",
    //   label: "已核销应付",
    //   width: 140,
    //   editable: false,
    //   formatter: (val) => formatThousandWithPlaces(val),
    // },
    // { prop: "canUseProdVal", label: "可核销产值", width: 140, editable: false, formatter: (val) => formatThousandWithPlaces(val) },
    {
      prop: "canUsePayAmt",
      label: "可核销应付",
      width: 140,
      editable: false,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "costProdValUse",
      label: "本次核销产值",
      width: 150,
      editable: false,
      editType: "number",
      min: 0,
      showSummary: true,
      placeholder: "请输入本次核销产值",
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "costPayAmtUse",
      label: "本次核销应付",
      width: 150,
      editable: true,
      editType: "number",
      min: 0,
      showSummary: true,
      placeholder: "请输入本次核销应付",
      formatter: (val) => formatThousandWithPlaces(val),
      editRules: [
        {
          field: "costPayAmtUse",
          required: true,
          message: "请输入核销应付",
        },
        {
          // 本次核销应付必填校验，必须大于0，小于等于当前行的可核销应付金额
          validator: ({ cellValue, row }: any) => {
            // 空值交给 required 提示，避免重复报错
            if (
              cellValue === null ||
              cellValue === undefined ||
              cellValue === ""
            )
              return null;
            const amt = toBig(cellValue);
            if (amt.isNaN()) return new Error("请输入正确的金额");
            if (!amt.gt(0)) return new Error("金额必须大于 0");
            // 可核销应付金额
            const canUsePayAmt = toBig(row.canUsePayAmt ?? 0);
            if (amt.gt(canUsePayAmt)) return new Error("不能大于可核销应付");
            return null;
          },
        },
      ],
    },
    {
      prop: "remark",
      label: "备注",
      minWidth: 180,
      editable: true,
      placeholder: "请输入备注",
    },
    {
      label: "操作",
      width: 120,
      slots: { default: "actions" },
      fixed: "right",
      editable: false,
    },
  ]);
};

// ==================== 扣款事项 ====================
interface DedColumnOptions {
  dedTypeOptions: Ref<any[]>; // 扣款类型
}
// 扣款事项列配置
export const createDedColumns = (options: DedColumnOptions) => {
  const { dedTypeOptions } = options;

  return computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "dedName",
      label: "事项名称",
      editable: true,
      editType: "input",
      minWidth: 300,
      placeholder: "请输入事项名称",
    },
    {
      prop: "dedTypeId",
      label: "调整类型",
      editable: true,
      editType: "select",
      // 自定义键名
      optionLabelField: "dicLabel",
      optionValueField: "id",
      options: dedTypeOptions.value || [],
      width: 200,
      placeholder: "请选择调整类型",
    },
    // {
    //   prop: "dedAmt",
    //   label: "应扣款金额",
    //   editable: true,
    //   editType: "number",
    // },
    {
      prop: "dedThisAmt",
      label: "金额(元)",
      editable: true,
      editType: "number",
      width: 200,
      showSummary: true,
      placeholder: "请输入金额",
      formatter: (val) => formatThousandWithPlaces(val),
    },
    // {
    //   prop: "dedAlreadyAmt",
    //   label: "已扣款金额",
    //   editable: true,
    //   editType: "number",
    // },
    // {
    //   prop: "dedLeaveAmt",
    //   label: "未扣金额",
    //   editable: true,
    //   editType: "number",
    // },
    {
      prop: "dedDesc",
      label: "事项说明",
      editable: true,
      editType: "input",
      minWidth: 300,
      placeholder: "请输入说明",
    },
    {
      label: "操作",
      width: 100,
      slots: { default: "actions" },
      fixed: "right",
      editable: false,
    },
  ]);
};

// ==================== 付款方式 ====================
interface PayWayColumnOptions {
  payWayOptions: Ref<any[]>; // 项目选项（响应式）
}
// 请款明细列配置
export const createPayWayColumns = (options: PayWayColumnOptions) => {
  const { payWayOptions } = options;
  return computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "payDesc",
      label: "摘要",
      editable: true,
      editType: "input",
      minWidth: 200,
      placeholder: "请输入摘要",
      editRules: [
        {
          field: "payDesc",
          required: true,
          message: "请输入摘要",
        },
      ],
    },
    {
      prop: "payWayId",
      label: "付款方式",
      editable: true,
      editType: "select",
      // 自定义键名
      optionLabelField: "dicLabel",
      optionValueField: "id",
      width: 260,
      options: payWayOptions.value,
      placeholder: "请选择付款方式",
    },
    {
      prop: "payAmt",
      label: "付款金额",
      editable: true,
      editType: "number",
      width: 260,
      placeholder: "请输入金额",
      min: 0,
      max: 999999999,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      prop: "dedRoomAmt",
      label: "其中抵房金额",
      editable: true,
      editType: "number",
      // 仅“转账”付款方式可填写抵房金额，否则禁用并清空
      disabled: (row: any) => row.payWayId !== 2066,
      width: 260,
      min: 0,
      max: 999999999,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    {
      label: "操作",
      editable: false,
      slots: { default: "actions" },
      fixed: "right",
      width: 200,
    },
  ]);
};
/** 创建补充事项明细列定义 */
export const createProcessColumns = (): ComputedRef<EditableColumn[]> =>
  computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "srcType",
      label: "事项来源",
      editable: true,
      disabled: true,
      width: 120,
      editType: "select",
      showOverflowTooltip: false,
      optionLabelField: "label",
      optionValueField: "value",
      options: AddProcessSrcEnum || [],
    },
    {
      prop: "processName",
      label: "事项名称",
      editable: true,
      disabled: (row: any) => row.srcType !== 2,
      editType: "input",
      showOverflowTooltip: false,
      width: 350,
    },
    {
      prop: "processAmt",
      label: "事项金额(含税)",
      showSummary: true,
      editable: true,
      disabled: (row: any) => row.srcType !== 2,
      editType: "number",
      showOverflowTooltip: false,
      width: 200,
    },
    {
      prop: "visaApplyDate",
      label: "业务日期",
      editable: true,
      editType: "date",
      disabled: (row: any) => row.srcType !== 2,
      showOverflowTooltip: false,
      width: 120,
    },
    {
      prop: "remark",
      label: "其他说明",
      editable: true,
      editType: "input",
      showOverflowTooltip: false,
    },
    {
      label: "操作",
      width: 100,
      slot: "actions",
      fixed: "right",
    },
  ]);

/** 创建价税明细列定义 */
export const createPriceColumns = (): ComputedRef<EditableColumn[]> =>
  computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60, editable: false },
    {
      prop: "itemName",
      label: "分项名称",
      editable: true,
      editType: "input",
      showOverflowTooltip: false,
      width: 250,
    },
    {
      prop: "itemAmt",
      label: "分项含税总额",
      showSummary: true,
      editable: true,
      editType: "number",
      showOverflowTooltip: false,
      width: 200,
    },
    {
      prop: "itemTaxRate",
      label: "税率(%)",
      showSummary: true,
      editable: true,
      editType: "number",
      showOverflowTooltip: false,
      width: 100,
    },
    {
      prop: "itemExclAmt",
      label: "分项不含税额",
      showSummary: true,
      editable: false,
      editType: "number",
      showOverflowTooltip: false,
      width: 200,
    },
    {
      prop: "itemTaxAmt",
      label: "分项税额",
      showSummary: true,
      editable: false,
      editType: "number",
      showOverflowTooltip: false,
      width: 200,
    },
    {
      prop: "remark",
      label: "备注",
      editable: true,
      editType: "input",
      showOverflowTooltip: false,
    },
    {
      label: "操作",
      width: 100,
      slot: "actions",
      fixed: "right",
    },
  ]);

import { formatPercent, formatThousandWithPlaces } from "@/utils/big-number";

export interface AllocOverviewColumnHandlers {
  /** 单元格点击回调，data 由你们封装表格决定，通常是 row 或 { row, column } */
  onCellClick?: (data: any) => void;
}
// 成本分摊总览列表列配置
export const createAllocOverviewColumns = (
  handlers: AllocOverviewColumnHandlers = {},
): any[] => [
  { type: "index", label: "序号", width: 50, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
  { prop: "projName", label: "项目名称", minWidth: 120, fixed: "left" },
  { prop: "rowTypeName", label: "事项类别", width: 110, fixed: "left" },
  { prop: "itemNo", label: "合同/事项编号", minWidth: 150, fixed: "left" },
  {
    label: "合同/事项基本信息",
    children: [
      //   { prop: "segName", label: "业务板块", width: 90 },
      //   { prop: "projName", label: "项目名称", minWidth: 120 },
      //   { prop: "rowTypeName", label: "事项类别", width: 110 },
      //   { prop: "itemNo", label: "合同/事项编号", minWidth: 150 },
      { prop: "itemName", label: "合同/事项名称", minWidth: 180 },
      { prop: "supName", label: "供应商名称", minWidth: 180 },
      { prop: "proProfName", label: "生产专业", width: 100 },
      { prop: "finaTypeName", label: "合同/事项费用分类", minWidth: 150 },
      {
        prop: "finaTypeOwner",
        label: "合同/事项费用分类归属",
        minWidth: 170,
      },
      { prop: "payMethod", label: "产值确认方式", width: 120 },
      { prop: "companyName", label: "甲方签约公司", minWidth: 180 },
      { prop: "agentName", label: "甲方经办人", width: 110 },
      { prop: "signDate", label: "签订日期", width: 120 },
      {
        prop: "taxRate",
        label: "税率",
        width: 90,
        formatter: (val) => formatPercent(val, false),
      },
      { prop: "needSettle", label: "是否需办结算", width: 120 },
      { prop: "statusName", label: "合同/事项状态", width: 120 },
    ],
  },
  {
    label: "合同基本信息",
    children: [
      {
        prop: "signAmt",
        label: "签约/事项金额",
        minWidth: 120,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "addAmt",
        label: "补充合同金额",
        minWidth: 120,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "changeAmt",
        label: "变更金额",
        minWidth: 110,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "visaAmt",
        label: "签证金额",
        minWidth: 110,
        formatter: (v) => formatThousandWithPlaces(v),
      },
    ],
  },
  {
    label: "履约过程",
    children: [
      {
        prop: "prodAmt",
        label: "产值金额",
        minWidth: 110,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "estAmt",
        label: "系统预估合同金额",
        minWidth: 160,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "settleAmt",
        label: "结算金额",
        minWidth: 110,
        formatter: (v) => formatThousandWithPlaces(v),
      },
    ],
  },
  {
    label: "成本分摊",
    children: [
      { prop: "allocStatusName", label: "分摊状态", width: 100 },
      {
        prop: "needCnt",
        label: "应分摊单数",
        width: 110,
        // clickable: true, // 点击单元格触发 onClick 事件
        // onClick: (data: any) => handlers.onCellClick?.(data),
      },
      {
        prop: "doneCnt",
        label: "已分摊单数",
        width: 110,
      },
      {
        prop: "leaveCnt",
        label: "待分摊单数",
        width: 110,
      },
    ],
  },
  { label: "操作", width: 150, slots: { default: "action" }, fixed: "right" },
];

// 成本分摊明细报表列配置（字段参照总览列配置统一）
export const billDetailColumns: any = [
  { type: "index", label: "序号", width: 50, fixed: "left" },

  /* ===================== 分摊单据 ===================== */
  {
    label: "分摊单据",
    children: [
      { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
      { prop: "projName", label: "项目名称", minWidth: 120, fixed: "left" },
      { prop: "bizTypeName", label: "单据类型", width: 110, fixed: "left" },
      { prop: "billNo", label: "单据编号", minWidth: 160, fixed: "left" },
      { prop: "billTitle", label: "单据标题", minWidth: 200 },
    ],
  },

  /* ===================== 分摊状态 ===================== */
  {
    label: "分摊状态",
    children: [
      { prop: "allocStatusName", label: "分摊状态", width: 100 },
      {
        prop: "costAmt",
        label: "成本金额",
        minWidth: 120,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "allocAmt",
        label: "已分摊金额(含税)",
        minWidth: 130,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      // {
      //   prop: "allocExclAmt",
      //   label: "已分摊金额(不含税)",
      //   minWidth: 140,
      //   formatter: (v) => formatThousandWithPlaces(v),
      // },
      {
        prop: "leaveAmt",
        label: "待分摊金额(含税)",
        minWidth: 130,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      // {
      //   prop: "leaveExclAmt",
      //   label: "待分摊金额(不含税)",
      //   minWidth: 140,
      //   formatter: (v) => formatThousandWithPlaces(v),
      // },
    ],
  },

  /* ============== 单据所属业务合同/事项 ============== */
  {
    label: "单据所属业务合同/事项",
    children: [
      { prop: "itemName", label: "合同/事项名称", minWidth: 180 },
      { prop: "itemNo", label: "合同/事项编号", minWidth: 160 },
      { prop: "supName", label: "供应商名称", minWidth: 180 },
      { prop: "proProfName", label: "生产专业", width: 100 },
      { prop: "finaTypeName", label: "合同/事项费用分类", minWidth: 150 },
      {
        prop: "finaTypeOwner",
        label: "合同/事项费用分类归属",
        minWidth: 170,
      },
      { prop: "payMethod", label: "产值确认方式", width: 120 },
      { prop: "companyName", label: "甲方签约公司", minWidth: 180 },
      { prop: "agentName", label: "甲方经办人", width: 110 },
      { prop: "signDate", label: "签订日期", width: 120 },
      {
        prop: "taxRate",
        label: "税率",
        width: 90,
        formatter: (val) => formatPercent(val, false),
      },
      { prop: "needSettle", label: "是否需办结算", width: 120 },
      { prop: "statusName", label: "合同/事项状态", width: 120 },
    ],
  },

  { label: "操作", width: 100, slots: { default: "action" }, fixed: "right" },
];

export const conAllocColumns: any = [
  { type: "checkbox", width: 50 },
  { type: "index", label: "序号", width: 50 },
  { prop: "bizTypeName", label: "单据类型", width: 110 },
  { prop: "billNo", label: "单据编号", minWidth: 160 },
  { prop: "billTitle", label: "单据标题", minWidth: 180 },
  { prop: "allocStatusName", label: "分摊状态", width: 100 },
  {
    prop: "costAmt",
    label: "应分摊金额",
    minWidth: 120,
    formatter: (v) => formatThousandWithPlaces(v),
  },
  {
    prop: "allocatedAmt",
    label: "已分摊金额",
    minWidth: 120,
    formatter: (v) => formatThousandWithPlaces(v),
  },
  {
    prop: "waitAllocAmt",
    label: "待分摊金额",
    minWidth: 120,
    formatter: (v) => formatThousandWithPlaces(v),
  },
];

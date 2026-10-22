import { formatThousandWithPlaces } from "@/utils/big-number";

export interface AllocOverviewColumnHandlers {
  /** 单元格点击回调，data 由你们封装表格决定，通常是 row 或 { row, column } */
  onCellClick?: (data: any) => void;
}

export const createAllocOverviewColumns = (
  handlers: AllocOverviewColumnHandlers = {},
): any[] => [
    { type: "index", label: "序号", width: 50, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目名称", minWidth: 120, fixed: "left" },
    { prop: "itemTypeName", label: "事项类别", width: 110, fixed: "left" },
    { prop: "contractNo", label: "合同/事项编号", minWidth: 150, fixed: "left" },
  {
    label: "合同/事项基本信息",
    children: [
    //   { prop: "segName", label: "业务板块", width: 90 },
    //   { prop: "projName", label: "项目名称", minWidth: 120 },
    //   { prop: "itemTypeName", label: "事项类别", width: 110 },
    //   { prop: "contractNo", label: "合同/事项编号", minWidth: 150 },
      { prop: "contractName", label: "合同/事项名称", minWidth: 180 },
      { prop: "supplierName", label: "供应商名称", minWidth: 180 },
      { prop: "prodName", label: "生产专业", width: 100 },
      { prop: "feeTypeName", label: "合同/事项费用分类", minWidth: 150 },
      {
        prop: "feeTypeBelongName",
        label: "合同/事项费用分类归属",
        minWidth: 170,
      },
      { prop: "outputConfirmTypeName", label: "产值确认方式", width: 120 },
      { prop: "signCompanyName", label: "甲方签约公司", minWidth: 180 },
      { prop: "agentName", label: "甲方经办人", width: 110 },
      { prop: "signDate", label: "签订日期", width: 120 },
      { prop: "taxRate", label: "税率", width: 90 },
      { prop: "needSettlement", label: "是否需办结算", width: 120 },
      { prop: "status", label: "合同状态", width: 100 },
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
        prop: "supplementAmt",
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
        prop: "outputAmt",
        label: "产值金额",
        minWidth: 110,
        formatter: (v) => formatThousandWithPlaces(v),
      },
      {
        prop: "sysEstimateAmt",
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
      { prop: "allocStatus", label: "分摊状态", width: 100 },
      {
        prop: "shouldAllocCount",
        label: "应分摊单数",
        width: 110,
        clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data: any) => handlers.onCellClick?.(data),
      },
      {
        prop: "allocatedCount",
        label: "已分摊单数",
        width: 110,
        clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data: any) => handlers.onCellClick?.(data),
      },
      {
        prop: "waitAllocCount",
        label: "待分摊单数",
        width: 110,
        clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data: any) => handlers.onCellClick?.(data),
      },
    ],
  },
  { label: "操作", width: 100, slots: { default: "action" }, fixed: "right" },
];

export const billDetailColumns: any = [
  { type: "index", label: "序号", width: 50 },

  /* ===================== 分摊单据 ===================== */
  {
    label: "分摊单据",
    children: [
      { prop: "segName", label: "业务板块", width: 90 },
      { prop: "projName", label: "项目名称", minWidth: 120 },
      { prop: "billTypeName", label: "单据类型", width: 110 },
      { prop: "billNo", label: "单据编号", minWidth: 160 },
      { prop: "billTitle", label: "单据标题", minWidth: 200 },
    ],
  },

  /* ===================== 分摊状态 ===================== */
  {
    label: "分摊状态",
    children: [
      { prop: "allocStatus", label: "分摊状态", width: 100 },
      {
        prop: "costAmt",
        label: "成本金额",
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
    ],
  },

  /* ============== 单据所属业务合同/事项 ============== */
  {
    label: "单据所属业务合同/事项",
    children: [
      { prop: "contractName", label: "合同/事项名称", minWidth: 180 },
      { prop: "contractNo", label: "合同/事项编号", minWidth: 160 },
      { prop: "supplierName", label: "供应商名称", minWidth: 180 },
      { prop: "prodName", label: "生产专业", width: 100 },
      { prop: "feeTypeName", label: "合同/事项费用分类", minWidth: 150 },
      { prop: "feeTypeBelongName", label: "合同分类归属", minWidth: 150 },
      { prop: "outputConfirmTypeName", label: "产值确认方式", width: 120 },
      { prop: "signCompanyName", label: "甲方签约公司", minWidth: 180 },
      { prop: "agentName", label: "甲方经办人", width: 110 },
      { prop: "signDate", label: "签订日期", width: 120 },
      { prop: "taxRate", label: "税率", width: 90 },
      { prop: "needSettlement", label: "是否需办结算", width: 120 },
      { prop: "status", label: "合同状态", width: 100 },
    ],
  },

  { label: "操作", width: 100, slots: { default: "action" }, fixed: "right" },
];

export const conAllocColumns: any = [
  { type: "checkbox", width: 50 },
  { type: "index", label: "序号", width: 50 },
  { prop: "billTypeName", label: "单据类型", width: 110 },
  { prop: "billNo", label: "单据编号", minWidth: 160 },
  { prop: "billTitle", label: "单据标题", minWidth: 180 },
  { prop: "allocStatus", label: "分摊状态", width: 100 },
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

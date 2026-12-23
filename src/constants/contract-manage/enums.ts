/**
 * 合同管理模块 常量定义
 */
/** 合同类型 */
export const ConPropertyEnum = [
  { value: 1, label: "普通合同" },
  { value: 2, label: "战略合同" },
  { value: 3, label: "战略执行" },
] as const;

/** 签约状态 */
export const SignStatusEnum = [
  { value: 0, label: "未签约", type: "info" },
  { value: 1, label: "已签约", type: "success" },
] as const;

/** 兑现状态 */
export const DedUsedStatusEnum = [
  { value: 0, label: "未兑现", type: "info" },
  { value: 1, label: "部分兑现", type: "primary" },
  { value: 2, label: "全部兑现", type: "success" },
] as const;

/** 计价方式 */
export const PriceTypeEnum = [
  { value: 1, label: "总价包干" },
  { value: 2, label: "暂定总价" },
  { value: 3, label: "单价合同" },
] as const;

/** 合同状态 */
export const ConStatusEnum = [
  { value: 0, label: "草稿" },
  { value: 10, label: "审批中" },
  { value: 40, label: "已审批" },
  { value: 60, label: "已结算" },
  { value: 80, label: "已作废" },
] as const;

/** 管理类型 */
export const ManageTypeEnum = [
  { value: 1, label: "内部" },
  { value: 2, label: "外部" },
] as const;

/** 请款类型 */
export const ReqTypeEnum = [
  { value: 0, label: "请款" },
  { value: 1, label: "来票冲账" },
] as const;

/** 付款方式 */
export const PayTypeEnum = [
  { value: 1, label: "按进度确认" },
  { value: 2, label: "按材料到货确认" },
  // { value: 3, label: "按节点确认" },
] as const;

/** 印章类型 */
export const SealTypesEnum = [
  { value: "公章", label: "公章" },
  { value: "法人章", label: "法人章" },
  { value: "合同专用章", label: "合同专用章" },
  { value: "财务专用章", label: "财务专用章" },
] as const;

/** 附件来源 */
export const FileSourceEnum = [
  { value: 0, label: "审批流程" },
  { value: 1, label: "手工上传" },
] as const;

/** 合同类型 */
export const AnnexConTypeEnum = [
  { value: "CON", label: "主合同" },
  { value: "ADD", label: "补充合同" },
] as const;
/** 合同附件类型 */
export const AnnexTypeEnum = [
  { value: 0, label: "电子文档" },
  { value: 1, label: "签署文件" },
  { value: 2, label: "结算文件" },
] as const;

/** 补充合同类型 */
export const AddTypeEnum = [
  { value: 1, label: "变更转补充" },
  { value: 2, label: "普通补充合同" },
] as const;

/** 补充合同事项明细来源类型 */
export const AddProcessSrcEnum = [
  { value: 0, label: "签证" },
  { value: 1, label: "变更" },
  { value: 2, label: "手工新增" },
];

/** 签证类型 */
export const VisaTypeEnum = [
  { value: 1, label: "签证" },
  { value: 2, label: "反签证" },
] as const;

/** 变更类型 */
export const ChangeTypeEnum = [
  { value: 0, label: "工程指令", type: "success" },
  { value: 1, label: "设计变更", type: "info" },
] as const;

/** 扣款类型选项 */
export const dedTypeEnum = [
  { value: 1, label: "质量扣款" },
  { value: 2, label: "工期延误" },
  { value: 3, label: "安全违规" },
  { value: 4, label: "质量奖励" },
  { value: 5, label: "提前竣工奖励" },
  { value: 6, label: "其他扣款" },
] as const;

/** 成本分摊-业务类型选项 */
export const bizTypeEnum = [
  { label: "合同", value: "CON_MAIN" },
  { label: "补充合同", value: "CON_ADD" },
  { label: "合同变更", value: "CON_BG" },
  { label: "合同签证", value: "CON_QZ" },
  { label: "合同产值", value: "CON_PROD" },
  { label: "合同预结算", value: "CON_PRE_SETTLE" },
  { label: "合同结算", value: "CON_SETTLE" },
  { label: "合同支付", value: "CON_PAY" },
  { label: "非合同立项", value: "NCON_PROC" },
  { label: "非合同请款", value: "NCON_CST" },
  { label: "费用报销", value: "NCON_FEE" },
];

/** 合同-成本分摊类型 */
export const CON_BIZ_TYPES = [
  "CON_MAIN",
  "CON_ADD",
  "CON_BG",
  "CON_QZ",
  "CON_PROD",
  "CON_SETTLE",
];
/** 非合同-成本分摊类业务类型 */
export const NCON_BIZ_TYPES = ["NCON_PROC", "NCON_CST"];

/** 分摊状态选项 */
export const allocStatusEnum = [
  { label: "未分摊", value: 0, type: "info" },
  { label: "已分摊", value: 1, type: "success" },
  { label: "部分分摊", value: 2, type: "warning" },
];

/** 分摊预警选项 */
export const allocWarnEnum = [
  { label: "红色预警", value: 0, type: "danger", color: "#FF0000" },
  { label: "黄色预警", value: 1, type: "warning", color: "#E6A23C" },
  { label: "绿色预警", value: 2, type: "success", color: "#67C23A" },
];

/**
 * 合同管理 单据审批状态 枚举
 */
export const conBillStatusEnum = [
  { value: 0, label: "草稿", type: "info" }, // 待处理 - 灰色
  { value: 10, label: "审批中", type: "primary" }, // 进行中 - 蓝色
  { value: 40, label: "已审批", type: "success" }, // 已完成 - 绿色
  { value: 60, label: "已结算", type: "success" }, // 已结算 - 绿色
  { value: 80, label: "作废", type: "warning" }, // 异常 - 橙色
  { value: 99, label: "其他", type: "info" }, // 其他 - 灰色
];

/** 发票登记 发票状态 枚举 */
export const invoiceStatusEnum = [
  { value: 0, label: "待查验", type: "warning" }, // 警告色 - 需要用户操作
  { value: 1, label: "合格发票", type: "success" }, // 绿色 - 通过
  { value: 2, label: "待人工审核", type: "primary" }, // 蓝色 - 需要人工介入
  { value: 3, label: "人工通过", type: "success" }, // 绿色 - 通过
  { value: 4, label: "人工拒绝", type: "danger" }, // 红色 - 拒绝
];
/** 发票类型 枚举 */
export const invoiceTypesEnum = [
  { value: "01", label: "增值税专用发票" },
  { value: "03", label: "机动车销售统一发票" },
  { value: "04", label: "增值税普通发票" },
  { value: "10", label: "增值税电子普通发票" },
  { value: "11", label: "增值税普通发票（卷票）" },
  { value: "14", label: "增值税电子普通发票（通行费）" },
  { value: "15", label: "二手车销售统一发票" },
  { value: "20", label: "增值税电子专用发票" },
  { value: "31", label: "电子发票（增值税专用发票）" },
  { value: "32", label: "电子发票（普通发票）" },
  { value: "51", label: "电子发票（铁路电子客票）" },
  { value: "59", label: "电子发票（通行费发票）" },
  { value: "61", label: "电子发票（航空运输电子客票行程单）" },
  { value: "其他", label: "未知发票" },
];
/** 结算类型 */
export const settleTypeEnum = [
  { value: 0, label: "分段结算" },
  { value: 1, label: "全部结算" },
];
/** 事项类别 */
export const businessTypeEnum = [
  { value: "CON", label: "合同类" },
  { value: "NCON_PROC", label: "立项类" },
];
/** 冲销类型 */
export const offsetTypeEnum = [
  { value: 0, label: "请款及付款冲销" },
  { value: 1, label: "请款冲销" },
  { value: 2, label: "付款冲销" },
];
/** 请款冲销-类型 */
export const payOffsetTypeEnum = [
  { value: "CON_PAY", label: "合同请款冲销" },
  { value: "NCON_CST", label: "非合同请款冲销" },
  { value: "NCON_FEE", label: "费用报销冲销" },
];

/** 成本管理-全部业务类型枚举 */
export const allBizTypeEnum = [
  // ---------- 合同类 ----------
  { label: "合同", value: "CON_MAIN" },
  { label: "补充合同", value: "CON_ADD" },
  { label: "合同变更", value: "CON_BG" },
  { label: "合同签证", value: "CON_QZ" },
  { label: "合同产值", value: "CON_PROD" },
  { label: "合同预结算", value: "CON_PRE_SETTLE" },
  { label: "合同结算", value: "CON_SETTLE" },
  { label: "合同支付", value: "CON_PAY" },
  { label: "合同特殊事项", value: "CON_TSSX" },
  { label: "合同工程核价", value: "CON_GCHJ" },
  { label: "合同奖罚", value: "CON_DED" },
  { label: "合同作废", value: "CON_VOID" },
  { label: "履约保证金收取", value: "CON_LV_RECV" },
  { label: "履约保证金退还", value: "CON_LV_REFU" },
  // ---------- 非合同类 ----------
  { label: "非合同立项", value: "NCON_PROC" },
  { label: "非合同请款", value: "NCON_CST" },
  { label: "费用报销", value: "NCON_FEE" },
  // ---------- 支付类 ----------
  { label: "请款冲销", value: "PAY_OFFSET" },
  // ---------- 招投标类 ----------
  { label: "招标事项", value: "ZB_TND" },
  { label: "招标需求", value: "ZB_XQ" },
  { label: "招标计划", value: "ZB_JH" },
  { label: "招标参考", value: "ZB_CK" },
  { label: "定标审批", value: "ZB_DB" },
  { label: "招标保证金", value: "ZB_BZJ" },
  { label: "招标保证金退还", value: "ZB_BZJTH" },
  // ---------- 供应商类 ----------
  { label: "供应商入库", value: "SUP_RK" },
  // ---------- 目标成本类 ----------
  { label: "目标成本版本", value: "CST_COST_M" },
];

// 辅助函数：根据value获取label
export const getLabel = <T extends { value: number | string; label: string }>(
  list: readonly T[],
  value: number | string,
) => {
  return list.find((item) => item.value == value)?.label || "";
};

// ============================================================
// 业务常量（款项类型，需与合同台账 payTypeId 保持一致）
// ============================================================
export const ADVANCE_PAY_TYPE = 2061; // 预付款
export const PROGRESS_PAY_TYPE = 2062; // 进度款
export const ACCEPT_PAY_TYPE = 2063; // 验收款
export const SETTLE_PAY_TYPE = 2064; // 结算款
export const WARRANTY_PAY_TYPE = 2065; // 质保金

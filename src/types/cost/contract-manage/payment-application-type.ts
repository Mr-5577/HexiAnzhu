// ==================== 付款申请 类型定义 ====================

// 基础实体类型（包含通用字段）
interface BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 删除标识：false-未删除，true-已删除 */
  isDel?: boolean;
  /** 创建人ID */
  createId?: number;
  /** 创建时间 */
  createDate?: string;
  /** 更新人ID */
  operId?: number;
  /** 更新时间 */
  operDate?: string;
}
/** 合同支付列表查询参数 */
export interface ConPayListQueryParam {
  /** 合同ID，为空时按数据权限跨合同查全部 */
  conId?: number;
  /** 单据状态单选（null 不过滤；statusList 非空时以多选为准） */
  status?: number;
  /** 单据状态多选（0=草稿/10=审批中/40=已审批/80=作废/99=其他） */
  statusList?: number[];
  /** 单据标题模糊匹配 */
  bizTitle?: string;
  /** 付款单号（h_con_bill.biz_no）模糊匹配 */
  bizNo?: string;
  /** 合同名称模糊筛选 */
  conName?: string;
  /** 合同编号模糊筛选 */
  conSysNo?: string;
  /** 供应商ID筛选 */
  supId?: number;
  /** 供应商名称模糊筛选 */
  supName?: string;
  /** 项目ID单选筛选 */
  projId?: number;
  /** 项目ID多选筛选（与 projId 同为 h_con_main.proj_id 维度） */
  projIdList?: number[];
  /** 业务板块ID多选筛选（h_con_main.seg_id） */
  segIdList?: number[];
  /** 合同分类ID多选筛选（允许父级：选父级命中其全部子孙分类；受合同分类数据权限收窄） */
  conTypeIdList?: number[];
  /** 请款类型单选（0=请款、1=来票冲账） */
  reqType?: number;
  /** 归属月份区间起（含），belong_month 为 date 列，不加一天 */
  belongMonthStart?: string;
  /** 归属月份区间止（含） */
  belongMonthEnd?: string;
  /** 创建日期区间起（含，h_con_payment.create_date） */
  createDateStart?: string;
  /** 创建日期区间止（含当天，查询时加一天） */
  createDateEnd?: string;
  /** 综合模糊关键词：标题/请款说明/付款单号/合同编号/合同名称/供应商名称/创建人，任一命中即返回 */
  keyWord?: string;
  /** 是否导出 Excel（true 时写出文件流、不返回 JSON，导出范围不受分页限制） */
  isExport?: boolean;
  /** 页码（与 pageSize 同时 >0 时返回分页对象，否则返回原始数组） */
  pageNum?: number;
  /** 每页条数（与 pageNum 同时 >0 时返回分页对象） */
  pageSize?: number;
}

// 扣款事项明细
export interface HConDedUsed extends BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 单据ID */
  conBillId?: number;
  /** 扣款事项ID */
  dedId?: number;
  /** 扣款事项 */
  dedName?: string;
  /** 应扣款金额 */
  dedAmt?: number;
  /** 扣款类型，数据字典 */
  dedTypeId?: number;
  /** 本次扣款金额 */
  dedThisAmt?: number;
  /** 已扣款金额 */
  dedAlreadyAmt?: number;
  /** 未扣款金额 */
  dedLeaveAmt?: number;
  /** 扣款说明 */
  dedDesc?: string;
}

// 发票冲账明细（对应后端 HConPaymentInvcSplit，来票冲账时对上传发票总金额的分摊明细）
// 非合同支付用 HNconPaymentInvcSplit，结构相同但单据ID字段为 nconBillId
export interface HConPaymentInvcSplit extends BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 单据ID（h_con_bill.id） */
  conBillId?: number;
  /** 拆分摘要 */
  splitDesc?: string;
  /** 拆分金额 */
  splitAmt?: number;
}

// 发票主表
export interface HConBillInvoiceM extends BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 单据ID */
  conBillId?: number;
  /** 发票号 */
  invNo?: string;
  /** 开票日期 */
  invDate?: string;
  /** 发票总金额 */
  totalAmt?: number;
  /** 不含税金额 */
  notTaxAmt?: number;
  /** 税额 */
  taxAmt?: number;
  /** 发票类型 */
  invType?: string;
  /** 附件ID */
  annexId?: number;
  /** 识别状态（0=未识别 1=识别成功 2=识别失败） */
  recogStatus?: number;
  /** 发票明细 */
  detailList?: HConBillInvoiceD[];
}

// 发票子表（发票明细）
export interface HConBillInvoiceD extends BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 主表ID */
  invMid?: number;
  /** 项目名称 */
  itemName?: string;
  /** 规格 */
  size?: string;
  /** 单位 */
  unit?: string;
  /** 数量 */
  num?: number;
  /** 单价 */
  price?: number;
  /** 金额 */
  totalAmt?: number;
  /** 税率 */
  taxRate?: number;
  /** 税额 */
  taxAmt?: number;
}


// 付款申请主表
export interface HConPayment extends BaseEntity {
  /** 主键，自增 */
  id?: number;
  /** 单据ID */
  conBillId?: number;
  /** 合同签约金额 */
  signAmt?: number;
  /** 补充合同金额 */
  addAmt?: number;
  /** 累计变更签证 */
  sumChangeAmt?: number;
  /** 预结算合同金额 */
  preSettleAmt?: number;
  /** 累计产值 */
  sumProdVal?: number;
  /** 累计应付 */
  sumPayAmt?: number;
  /** 累计请款 */
  sumAppyAmt?: number;
  /** 累计实付 */
  sumPaidAmt?: number;
  /** 累计欠款 */
  sumOwedAmt?: number;
  /** 应付占产值比 */
  payOutRate?: number;
  /** 实付占应付比 */
  paidPayRate?: number;
  /** 实付占产值比 */
  paidOutRate?: number;
  /** 付款类型：0=请款、1=来票冲账 */
  reqType?: number;
  /** 付款规则：0-正常请款 1-来票冲账 */
  payRule?: number;
  /** 剩余应付金额 */
  leavePayAmt?: number;
  /** 请款总金额 */
  reqAmt?: number;
  /** 转履约保证金金额 */
  perfBondAmt?: number;
  /** 奖罚总金额（扣款） */
  changeAmt?: number;
  /** 实际请款金额 */
  factReqAmt?: number;
  /** 请款说明 */
  reqDesc?: string;
  /** 应收发票金额 */
  invRecAmt?: number;
  /** 已收发票 */
  invRcvdAmt?: number;
  /** 欠票金额 */
  invOweAmt?: number;
  /** 是否修改收款账号：0=否 1=是 */
  isModifyAcc?: number;
  /** 收款开户行 */
  bankName?: string;
  /** 收款账户名 */
  accountName?: string;
  /** 收款账号 */
  bankAccount?: string;
  /** 收款账号修改申请凭证附件 */
  modifyAccAnnex?: number;
}

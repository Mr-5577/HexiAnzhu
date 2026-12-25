// ==================== 产值申报 类型定义 ====================

/**
 * 通用基础类型
 */
export interface BaseEntity {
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
/**
 * 产值申报列表 查询参数
 */
export interface ConProdValQueryParam {
  /** 合同ID，为空时按数据权限跨合同查全部 */
  conId?: number;
  /** 单据状态单选（null 不过滤；statusList 非空时以多选为准） */
  status?: number;
  /** 单据状态多选（0=草稿/10=审批中/40=已审批/80=作废/99=其他） */
  statusList?: number[];
  /** 产值期间单值（兼容旧前端，等价于区间 start=end） */
  prodValPeriod?: string;
  /** 产值期间（申报期间）区间起（含） */
  prodValPeriodStart?: string;
  /** 产值期间（申报期间）区间止（含） */
  prodValPeriodEnd?: string;
  /** 单据标题模糊匹配 */
  bizTitle?: string;
  /** 产值单号（h_con_bill.biz_no）模糊匹配 */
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
  /** 创建日期区间起（含，h_con_bill_prod_val.create_date） */
  createDateStart?: string;
  /** 创建日期区间止（含当天，查询时加一天） */
  createDateEnd?: string;
  /** 综合模糊关键词：标题/产值单号/合同编号/合同名称/供应商名称/创建人，任一命中即返回 */
  keyWord?: string;
  /** 是否导出 Excel（true 时写出文件流、不返回 JSON，导出范围不受分页限制） */
  isExport?: boolean;
  /** 页码（与 pageSize 同时 >0 时返回分页对象，否则返回原始数组） */
  pageNum?: number;
  /** 每页条数（与 pageNum 同时 >0 时返回分页对象） */
  pageSize?: number;
}
/**
 * 产值申报 信息
 * @description 对应数据库表 h_con_prod_val
 */
export interface ContractProdVal extends BaseEntity {
  /** 主键ID */
  id?: number;
  /** 单据ID */
  conBillId: number;
  /** 状态：0-草稿，5-审批中，10-已审批，30-已作废 */
  status: number;
  /** 合同签约金额 */
  signAmt: number;
  /** 补充合同金额 */
  addAmt: number;
  /** 累计变更签证 */
  sumChangeAmt: number;
  /** 预结算合同金额 */
  preSettleAmt: number;
  /** 累计产值 */
  sumProdVal: number;
  /** 累计应付 */
  sumPayAmt: number;
  /** 累计请款 */
  sumAppyAmt: number;
  /** 累计实付 */
  sumPaidAmt: number;
  /** 累计欠款 */
  sumOwedAmt: number;
  /** 合同ID */
  conId: number;
  /** 合同分类ID */
  conTypeId: number;
  /** 应付方法：1-按进度支付，2-按材料到货支付，3-按节点支付 */
  payMethod: number;
  /** 款项类型ID */
  payTypeId: number;
  /** 应付比例 */
  payRate: number;
  /** 是否强控：0-否，1-是 */
  isCtrl: number;
  /** 支付周期(月) */
  payIntvl: number;
  /** 本次申报产值金额 */
  applyProdVal: number;
  /** 本次申报应付金额 */
  applyPayAmt: number;
  /** 申报说明 */
  applyDesc: string;
  /** 成本复核产值金额 */
  costProdVal: number;
  /** 成本复核应付金额 */
  costPayAmt: number;
  /** 截止总产值 */
  totalProdVal: number;
  /** 截止总应付 */
  totalPayVal: number;
}

/**
 * 支付比例 信息
 * @description 对应数据库表 h_con_bill_payrate
 */
export interface ContractBillPayRate extends BaseEntity {
  /** 主键 */
  uuid?: string;
  /** 主键 */
  id?: number;
  /** 单据ID */
  conBillId: number;
  /** 支付比例ID */
  payRateId?: number;
  /** 数据字典，款项类型ID */
  payTypeId?: number;
  /** 应付比例 */
  payRate?: number;
  /** 是否强控：false-否，true-是，强控时应付=产值*比例，非强控应付可修改 */
  isCtrl?: boolean;
  /** 支付周期（月） */
  payIntvl?: number;
  /** 本次申请产值金额 */
  prodVal?: number;
  /** 本次申报应付金额 */
  payAmt?: number;
  /** 施工期间 */
  buildPeriod?: string;
  /** 产值期间 */
  prodValPeriod?: string;
  /** 计划付款日期 */
  payDate?: string;
  /** 成本复核产值金额 */
  costProdVal?: number;
  /** 成本复核应付金额 */
  costPayAmt?: number;
}

/** 材料合同产值表 */
export interface ContractBillMaterial extends BaseEntity {
  /** 主键 */
  uuid?: string;
  /** 主键 */
  id?: number;
  /** 单据ID */
  conBillId: number;
  /** 材料产值ID */
  mtId?: number;
  /** 材料名称 */
  mtName?: string;
  /** 说明（手工新增模式） */
  remark?: string;
  /** 材料规格 */
  mtModel?: string;
  /** 品牌 */
  mtBrand?: string;
  /** 接收数量 */
  recvNum?: number;
  /** 计量单位 */
  mtUnit?: string;
  /** 接收单号 */
  recvBillNo?: string;
  /** 接收价格 */
  recvPrice?: number;
  /** 罚款 */
  fineAmt?: number;
  /** 产值总金额 */
  prodVal?: number;
  /** 应付比例 */
  payRate?: number;
  /** 本次申报应付金额 */
  payAmt?: number;
  /** 施工期间 */
  buildPeriod?: string;
  /** 产值期间 */
  prodValPeriod?: string;
  /** 计划付款期间 */
  payDate?: string;
  /** 成本复核产值金额 */
  costProdVal?: number;
  /** 成本复核应付金额 */
  costPayAmt?: number;
}

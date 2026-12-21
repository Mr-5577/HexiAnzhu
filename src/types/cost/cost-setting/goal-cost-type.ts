// ==================== 目标成本类型定义 ====================

/**
 * 目标成本版本主表 (h_cst_project_cost_m)
 */
export interface HCstProjectCostM {
  /** 主键，自增 */
  id: number;
  /** 业务板块ID（业务板块表外键） */
  segId: number;
  /** 业务板块名称（列表展示用） */
  segName?: string;
  /** 审批状态：0-草稿，10-审批中，40-已审批，80-作废，99-其他 */
  status?: number;
  /** 项目ID */
  projId: number;
  areaProjId?: number;
  /** 版本号 */
  versionNo: string;
  /** 版本类型：投资版/考核版/执行版 */
  versionType: string;
  /** 面积版本 */
  areaVerMId?: number;
  /** 目标成本总额(含税) */
  costAmt: number;
  /** 目标成本总额(不含税) */
  costExclAmt: number;
  /** 动态成本总额(含税) */
  costDynAmt?: number;
  /** 动态成本总额(不含税) */
  costDynExclAmt?: number;
  /** 审批流程ID */
  flowId?: string;
  /** 主数据面积版本ID */
  areaVerMid?: number;
  /** 是否当前使用版本 */
  isEnabled: boolean;
  /** 备注 */
  remark?: string;
  bizTitle?: string;
  /** 创建人ID */
  createId: number;
  /** 创建人名称（前端关联展示用） */
  createName?: string;
  /** 创建时间 */
  createDate: string;
  /** 更新人ID */
  operId?: number;
  /** 更新人名称（前端关联展示用） */
  operName?: string;
  /** 更新时间 */
  operDate?: string;
  /** 删除标识 */
  isDel: boolean;
}

/**
 * 新增/修改 目标成本版本请求参数
 */
export interface HCstProjectCostMAddEditParams {
  /** 主键ID */
  id?: number;
  /** 业务板块ID */
  segId: number;
  /** 项目ID */
  projId: number;
  /** 版本号 */
  versionNo?: string;
  /** 版本类型 */
  versionType: string;
  /** 目标成本总额(含税) */
  costAmt: number;
  /** 目标成本总额(不含税) */
  costExclAmt: number;
  /** 动态成本总额(含税) */
  costDynAmt: number;
  /** 动态成本总额(不含税) */
  costDynExclAmt: number;
  /** 审批流程ID */
  flowId?: string;
  /** 主数据面积版本ID */
  areaVerMid: number;
  /** 是否当前使用版本 */
  isEnabled: boolean;
  /** 备注 */
  remark?: string;
  bizTitle?: string;
}

/**
 * 查询目标成本版本请求参数
 */
export interface HCstProjectCostMQueryParams {
  /** 主键ID */
  id?: number;
  /** 业务板块ID */
  segId?: number;
  /** 项目ID */
  projId?: number;
  /** 版本号（模糊查询） */
  versionNo?: string;
  /** 版本类型 */
  versionType?: string;
  /** 是否当前使用版本 */
  isEnabled?: boolean;
}

// ==================== 目标成本明细表 ====================

/**
 * 新增/修改目标成本明细请求参数
 */
export interface HCstProjectCostDAddEditParams {
  /** 主键ID */
  id?: number;
  /** 目标成本ID */
  costMid?: number;
  /** 科目ID */
  subId?: number;
  /** 科目名称 */
  subName?: string;
  /** 业态ID */
  prodId?: number;
  /** 业态名称 */
  prodName?: string;
  /** 业务归属ID */
  busiSegId?: number;
  /** 业务归属名称 */
  busiSegName?: string;
  segName?: string;
  /** 目标成本总额(含税) */
  costAmt?: number;
  /** 目标成本总额(不含税) */
  costExclAmt?: number;
  /** 动态成本总额(含税) */
  costDynAmt?: number;
  /** 动态成本总额(不含税) */
  costDynExclAmt?: number;
  /** 分摊规则 */
  allocRule?: string;
  /** 分摊规则名称 */
  allocRuleName?: string;
}

/**
 * 查询目标成本明细请求参数
 */
export interface HCstProjectCostDQueryParams {
  /** 主键ID */
  id?: number;
  /** 目标成本ID */
  costMid?: number;
  /** 项目ID */
  projId?: number;
  /** 科目ID */
  subId?: number;
  /** 业态ID */
  prodId?: number;
}

// ==================== 枚举定义 ====================

/**
 * 分摊状态枚举 (对应 allocStatus)
 */
export enum AllocStatusEnum {
  /** 未分摊 */
  NOT_ALLOCATED = 0,
  /** 已分摊 */
  ALLOCATED = 1,
  /** 分摊中 */
  ALLOCATING = 2,
}

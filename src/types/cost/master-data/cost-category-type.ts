// ==================== 基础成本科目类型定义 ====================

/**
 * 基础成本科目信息
 */
export interface CostCategoryBase {
  /** 主键，自增 */
  id: number;
  /** 父级ID */
  pid: number;
  /** 成本科目编号 */
  subCode: string;
  /** 科目ID */
  subId?: string;
  /** 成本科目名称 */
  subName: string;
  /** 成本科目层级 */
  subLevel: number;
  /** 控制模式 */
  ctrlMode: number;
  /** 成本科目说明 */
  remark: string | null;
  /** 是否启用：false-禁用，true-启用 */
  isEnabled: boolean;
  /** 分摊规则 */
  allocRule: number;
  /** 业务归属 */
  segId?: number;
  /** 财务科目 */
  finaSubId?: number;
  /** 创建人 */
  createId: number;
  /** 创建时间 */
  createDate: string;
  /** 更新人 */
  operId: number | null;
  /** 更新时间 */
  operDate: string | null;
  /** 删除标识：false-未删除，true-已删除 */
  isDel: boolean;
  [key: string]: any;
}

/**
 * 基础成本科目树形节点
 */
export interface CostCategoryBaseNode extends CostCategoryBase {
  /** 子节点列表 */
  children?: CostCategoryBaseNode[];
}

/**
 * 新增/修改基础成本科目请求参数
 */
export interface CostCategoryBaseSaveParams {
  /** 主键ID（修改时必传） */
  id?: number;
  /** 父级ID */
  pid: number;
  /** 编号 */
  subCode: string;
  /** 科目ID */
  subId?: number;
  /** 名称 */
  subName: string;
  /** 控制模式 */
  ctrlMode: number;
  /** 层级 */
  subLevel: number;
  /** 说明 */
  remark?: string;
  /** 是否启用 */
  isEnabled?: boolean;
  /** 排序号 */
  sort?: number;
  /** 分摊规则 */
  allocRule: number;
  /** 业务归属 */
  segId?: number;
  /** 财务科目 */
  finaSubId?: number;
  [Key: string]: any;
}

/**
 * 查询基础成本科目请求参数
 */
export interface CostCategoryBaseQueryParams {
  /** 名称（模糊查询） */
  subName?: string;
  /** 编号（模糊查询） */
  subCode?: string;
}

// ==================== 项目成本科目类型定义 ====================

/**
 * 新增/修改项目成本科目请求参数
 */
export interface CostCategoryProjSaveParams {
  /** 项目ID */
  projId: number;
  /** 基础成本科目ID */
  subId: number;
  /** 业务板块ID（新增时取基准科目默认值） */
  segId?: number;
  /** 分摊规则（新增时取基准科目默认值） */
  allocRule?: string;
  /** 财务科目ID（按板块切分，新增时取基准科目默认值，0/null=未映射） */
  finaSubId?: number;
  /** 说明 */
  remark?: string;
}

/**
 * 查询项目成本科目请求参数
 */
export interface CostCategoryProjQueryParams {
  /** 项目ID */
  projId: number;
  /** 是否包含产品类型详情 */
  withDetail?: boolean;
  buildTree?: boolean;
  /** 业务板块ID */
  segId?: number;
}

/**
 * 更新项目成本科目
 */
export interface CostCategoryProjUpdateParams {
  /** 主键，自增 */
  id?: string | number | undefined;
  /** 项目ID */
  projId: number;
  /** 科目ID */
  subId: string | number;
  /** 所属业务板块 */
  segId: number;
  /** 分摊规则 */
  allocRule: string | undefined;
  /** 财务科目ID） */
  finaSubId: number | undefined;
  /** 备注 */
  remark: string | undefined;
  /** 创建人 */
  createId?: number | undefined;
  /** 创建时间 */
  createDate?: string | undefined;
  /** 更新人 */
  operId?: number | undefined;
  /** 更新时间 */
  operDate?: string | undefined;
  /** 删除标识：0-未删除，1-已删除 */
  isDel?: number | undefined;
  [key: string]: any;
}

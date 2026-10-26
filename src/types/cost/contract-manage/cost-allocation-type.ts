// =========================== 成本分摊模块 类型定义 =================================

/** 基础实体类型 */
export interface BaseEntity {
  /** 主键ID */
  id?: number;
  /** 删除标识：false-未删除 true-已删除 */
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
 * 动态成本自动分摊 参数
 */
export interface AutoAllocateCostDTO {
  /** 合同ID */
  conId: number;
  subList: {
    /** 科目ID */
    subId: number;
    /** 分摊金额（含税） */
    allocAmt: number;
    /** 分摊金额（不含税） */
    allocExclAmt: number;
  }[];
}

/**
 * 非合同成本分摊-自动分摊 参数
 */
export interface NconAutoAllocDTO {
  /** 项目ID */
  projId: number;
  subList: {
    /** 科目ID */
    subId: number;
    /** 分摊金额（含税） */
    allocAmt: number;
    /** 分摊金额（不含税） */
    allocExclAmt: number;
  }[];
  /** 产品数据 */
  prodList: {
    /** 产品ID */
    id?: number;
    pid?: number;
    /** 产品编码 */
    prodCode: string;
    /** 产品名称 */
    prodName: string;
    /** 产品类型 */
    prodType: number;
    /** 产品层级 */
    prodLevel: number;
    /** 产品描述 */
    prodDesc: string;
    /** 是否启用 */
    isEnabled: boolean;
  }[];
}

/**
 * 成本分摊总览 - 查询入参
 * 对应接口：POST /cost/alloc/overview（getAllocOverview）
 * 导出接口：exportAllocOverview 在此基础上追加 isExport: true
 */
export interface AllocOverviewParams {
  /** 业务板块ID列表；选择「全部」时传空数组 [] */
  segIdList?: number[];
  /** 项目ID列表（ProjectSelector 多选，可能含级联父级 orgId） */
  projIdList?: Array<number | string>;
  /** 分摊状态：0-未分摊 1-已分摊 2-部分分摊 */
  allocStatus?: number;
  /** 事项类别：CON-合同类 / NCON-立项类 */
  rowType?: string;
  /** 生产专业（busiSpecIdEnum 的 value） */
  proProf?: string | number;
  /** 合同分类ID列表（ConTypeSelector 多选） */
  conTypeIdList?: number[];
  /** 产值确认方式（PayTypeEnum 的 value） */
  payMethod?: string | number;
  /** 关键字：合同/事项名称、编号、供应商、甲方签约公司、甲方经办人 */
  keyWord?: string;
  /** 页码（后端分页时使用；当前为前端分页，可不传） */
  pageNum?: number;
  /** 每页条数（后端分页时使用；当前为前端分页，可不传） */
  pageSize?: number;
  /** 是否导出（导出接口传 true） */
  isExport?: boolean;
}

/** 查询表单参数（对应组件 queryParams，segId 为单选框） */
export interface AllocDetailQueryParams {
  /** 业务主键ID（合同ID / 立项ID 等） */
  ownerId?: number;
  /** 业务类型（CON / NCON_PROC / NCON_FEE 等） */
  ownerType?: string;
  /** 业务板块ID列表；选择「全部」时传空数组 [] */
  segIdList?: number[];
  /** 项目ID列表（el-cascader 多选） */
  projIdList?: Array<number | string>;
  /** 分摊状态：0-未分摊 1-已分摊 2-部分分摊 */
  allocStatus?: number | string;
  /** 单据类型（多选） */
  bizTypes?: Array<string | number>;
  /** 事项类别：CON-合同类 / NCON-立项类 */
  rowType?: string;
  /** 生产专业 */
  proProf?: string | number;
  /** 合同分类ID列表（多选） */
  conTypeIdList?: number[];
  /** 产值确认方式 */
  payMethod?: string | number;
  /** 关键字：合同/事项名称、编号、供应商、甲方签约公司、甲方经办人 */
  keyWord?: string;
  /** 页码 */
  pageNum?: number;
  /** 每页条数 */
  pageSize?: number;
  /** 是否导出（导出接口传 true） */
  isExport?: boolean;
}
/** 待分摊单据项 */
export interface AllocBillItem {
  /** 单据类型（对应行数据的 bizType） */
  bizType: string;
  /** 单据业务ID（对应行数据的 bizBillId） */
  bizBillId: number;
  /** 业务关联ID（部分场景用于定位子单据，按后端约定传） */
  bizKeyId?: number;
}

/** 分摊科目项 */
export interface AllocSubItem {
  /** 成本科目ID（树节点 id） */
  subId: number;
  /**分摊比例（0-100）*/
  ratio: number;
}
/**
 * 成本分摊 - 批量自动分摊 参数
 */
export interface AllocSubmitParams {
  /** 业务类型：CON / NCON_PROC / NCON_FEE 等 */
  ownerType?: string;
  /** 业务主键ID（合同ID / 立项ID 等） */
  ownerId?: number;
  /** 待分摊单据列表（来源：单据明细勾选的行） */
  billList: AllocBillItem[];
  /** 分摊科目列表（来源：选择科目弹窗 confirm 后的 selectedTreeTableData） */
  subList: AllocSubItem[];
  /** 楼栋ID列表（来源：分摊弹窗里勾选的楼栋） */
  bldIds: number[];
}

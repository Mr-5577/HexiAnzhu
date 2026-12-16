/**
 * 产值打印相关数据类型
 * 金额字段统一为「元」，由调用方负责从列表单位（万元/元）换算，模板层不再做单位判断。
 */

/** 封面数据（对应「产值打印-封面」样张） */
export interface CoverData {
  /** 项目名称，用于标题「材料进度报表（XX项目）」 */
  projName?: string;
  /** 发包方（公司名称） */
  compName?: string;
  /** 供货方（供应商） */
  supName?: string;
  /** 合同名称 */
  conName?: string;
  /** 合同编号 */
  conSysNo?: string;
  /** 合同金额（元） */
  conAmt?: number;
  /** 产值审批期间文字，如 2026年12月 */
  periodText?: string;
  /** 至上月累计进度金额（元） */
  lastMonthAmt?: number;
  /** 本月进度金额（元） */
  curMonthAmt?: number;
  /** 至本月累计进度金额（元） */
  totalAmt?: number;
}

/** 材料明细行（getMaterialRecvSumReport 返回的组内明细） */
export interface MaterialRecvSumItem {
  /** 行类型（恒为 DETAIL） */
  rowType: "DETAIL";
  /** 组内序号 1..n */
  seq: number;
  /** 类型 */
  typeName: string;
  /** 规格型号（调整行为空串） */
  spec: string;
  /** 计量单位（调整行为空串） */
  unit: string;
  /** 本月价格（调整行为空） */
  curPrice: number;
  /** 至上月累计用量 */
  lastQty: number;
  /** 至上月累计产值 */
  lastVal: number;
  /** 至上月累计应付 */
  lastPayAmt: number;
  /** 至本月累计用量 */
  toQty: number;
  /** 至本月累计产值 */
  toVal: number;
  /** 至本月累计应付 */
  toPayAmt: number;
  /** 本月用量 */
  curQty: number;
  /** 本月产值 */
  curVal: number;
  /** 本月应付 */
  curPayAmt: number;
}

/** 材料明细分组行（按班组汇总） */
export interface MaterialRecvSumGroup {
  /** 行类型（恒为 GROUP） */
  rowType: "GROUP";
  /** 班组中文序号：一、二、三… */
  seq: string;
  /** 班组名 */
  groupName: string;
  /** 组内至上月累计用量合计 */
  lastQty: number;
  /** 组内至上月累计产值合计 */
  lastVal: number;
  /** 组内至本月累计用量合计 */
  toQty: number;
  /** 组内至本月累计产值合计 */
  toVal: number;
  /** 组内本月用量合计 */
  curQty: number;
  /** 组内本月产值合计 */
  curVal: number;
  /** 组内至上月累计应付合计 */
  lastPayAmt: number;
  /** 组内至本月累计应付合计 */
  toPayAmt: number;
  /** 组内本月应付合计 */
  curPayAmt: number;
  /** 组内明细行 */
  items: MaterialRecvSumItem[];
}

/** 出表金额类型：1-产值 2-应付（明细表数值列随类型切换） */
export type AmountType = 1 | 2;

/** 明细 sheet 数据：上下文取列表行，groups 为接口返回的分组数据 */
export interface DetailSheetData {
  /** 合同名称 */
  conName?: string;
  /** 合同编号 */
  conSysNo?: string;
  /** 产值期间文字，如 2026年12月 */
  periodText?: string;
  /** 供应商名称 */
  supName?: string;
  /** 金额类型：1-产值  2-应付 ，默认产值 */
  amountType?: AmountType;
  /** 分组数据（班组 → 明细行） */
  groups?: MaterialRecvSumGroup[];
}

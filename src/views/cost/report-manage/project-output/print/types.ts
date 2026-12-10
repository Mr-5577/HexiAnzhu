/**
 * 产值打印相关数据类型
 * 金额字段统一为「元」，由调用方负责从列表单位（万元/元）换算，模板层不再做单位判断。
 */

/** 封面数据（对应「产值打印-封面」样张） */
export interface CoverData {
    /** 项目名称，用于标题「材料进度报表（XX项目）」 */
    projName?: string;
    /** 发包方（我方公司） */
    partyA?: string;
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

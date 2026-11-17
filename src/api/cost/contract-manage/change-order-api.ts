import { http } from "@/axios/service";
import {
  ContractChangeDetailFormData,
  ContractChangeFormData,
} from "@/types/cost/contract-manage/change-order";

/**
 * 变更指令 相关接口
 */
export const changeOrderApi = {
  /** 删除合同变更明细 id：变更明细ID */
  delChangeConlist: (data: { id: number }) => {
    return http.formPost("/con/changeConlist/del", data);
  },
  /** 作废合同变更明细 id：变更明细ID */
  voidChangeConlist: (data: { id: number }) => {
    return http.formPost("/con/change/void", data);
  },

  /** 查询合同变更列表 */
  getChangeConList: (data: {
    /** 页码（与 pageSize 同时 >0 时返回分页对象，否则返回原始数组） */
    pageNum?: number;
    /** 每页条数（与 pageNum 同时 >0 时返回分页对象） */
    pageSize?: number;
    /** 发起时所属合同ID（h_con_bill.con_id，与返回的 conId 同源），为空时按数据权限跨合同查全部 */
    conId?: number;
    /** 单据状态多选（null 或空集合不过滤；0=草稿/10=审批中/40=已审批/80=作废/99=其他） */
    statusList?: number[];
    /** 供应商ID筛选（经合同 h_con_main.sup_id 反查） */
    supId?: number;
    /** 项目ID多选筛选（h_con_main.proj_id） */
    projIdList?: number[];
    /** 业务板块ID多选筛选（h_con_main.seg_id） */
    segIdList?: number[];
    /** 合同分类ID多选筛选（允许父级：选父级命中其全部子孙分类；受合同分类数据权限收窄） */
    conTypeIdList?: number[];
    /** 是否需签证（明细 need_visa 精确匹配，null 不过滤） */
    needVisa?: boolean;
    /** 变更明细的合同ID筛选（h_con_change_conlist.con_id，null 不过滤） */
    changeConId?: number;
    /** 是否已转签证（明细存在有效签证，null 不过滤） */
    isToVisa?: boolean;
    /** 是否已转补充合同（明细 src_type=1，null 不过滤） */
    isToAdd?: boolean;
    /** 变更类型（null 不过滤） */
    changeType?: number;
    /** 创建日期区间起（含，h_con_change.create_date） */
    createDateStart?: string;
    /** 创建日期区间止（含当天，查询时加一天） */
    createDateEnd?: string;
    /** 综合模糊关键词：变更名称/变更单号/合同编号/合同名称/供应商名称/创建人，任一命中即返回 */
    keyWord?: string;
    /** 是否导出 Excel（true 时写出文件流、不返回 JSON，导出范围不受分页限制） */
    isExport?: boolean;
  }) => {
    return http.post("/con/change/list", data);
  },
  /** 导出变更单据列表 */
  exportChangeList: (data: any, filename: string = "变更单据.xlsx") => {
    return http.exportFile(
      "/con/change/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同变更 id：变更ID */
  getChangeConDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.formPost("/con/change/get", data);
  },
  /** 修改合同变更（含明细） */
  saveChangeCon: (data: ContractChangeFormData) => {
    return http.post("/con/change/save", data);
  },
  /** 删除合同变更 id：变更ID */
  delChangeCon: (data: { id: number }) => {
    return http.formPost("/con/change/del", data);
  },
  /** 提交合同变更 */
  submitChangeCon: (data: ContractChangeFormData) => {
    return http.post("/con/change/submit", data);
  },
  /** 查询合同变更明细报表 */
  getChangeDetailReport: (data: {
    /** 页码 */
    pageNum?: number;
    /** 每页条数 */
    pageSize?: number;
    /** 业务板块ID多选 */
    segIdList?: number[];
    /** 项目ID多选（业务归属=全部时后端按 dc_proj_id 扩展为关联建筑项目） */
    projIdList?: number[];
    /** 合同分类ID多选 */
    conTypeIdList?: number[];
    /** 变更创建日期起 */
    createDateStart?: string;
    /** 变更创建日期止 */
    createDateEnd?: string;
    /** 变更发生日期起 */
    busiDateStart?: string;
    /** 变更发生日期止 */
    busiDateEnd?: string;
    /** 审批状态多选（不传或空数组=全部状态，含草稿与作废；0=草稿/10=审批中/40=已审批/80=作废/99=其他） */
    statusList?: number[];
    /** 变更原因ID多选 */
    changeReasonIdList?: number[];
    /** 变更类型多选（0=工程指令、1=设计变更；不传不过滤） */
    changeTypeList?: number[];
    /** 是否需签证（true=需要、false=不需要、null 不过滤；need_visa 为 NULL 的历史数据归入「不需要」） */
    needVisa?: boolean;
    /** 综合模糊关键词：合同编号/合同名称/供应商名称/变更单号/变更单据标题/变更事项名称，任一命中即返回 */
    keyWord?: string;
    /** 金额单位：元 / 万元（万元时 6 个金额列及其合计 ÷10000 保留 4 位），默认元 */
    unit?: string;
    /** 是否导出 Excel（true 时返回 null 并写出文件流、不返回 JSON，导出范围不受分页限制） */
    isExport?: boolean;
  }) => {
    return http.post("/con/changeDetailReport", data);
  },
  /** 导出合同变更明细列表 */
  exportChangeDetailReport: (
    data: any,
    filename: string = "合同变更明细.xlsx",
  ) => {
    return http.exportFile(
      "/con/changeDetailReport",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
};

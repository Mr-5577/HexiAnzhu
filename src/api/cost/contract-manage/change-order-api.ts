import { http } from "@/axios/service";
import {
  ContractChangeDetailFormData,
  ContractChangeFormData,
} from "@/types/cost/contract-manage/change-order";

/**
 * 变更指令 相关接口
 */
export const changeOrderApi = {
  /** 查询合同变更明细列表 */
  getChangeConlistList: (data: { conId: number; changeId?: number }) => {
    return http.formPost("/con/changeConlist/list", data);
  },
  /** 查询单个合同变更明细 id：变更明细ID */
  getChangeConlistDetail: (data: { id: number }) => {
    return http.formPost("/con/changeConlist/get", data);
  },
  /** 新增合同变更明细 */
  addChangeConlist: (data: ContractChangeDetailFormData) => {
    return http.post("/con/changeConlist/add", data);
  },
  /** 修改合同变更明细 */
  editChangeConlist: (data: ContractChangeDetailFormData) => {
    return http.post("/con/changeConlist/edit", data);
  },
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
  /** 新增合同变更（含明细） */
  addChangeCon: (data: ContractChangeFormData) => {
    return http.post("/con/change/save", data);
  },
  /** 修改合同变更（含明细） */
  editChangeCon: (data: ContractChangeFormData) => {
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
};

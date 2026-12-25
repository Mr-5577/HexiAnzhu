import { http } from "@/axios/service";
import {
  ContractVisaFormData,
  ContractVisaFormEdit,
} from "@/types/cost/contract-manage/visa-management-type";

/**
 * 签证管理 相关接口
 */
export const visaManagementApi = {
  /** 查询签证管理列表 */
  getVisaList: (data: {
    /** 页码（与 pageSize 同时 >0 时返回分页对象，否则返回原始数组） */
    pageNum?: number;
    /** 每页条数（与 pageNum 同时 >0 时返回分页对象） */
    pageSize?: number;
    /** 合同ID，为空时按数据权限跨合同查全部（作用于签证单据 con_id） */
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
    /** 是否已转补充合同（src_type=0，关联单据状态 10/40，null 不过滤） */
    isToAdd?: boolean;
    /** 创建日期区间起（含，h_con_visa.create_date） */
    createDateStart?: string;
    /** 创建日期区间止（含当天，查询时加一天） */
    createDateEnd?: string;
    /** 综合模糊关键词：单据标题/签证申报说明/合同编号/合同名称/供应商名称/创建人，任一命中即返回 */
    keyWord?: string;
    /** 是否导出 Excel（true 时写出文件流、不返回 JSON，导出范围不受分页限制） */
    isExport?: boolean;
  }) => {
    return http.post("/con/visa/list", data);
  },
  /** 导出签证单据列表 */
  exportVisaList: (data: any, filename: string = "签证单据.xlsx") => {
    return http.exportFile(
      "/con/visa/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个签证管理 */
  getVisaDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.formPost("/con/visa/get", data);
  },
  /** 新增签证管理 */
  addVisa: (data: ContractVisaFormData) => {
    return http.post("/con/visa/save", data);
  },
  /** 编辑签证管理 */
  editVisa: (data: any) => {
    return http.post("/con/visa/save", data);
  },
  /** 删除签证管理 */
  delVisa: (data: { id: number }) => {
    return http.formPost("/con/visa/del", data);
  },
  /** 提交签证单 */
  submitVisa: (data: any) => {
    return http.post("/con/visa/submit", data);
  },
  /** 作废签证单 */
  voidVisa: (data: { id: number }) => {
    return http.formPost("/con/change/void", data);
  },
};

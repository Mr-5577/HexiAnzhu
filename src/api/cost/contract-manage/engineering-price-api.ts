import { http } from "@/axios/service";

/**
 * 工程核价 相关接口
 */
export const engineeringPriceApi = {
  /** 查询合同工程核价列表 */
  getAuditPriceList: (data: any) => {
    return http.post(`/con/auditPrice/list`, data);
  },
  /** 导出工程核价列表 */
  exportAuditPriceList: (data: any, filename: string = "工程核价.xlsx") => {
    return http.exportFile(
      "/con/auditPrice/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同工程核价-工程核价ID */
  getAuditPriceDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.post(`/con/auditPrice/get`, data);
  },
  /** 保存合同工程核价（新增/修改） */
  saveAuditPrice: (data: any) => {
    return http.post("/con/auditPrice/save", data);
  },
  /** 提交合同工程核价审批 */
  submitAuditPrice: (data: any) => {
    return http.post("/con/auditPrice/submit", data);
  },
  /** 删除工程核价 */
  delAuditPrice: (id: number) => {
    return http.formPost(`/con/auditPrice/del?id=${id}`);
  },
  /** 作废工程核价 */
  voidAuditPrice: (id: number) => {
    return http.formPost(`/con/auditPrice/void?id=${id}`);
  },
};

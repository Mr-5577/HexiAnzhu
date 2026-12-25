import { http } from "@/axios/service";

/**
 * 合同结算 相关接口
 */
export const contractSettleApi = {
  /** 查询合同结算列表 */
  getSettleList: (data: any) => {
    return http.post("/con/settle/list", data);
  },
  /** 导出合同结算单据列表 */
  exportSettleList: (data: any, filename: string = "合同结算单据.xlsx") => {
    return http.exportFile(
      "/con/settle/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同结算 */
  getSettleById: (data: { id: number; isWithFlow?: boolean }) => {
    return http.formPost("/con/settle/get", data);
  },
  /** 保存合同结算（新增/修改） */
  saveSettle: (data: any) => {
    return http.post("/con/settle/save", data);
  },
  /** 保存并提交合同结算审批 */
  submitSettle: (data: any) => {
    return http.post("/con/settle/submit", data);
  },
  /** 删除合同结算 */
  delSettle: (id: number) => {
    return http.formPost(`/con/settle/del?id=${id}`);
  },
  /** 作废合同结算 */
  voidSettle: (id: number) => {
    return http.formPost(`/con/settle/void?id=${id}`);
  },
  /** 保存结算最终附件 */
  saveAnnexFinal: (data: { billId: number; annexFinalList: any[] }) => {
    return http.post("/con/settle/annexFinal/save", data);
  },
};

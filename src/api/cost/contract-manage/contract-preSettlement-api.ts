import { http } from "@/axios/service";

/**
 * 合同预结算 相关接口
 */
export const contractPreSettleApi = {
  /** 查询合同预结算列表 */
  getPreSettleList: (data: any) => {
    return http.post("/con/preSettle/list", data);
  },
  /** 导出合同预结算列表 */
  exportPreSettleList: (
    data: any,
    filename: string = "合同预结算列表.xlsx",
  ) => {
    return http.exportFile(
      "/con/preSettle/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同预结算 */
  getPreSettleById: (data: { id: number }) => {
    return http.formPost("/con/preSettle/get", data);
  },
  /** 保存合同预结算（新增/修改） */
  savePreSettle: (data: any) => {
    return http.post("/con/preSettle/save", data);
  },
  /** 保存并提交合同预结算审批 */
  submitPreSettle: (data: any) => {
    return http.post("/con/preSettle/submit", data);
  },
  /** 删除合同预结算 */
  delPreSettle: (data: { id: number }) => {
    return http.formPost("/con/preSettle/del", data);
  },
  /** 作废合同预结算 */
  voidPreSettle: (data: { id: number }) => {
    return http.formPost("/con/preSettle/void", data);
  },
};

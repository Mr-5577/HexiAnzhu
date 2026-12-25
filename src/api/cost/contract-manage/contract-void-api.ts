import { http } from "@/axios/service";

/**
 * 合同解除（合同作废） 相关接口
 */
export const contractVoidApi = {
  /** 查询合同作废列表 */
  getVoidist: (data: any) => {
    return http.post("/con/void/list", data);
  },
  /** 导出合同作废列表 */
  exportVoidList: (data: any, filename: string = "合同解除单据.xlsx") => {
    return http.exportFile(
      "/con/void/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询合同作废 */
  getVoidById: (data: { id: number }) => {
    return http.formPost("/con/void/get", data);
  },
  /** 保存合同作废（新增/修改） */
  saveVoid: (data: any) => {
    return http.post("/con/void/save", data);
  },
  /** 提交合同作废审批 */
  submitVoid: (data: any) => {
    return http.post("/con/void/submit", data);
  },
  /** 删除合同作废 */
  delVoid: (data: { id: number }) => {
    return http.formPost("/con/void/del", data);
  },
  /** 作废合同作废 */
  voidVoid: (data: { id: number }) => {
    return http.formPost("/con/void/void", data);
  },
};

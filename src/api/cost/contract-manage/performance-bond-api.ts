import { http } from "@/axios/service";

/**
 * 履约保证金 相关接口
 */
export const perfBondApi = {
  /** 查询履约保证金收取列表 */
  getLvRecvList: (data: any) => {
    return http.post("/con/lvRecv/list", data);
  },
  /** 导出履约保证金收取列表 */
  exportLvRecvList: (
    data: any,
    filename: string = "履约保证金收取列表.xlsx",
  ) => {
    return http.exportFile(
      "/con/lvRecv/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个履约保证金收取 */
  getLvRecvDetail: (data: { id: number }) => {
    return http.formPost("/con/lvRecv/get", data);
  },
  /** 保存履约保证金收取（新增/修改 */
  saveLvRecv: (data: any) => {
    return http.post("/con/lvRecv/save", data);
  },
  /** 保存并提交履约保证金收取审批 */
  submitLvRecv: (data: any) => {
    return http.post("/con/lvRecv/submit", data);
  },
  /** 删除履约保证金收取 */
  delLvRecv: (data: { id: number }) => {
    return http.formPost("/con/lvRecv/del", data);
  },
  /** 作废履约保证金收取 */
  voidLvRecv: (data: { id: number }) => {
    return http.formPost("/con/lvRecv/void", data);
  },

  /** 查询履约保证金退还列表 */
  getLvRefuvList: (data: { conId: number }) => {
    return http.post("/con/lvRefu/list", data);
  },
  /** 导出履约保证金退还列表 */
  exportLvRefuvList: (
    data: any,
    filename: string = "履约保证金退还列表.xlsx",
  ) => {
    return http.exportFile(
      "/con/lvRefu/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个履约保证金退还 */
  getLvRefuDetail: (data: { id: number }) => {
    return http.formPost("/con/lvRefu/get", data);
  },
  /** 保存履约保证金退还（新增/修改） */
  saveLvRefu: (data: any) => {
    return http.post("/con/lvRefu/save", data);
  },
  /** 保存并提交履约保证金退还审批 */
  submitLvRefu: (data: any) => {
    return http.post("/con/lvRefu/submit", data);
  },
  /** 删除履约保证金退还 */
  delLvRefu: (data: { id: number }) => {
    return http.formPost("/con/lvRefu/del", data);
  },
  /** 作废履约保证金退还 */
  voidLvRefu: (data: { id: number }) => {
    return http.formPost("/con/lvRefu/void", data);
  },
};

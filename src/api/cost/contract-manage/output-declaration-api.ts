import { http } from "@/axios/service";
import { ConProdValQueryParam } from "@/types/cost/contract-manage/output-declaration-type";

/**
 * 产值申报 相关接口
 */
export const outputDeclarationApi = {
  /** 查询合同产值列表 */
  getProdValList: (data: ConProdValQueryParam) => {
    return http.post("/con/prodVal/list", data);
  },
  /** 导出产值列表 */
  exportConProdValList: (
    data: ConProdValQueryParam,
    filename: string = "合同产值.xlsx",
  ) => {
    return http.exportFile(
      "/con/prodVal/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同产值 */
  getProdValById: (data: { id: number; isWithFlow?: boolean }) => {
    return http.formPost("/con/prodVal/get", data);
  },
  /** 保存合同产值（新增/修改） */
  saveProdVal: (data: any) => {
    return http.post("/con/prodVal/save", data);
  },
  /** 保存并提交合同产值审批 */
  submitProdVal: (data: any) => {
    return http.post("/con/prodVal/submit", data);
  },
  /** 删除合同产值 */
  delProdVal: (data: { id: number }) => {
    return http.formPost("/con/prodVal/del", data);
  },
  /** 作废合同产值 */
  voidProdVal: (data: { id: number }) => {
    return http.formPost("/con/prodVal/void", data);
  },
  /** 查询材料到货信息 */
  getMaterialProdVal: (data: {
    conId?: number;
    conNo: string;
    cllb: number;
    isUesd?: boolean;
  }) => {
    return http.formPost("/con/prodVal/oaMaterialList", data);
  },
  /** 查询可核销的产值列表 */
  getProdValCanUseList: (data: ConProdValQueryParam) => {
    return http.post("/con/prodVal/canUseList", data);
  },
};

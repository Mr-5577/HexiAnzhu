import { http } from "@/axios/service";
import { ConPayListQueryParam } from "@/types/cost/contract-manage/payment-application-type";

/**
 * 付款申请 相关接口
 */
export const paymentRequestApi = {
  /** 查询合同支付列表 */
  getPayList: (data: ConPayListQueryParam) => {
    return http.post("/con/pay/list", data);
  },
  /** 导出合同付款列表 */
  exportConPayList: (
    data: ConPayListQueryParam,
    filename: string = "合同付款.xlsx",
  ) => {
    return http.exportFile(
      "/con/pay/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /** 查询单个合同支付 */
  getPayDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.formPost("/con/pay/get", data);
  },
  /** 新增合同支付 ConPaySaveParam*/
  addPay: (data: any) => {
    return http.post("/con/pay/save", data);
  },
  /** 编辑合同支付 */
  editPay: (data: any) => {
    return http.post("/con/pay/save", data);
  },
  /** 删除合同支付 */
  delPay: (data: { id: number }) => {
    return http.formPost("/con/pay/del", data);
  },
  /** 提交合同支付 */
  submitPay: (data: any) => {
    return http.post("/con/pay/submit", data);
  },
  /** 作废合同支付 */
  voidPay: (data: { id: number }) => {
    return http.formPost("/con/pay/void", data);
  },
  /** 保存合同支付流程（新增/更新） */
  saveConPayFlow: (data: { billId: number; allowEdit?: boolean }) => {
    return http.formPost("/con/flow/saveConPayFlow", data);
  },
};

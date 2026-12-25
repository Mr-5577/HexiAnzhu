import { http } from "@/axios/service";
import { ConPayListQueryParam } from "@/types/cost/contract-manage/payment-application-type";
import { ElMessage } from "element-plus";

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
  /** 新增合同支付 ConPaySaveReq*/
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
  /**
   * @name 发起/更新合同支付流程
   * @param data.billId - 合同支付-单据ID
   */
  saveConPayFlow: (data: { billId: number; allowEdit?: boolean }) => {
    // showErrorMessage: false表示自己 catch 处理错误信息
    return http
      .formPost("/con/flow/saveConPayFlow", data, { showErrorMessage: false })
      .catch((err) => {
        console.log("catchErr", err.response);
        const { status, data } = err.response;
        if (status === 400) {
          // 您没有该 OA 流程的操作权限，请联系管理员
          ElMessage.info("数据保存成功！您当前无操作权限，OA未同步");
        } else {
          ElMessage.error(data?.message || "业务数据异常");
        }
      });
  },
};

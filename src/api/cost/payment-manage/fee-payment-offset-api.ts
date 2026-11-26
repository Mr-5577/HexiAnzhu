import { http } from "@/axios/service";

/**
 * 费用报销-请款冲销 相关接口
 */

export const feePaymentOffsetApi = {
  /** 列表查询费用报销冲销单 */
  getFeePayOffsetList: (data: any) => {
    return http.post("/ncon/feePaymentOffset/list", data);
  },
  /** 查询单个费用报销冲销单（含原请款单四层明细） */
  getFeePayOffsetDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.post("/ncon/feePaymentOffset/get", data);
  },
  /** 保存费用报销冲销单（有ID为修改，无ID为新增） */
  saveFeePayOffset: (data: any) => {
    return http.post("/ncon/feePaymentOffset/save", data);
  },
  /** 保存并提交费用报销冲销审批 */
  submitFeePayOffset: (data: any) => {
    return http.post("/ncon/feePaymentOffset/submit", data);
  },
  /** 删除费用报销冲销单 */
  delFeePayOffset: (id: number) => {
    return http.formPost(`/ncon/feePaymentOffset/del?id=${id}`);
  },
  /** 作废费用报销冲销单 */
  voidFeePayOffset: (id: number) => {
    return http.formPost(`/ncon/feePaymentOffset/void?id=${id}`);
  },
  /** 查询可冲销的费用报销单列表 */
  getFeePayableList: (data: any) => {
    return http.post("/ncon/feePaymentOffset/srcList", data);
  },
  /** 取原费用报销的冲销明细 */
  getFeePayableDetail: (id: number) => {
    return http.post(`/ncon/feePaymentOffset/srcPay?id=${id}`);
  },
  /**
   * @name 发起/更新费用报销冲销审批流程（无流程则发起，有流程则更新）
   */
  saveFeeConPayOffsetFlow: (data: { id: number }) => {
    return http.formPost("/ncon/flow/saveNconFeePaymentOffsetFlow", data);
  },
};

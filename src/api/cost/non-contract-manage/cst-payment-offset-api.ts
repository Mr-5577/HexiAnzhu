import { http } from "@/axios/service";

/**
 * 非合同支付-请款冲销 相关接口
 */

export const cstPaymentOffsetApi = {
  /** 列表查询非合同请款冲销单 */
  getCstPayOffsetList: (data: any) => {
    return http.post("/ncon/cstPaymentOffset/list", data);
  },
  /** 查询单个非合同请款冲销单（含原请款单四层明细） */
  getCstPayOffsetDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.post("/ncon/cstPaymentOffset/get", data);
  },
  /** 保存非合同请款冲销单（有ID为修改，无ID为新增） */
  saveCstPayOffset: (data: any) => {
    return http.post("/ncon/cstPaymentOffset/save", data);
  },
  /** 保存并提交非合同请款冲销审批 */
  submitCstPayOffset: (data: any) => {
    return http.post("/ncon/cstPaymentOffset/submit", data);
  },
  /** 删除非合同请款冲销单 */
  delCstPayOffset: (id: number) => {
    return http.formPost(`/ncon/cstPaymentOffset/del?id=${id}`);
  },
  /** 作废非合同请款冲销单 */
  voidCstPayOffset: (id: number) => {
    return http.formPost(`/ncon/cstPaymentOffset/void?id=${id}`);
  },
  /** 查询可冲销的非合同请款单列表 */
  getCstPayableList: (data: any) => {
    return http.post("/ncon/cstPaymentOffset/srcList", data);
  },
  /** 取原非合同请款的冲销明细 */
  getCstPayableDetail: (id: number) => {
    return http.post(`/ncon/cstPaymentOffset/srcPay?id=${id}`);
  },
  /**
   * @name 发起/更新非合同请款冲销审批流程（无流程则发起，有流程则更新）
   */
  saveCstPayOffsetFlow: (data: { id: number }) => {
    return http.formPost("/ncon/flow/saveNconCstPaymentOffsetFlow", data);
  },
};

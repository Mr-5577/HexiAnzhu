import { http } from "@/axios/service";

/**
 * 合同请款冲销 相关接口
 */

export const conPaymentOffsetApi = {
  /** 查询请款冲销列表 */
  getPayOffsetList: (data: any) => {
    return http.post("/con/payOffset/list", data);
  },
  /** 查询单个合同请款冲销单 */
  getPayOffsetDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.post("/con/payOffset/get", data);
  },
  /** 保存合同请款冲销单（新增/修改） */
  savePayOffset: (data: any) => {
    return http.post("/con/payOffset/save", data);
  },
  /** 保存并提交合同请款冲销审批 */
  submitPayOffset: (data: any) => {
    return http.post("/con/payOffset/submit", data);
  },
  /** 删除合同请款冲销单（含关联单据） */
  delPayOffset: (id: number) => {
    return http.formPost(`/con/payOffset/del?id=${id}`);
  },
  /** 作废合同请款冲销单 */
  voidPayOffset: (id: number) => {
    return http.formPost(`/con/payOffset/void?id=${id}`);
  },
  /** 查询可冲销的合同请款单列表 */
  getPayableList: (data: any) => {
    return http.post("/con/payOffset/srcList", data);
  },
  /** 取原请款单的冲销明细,被冲销的请款单ID */
  getPayableDetail: (id: number) => {
    return http.post(`/con/payOffset/srcPay?id=${id}`);
  },
  /**
   * @name 保存合同请款冲销流程（新增/更新）
   * @param data.billId 单据ID
   */
  saveConPayOffsetFlow: (data: { billId: number }) => {
    return http.formPost("/con/flow/saveConPayOffsetFlow", data);
  },
};

import { http } from "@/axios/service";

/**
 * 请款冲销 相关接口
 */

export const paymentOffsetApi = {
  /** 查询请款冲销单列表（三类合并） */
  getPayOffsetList: (data: any) => {
    return http.post("/pay/offset/list", data);
  },
  /** 查询单个请款冲销单（含来源单四层明细） */
  getPayOffsetDetail: (data: { id: number; isWithFlow?: boolean }) => {
    return http.post("/pay/offset/get", data);
  },
  /**
   * @name 保存请款冲销单（新增/修改）
   * @param conBill 冲销单单据信息（合同来源；conId / segId / projId / compId 从此获取）
   * @param nconBill 冲销单单据信息（非合同请款 / 费用报销来源；标题必填，无 conId）
   * @param offset 冲销单主表（冲销原因 / 冲销日期 / 冲抵金额合计；bizType 为来源类型）
   * @param conPayWays 合同支付方式（内含 finaDs 财务分摊明细，finaDs 带 offsetAmt / offsetPaidType / offsetDate）
   * @param nconPayWays 非合同支付方式（内含 finaDs 财务分摊明细，finaDs 带 offsetAmt / offsetPaidType / offsetDate）
   * @param annexList 附件
   */
  savePayOffset: (data: any) => {
    return http.post("/pay/offset/save", data);
  },
  /**
   * @name 保存并提交请款冲销审批
   * @param conBill 冲销单单据信息（合同来源；conId / segId / projId / compId 从此获取）
   * @param nconBill 冲销单单据信息（非合同请款 / 费用报销来源；标题必填，无 conId）
   * @param offset 冲销单主表（冲销原因 / 冲销日期 / 冲抵金额合计；bizType 为来源类型）
   * @param conPayWays 合同支付方式（内含 finaDs 财务分摊明细，finaDs 带 offsetAmt / offsetPaidType / offsetDate）
   * @param nconPayWays 非合同支付方式（内含 finaDs 财务分摊明细，finaDs 带 offsetAmt / offsetPaidType / offsetDate）
   * @param annexList 附件
   */
  submitPayOffset: (data: any) => {
    return http.post("/pay/offset/submit", data);
  },
  /** 删除合同请款冲销单 */
  delPayOffset: (id: number) => {
    return http.formPost(`/pay/offset/del?id=${id}`);
  },
  /** 作废合同请款冲销单 */
  voidPayOffset: (id: number) => {
    return http.formPost(`/pay/offset/void?id=${id}`);
  },
  /** 查询可冲销的来源单列表（三类合并） */
  getPayableList: (data: any) => {
    return http.post("/pay/offset/srcList", data);
  },
  /** 查询可冲销的来源单的冲销明细 */
  getSrcPayDetail: (data: { id: number; srcType: string }) => {
    return http.post(`/pay/offset/srcPay`, data);
  },
  /** 发起/更新请款冲销审批流程 */
  saveConPayOffsetFlow: (data: { id: number; allowEdit?: boolean }) => {
    return http.formPost("/pay/offset/savePayOffsetFlow", data);
  },
  /** 请款冲销流程回调 */
  flowCallbackPayOffset: () => {
    return http.formPost("/pay/offset/flowCallbackPayOffset");
  },
};

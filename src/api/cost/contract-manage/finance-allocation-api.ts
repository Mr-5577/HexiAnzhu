import { http } from "@/axios/service";

/** 财务分摊-finaDs数据字段定义 */
export interface HPaymentAlloc {
  /** 主键，自增 */
  id: number;
  /** 单据ID */
  conBillId: number;
  /** 支付方式（关联 h_con_payment_way.id） */
  pmWayId: number;
  /** 预算组织 */
  finaOrgId: number;
  /** 预算科目 */
  finaSubId: number;
  /** 金额 */
  finaSubAmt: number;
  /** 事项摘要 */
  finaSubDesc: string;
  // ==================== 非落库展示字段 ====================
  /** 预算组织名称 */
  finaOrgName?: string;
  /** 预算科目名称 */
  finaSubName?: string;
  /** 预算科目代码 */
  finaSubCode?: string;
  /** 实付登记累计金额（净值：实付登记合计 − 已生效实付冲抵，含冲抵笔数） */
  regPayAmtSum?: number;
  /** 实付登记笔数（支付笔数 + 冲抵笔数） */
  regPayCount?: number;
  // ==================== 冲销相关字段（不落库，仅用于请款冲销单的读写） ====================
  /** 本次冲抵金额（应付冲销/应付及实付冲销=应付额；实付冲销=实付额） */
  offsetAmt?: number;
  /** 冲抵类型：0=应付及实付冲销 1=应付冲销 2=实付冲销（前端填写） */
  offsetPaidType?: number;
  /** 本次冲抵时间（格式 yyyy-MM-dd，可空；空则取冲销单冲销日期） */
  offsetDate?: string;
  /** 该分摊行已生效应付冲抵合计（不含本次） */
  offsetedAmt?: number;
  /** 该分摊行已生效实付冲抵合计 */
  regOffsetedAmt?: number;
  /** 实付登记毛额（未经冲抵扣减，= 原 regPayAmtSum 口径，供需要毛额做下限校验的场景） */
  regPayAmtGross?: number;
  /** 应付净额（分摊金额 - 已生效应付冲抵；冲销页优先取快照 snapPayableAmt） */
  payableAmt?: number;
  /** 已付净额（实付登记毛额 - 已生效实付冲抵，= regPayAmtSum） */
  paidAmt?: number;
  /** 未付净额（应付净额 - 已付净额） */
  unpaidAmt?: number;
  /** 本次可再冲抵的应付上限（分摊金额 - 其他冲销单已生效应付冲抵） */
  offsetableAmt?: number;
  /** 本次可再冲抵的实付上限（实付净额 + 本单该行已存实付冲抵，口径同 offsetableAmt ） */
  regOffsetableAmt?: number;
  // ==================== 保存时点快照（落库列，仅回显） ====================
  /** 快照：冲销保存时点的分摊金额，仅用于判断快照是否因重新分摊失效 */
  snapFinaSubAmt?: number;
  /** 快照：冲销保存时点的原单应付净额 */
  snapPayableAmt?: number;
  /** 快照：冲销保存时点的原单已付净额 */
  snapPaidAmt?: number;
  /** 快照已失效（snapFinaSubAmt 与当前 finaSubAmt 不等，应付已回退实时值并需提示财务） */
  snapshotStale?: boolean;
  /** 该分摊行下的实付流水（支付正 + 冲抵负，只读回显，保存时不参与解析） */
  regs?: any[];
  [key: string]: any;
}

/**
 * 财务分摊 相关接口
 */
export const financeAllocationApi = {
  /**
   * @name 查询非合同财务分摊
   * @param params.nconBillId - 非合同单据ID
   * @returns {finaDs: HPaymentAlloc[]}
   */
  getNconAlloc: (params: { nconBillId: number }) => {
    return http.get("/pay/alloc/ncon/get", params);
  },
  /**
   * 保存非合同财务分摊
   */
  saveNconAlloc: (data: any) => {
    return http.post("/pay/alloc/ncon/save", data);
  },

  /**
   * @name 查询合同财务分摊
   * @param params.conBillId - 合同单据ID
   * @returns {finaDs: HPaymentAlloc[]}
   */
  getConAlloc: (params: { conBillId: number }) => {
    return http.get("/pay/alloc/con/get", params);
  },
  /**
   * 保存合同财务分摊
   */
  saveConAlloc: (data: any) => {
    return http.post("/pay/alloc/con/save", data);
  },
};

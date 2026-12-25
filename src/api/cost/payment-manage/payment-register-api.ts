import { http } from "@/axios/service";

/**
 * 实付登记 相关接口
 */
export const payRegisterApi = {
  /**
   * @name 查询实付登记列表
   * @param params.bizBillId 单据id
   * @param params.bizType 来源类型：   CON   建安支付：NCON_CST   费用支付：NCON_FEE
   * @param params.finaAllocId
   */
  getPayRegisterList: (params?: {
    bizBillId?: number;
    bizType?: string;
    finaAllocId?: number;
  }) => {
    return http.get("/pay/register/list", params);
  },
  /**
   * @name 查询单个实付登记
   * @param params.id 登记ID
   * @returns
   */
  getPayRegisterDetail: (params: { id: number }) => {
    return http.get("/pay/register/get", params);
  },
  /** 保存实付登记 */
  savePayRegister: (data: any) => {
    return http.post("/pay/register/save", data);
  },
  /**
   * @name 删除实付登记
   * @param params.id 登记ID
   */
  delPayRegister: (data: { id: number }) => {
    return http.formPost("/pay/register/del", data);
  },
  /**
   * @name 按来源类型查询确认列表
   * @param params.srcType 来源类型：   CON   建安支付：NCON_CST   费用支付：NCON_FEE
   */
  getConfirmList: (params: { srcType: string }) => {
    return http.get("/pay/confirm/list", params);
  },
  /**
   * @name 查询单个实付确认
   * @param params.id 确认ID（优先）
   * @param params.bizType 业务类型（当 id 为空时必填）：CON_PAY / NCON_CST / NCON_FEE
   * @param params.bizBillId 业务单据ID（当 id 为空时必填）
   */
  getConfirmDetail: (params: {
    id?: number;
    bizType?: string;
    bizBillId?: number;
  }) => {
    return http.get("/pay/confirm/get", params);
  },
  /**
   * @name 保存实付确认
   */
  savePayConfirm: (data: any) => {
    return http.post("/pay/confirm/save", data);
  },
  /**
   * @name 删除实付确认
   * @param params.id 确认ID
   */
  delPayConfirm: (data: { id: number }) => {
    return http.formPost("/pay/confirm/del", data);
  },
  /**
   * @name 查询付款台账主记录
   * @param data.bizType 业务类型筛选：CON_PAY / NCON_CST / NCON_FEE
   * @param data.segId 板块ID
   * @param data.projId 项目ID
   * @param data.reqDateStart 支付日期起
   * @param data.reqDateEnd 支付日期止
   * @param data.wfStatus 流程状态筛选: 0=草稿, 10=审批中, 40=已审批, 80=作废, 99=其他
   * @param data.payStatus 支付状态
   * @param data.isLocked 是否已确认筛选
   * @param data.compId 费用所属公司
   * @param data.isPayable 是否可支付筛选
   */
  getPayLedgerMain: (data: {
    bizType?: string;
    segId?: number;
    projId?: number;
    reqDateStart?: string;
    reqDateEnd?: string;
    wfStatus?: number[];
    isLocked?: boolean;
    payStatus?: string;
    compId?: number;
    isPayable?: boolean;
  }) => {
    return http.post("/pay/ledger/main", data);
  },
  /**
   * @name 查询付款台账子记录
   * @param data.bizType 业务类型筛选：CON_PAY / NCON_CST / NCON_FEE
   * @param data.segId 板块ID
   * @param data.projId 项目ID
   * @param data.reqDateStart 支付日期起
   * @param data.reqDateEnd 支付日期止
   * @param data.wfStatus 流程状态筛选: 0=草稿, 10=审批中, 40=已审批, 80=作废, 99=其他
   * @param data.isLocked 是否已确认筛选
   * @param data.compId 费用所属公司
   */
  getPayLedgerSub: (data: {
    bizType?: string;
    segId?: number;
    projId?: number;
    reqDateStart?: string;
    reqDateEnd?: string;
    wfStatus?: number;
    isLocked?: boolean;
    compId?: number;
  }) => {
    return http.post("/pay/ledger/sub", data);
  },
  /**
   * @name 查询当前用户历史收款账号
   */
  getBankHistory: () => {
    return http.get("/pay/bankHistory");
  },
  /**
   * @name 获取应付冲销明细
   * @param {number} data.finaAllocId 必填。科目分摊行ID，
   * @param {string} data.bizType 必填。被冲销来源类型，CON_PAY=合同付款 / NCON_CST=非合同成本 / NCON_FEE=非合同费用
   * @param {string} [data.offsetNo] 冲销单号，模糊查询；需要精确匹配单号时用此字段
   * @param {string} [data.keyWord] 综合模糊关键词
   * @param {string} [data.belongMonth] 归属月份，格式 yyyy-MM
   * @param {number[]} [data.statusList] 明细状态（多选）：0=草稿，10=审批中，40=已审批(生效)，80=作废，99=其他；为空表示全部状态
   * @param {number} [data.offsetPaidType] 冲销类型：0=应付及实付冲销，1=应付冲销，2=实付冲销；为空表示全部
   */
  getAllocOffsetList: (data: {
    finaAllocId: number;
    bizType: string;
    offsetNo?: string;
    belongMonth?: string;
    statusList?: number[];
    offsetPaidType?: number;
    keyWord?: string;
  }) => {
    return http.post("/pay/offset/allocOffsetList", data);
  },
};

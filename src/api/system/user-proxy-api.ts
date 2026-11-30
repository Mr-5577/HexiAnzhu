import { http } from "@/axios/service";

interface BillItem {
  bizType: string;
  billId: number;
}
interface AgentSaveParams {
  id?: number;
  principalId: number;
  agentId: number;
  isEnable: boolean;
  proxyScope: number; // 1=全部单据；2=指定单据
  beginTime?: string | null;
  endTime?: string | null;
  remark?: string;
  bills?: BillItem[];
}
/**
 * @description 人员代理接口
 */
export const userProxyApi = {
  /**
   * @name 代理定义列表（含双方姓名与生效中标记）
   */
  getProxyList: (data: any) => {
    return http.post("/emp/userProxy/getList", data);
  },
  /**
   * @name 代理明细单据列表
   * @param data.proxyId 代理定义id
   */
  getBillListById: (data: {
    proxyId: number;
    pageNum?: number;
    pageSize?: number;
  }) => {
    return http.post("/emp/userProxy/getBillList", data);
  },
  /**
   * @name 当前用户的代理关系(asAgent=我代理谁，asPrincipal=谁代理我，仅生效中)
   * @returns {asAgent: [], asPrincipal: []}
   */
  getMyProxyInfo: () => {
    return http.post("/emp/userProxy/getMyProxy");
  },
  /**
   * @name 按人员查询其名下全部单据（可按板块/项目/创建人/创建时间/关键词筛选）
   * @param data.createId 创建人id，与被代理人principalId同口径
   * @param data.segId 板块id
   * @param data.projId 项目id
   * @param data.keyWord 关键词
   * @param data.createDateStart 创建时间开始
   * @param data.createDateEnd 创建时间结束
   */
  getEmpBillList: (data: any) => {
    return http.post("/emp/getEmpBillList", data);
  },
  /**
   * @name 新增代理定义,scope=1全部单据,scope=2指定单据需附,bills明细
   */
  addUserProxy: (data: AgentSaveParams) => {
    return http.post("/emp/userProxy/add", data);
  },
  /**
   * @name 编辑代理定义,scope2→1自动清空明细
   */
  editUserProxy: (data: AgentSaveParams) => {
    return http.post("/emp/userProxy/edit", data);
  },
  /**
   * @name 删除代理定义
   */
  delUserProxy: (id: number) => {
    return http.post(`/emp/userProxy/del?id=${id}`);
  },
  /**
   * @name 追加代理明细单据（同一定义内已存在的自动跳过）
   */
  appendProxyBills: (data: any) => {
    return http.post("/emp/userProxy/appendBills", data);
  },
  /**
   * @name 移除代理明细单据，按proxyId+bizType+billId精确匹配
   */
  removeProxyBills: (data: any) => {
    return http.post("/emp/userProxy/removeBills", data);
  },
};

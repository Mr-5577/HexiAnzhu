import { http } from "@/axios/service";

/** 操作日志查询参数 */
export interface SysOperationLogQuery {
  /** 操作人ID（可选） */
  operatorId?: number;
  /** 操作人IP（可选） */
  operatorIp?: string;
  /** 关键字（可选）：方法名 / 操作描述 / 请求参数 模糊匹配 */
  keyWord?: string;
  /** 创建时间-开始（yyyy-MM-dd，含当天） */
  createTimeStart?: string;
  /** 创建时间-结束（yyyy-MM-dd，含当天） */
  createTimeEnd?: string;
}

export const logApi = {
  // 操作日志列表
  getSysOperationLog: (data?: SysOperationLogQuery) => {
    return http.post("/system/getSysOperationLog", data);
  },
};

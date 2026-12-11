import { http } from "@/axios/service";

export const logApi = {
  // 操作日志列表
  getSysOperationLog: () => {
    return http.post("/system/getSysOperationLog");
  },
};

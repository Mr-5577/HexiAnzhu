import { http } from "@/axios/service";
import { NconPaymentSaveParam } from "@/types/cost/non-contract-manage/cst-payment-type";
import { ElMessage } from "element-plus";

/**
 * 非合同 建安支付 相关接口
 */
export const cstPaymentApi = {
  // ============================ 建安支付 ============================
  /**
   * @name 获取非合同建安支付列表
   * @param params.projId 项目id
   * @returns
   */
  getCstPaymentList: (params?: { projId?: number }) => {
    return http.get("/ncon/cstPayment/list", params);
  },
  /**
   * @name 查询单个非合同建安支付
   * @param params.id 非合同建安支付id
   * @param params.isWithFlow 是否关联查询单据
   */
  getCstPaymentDetail: (params: { id: number; isWithFlow?: boolean }) => {
    return http.get("/ncon/cstPayment/get", params);
  },
  // 新增非合同建安支付
  addCstPayment: (data: NconPaymentSaveParam) => {
    return http.post("/ncon/cstPayment/add", data);
  },
  // 编辑非合同建安支付
  editCstPayment: (data: NconPaymentSaveParam) => {
    return http.post("/ncon/cstPayment/edit", data);
  },
  // 保存非合同建安支付
  saveCstPayment: (data: any) => {
    return http.post("/ncon/cstPayment/save", data);
  },
  // 提交非合同建安支付
  submitCstPayment: (data: any) => {
    return http.post("/ncon/cstPayment/submit", data);
  },
  /**
   * @name 删除非合同建安支付
   * @param data.id 非合同建安支付id
   * @returns
   */
  delCstPayment: (data: { id: number }) => {
    return http.formPost("/ncon/cstPayment/del", data);
  },
  /**
   * @name 作废非合同建安支付
   * @param data.id 非合同建安支付id
   */
  voidCstPayment: (data: { id: number }) => {
    return http.formPost("/ncon/cstPayment/void", data);
  },
  /**
   * @name 发起非合同建安支付审批流程
   * @param data.id 非合同建安支付id
   * @returns
   */
  createNconCstPaymentFlow: (data: { id: number }) => {
    return http.formPost("/ncon/flow/createNconCstPaymentFlow", data);
  },
  /**
   * @name 通过事项ID查询累计数
   * @param data.id 非合同事项id
   * @returns
   */
  getAccumByProcessId: (params: { processId: number }) => {
    return http.get("/ncon/cstPayment/getAccum", params);
  },
  /**
   * @name 发起/更新非合同建安支付审批流程
   * @param data.id 非合同建安支付id
   */
  saveNconCstPaymentFlow: (data: { id: number; allowEdit?: boolean }) => {
    // showErrorMessage: false表示自己 catch 处理错误信息
    return http
      .formPost("/ncon/flow/saveNconCstPaymentFlow", data, {
        showErrorMessage: false,
      })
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

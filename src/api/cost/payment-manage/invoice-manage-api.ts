import { http } from "@/axios/service";

/**
 * 发票管理 相关接口
 */
export const invoiceManageApi = {
  /**
   * @name 查询发票台账
   */
  getInvoiceLedger: (data: any) => {
    return http.post("/invoice/ledger", data);
  },
  /**
   * 导出发票台账列表
   */
  exportInvoiceLedger: (data: any, filename: string = "发票台账列表.xlsx") => {
    return http.exportFile(
      "/invoice/ledger",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /**
   * @name 查询发票列表
   */
  getInvoiceList: (data: any) => {
    return http.post("/invoice/list", data);
  },
  /**
   * 导出发票列表
   */
  exportInvoiceList: (data: any, filename: string = "发票列表.xlsx") => {
    return http.exportFile(
      "/invoice/list",
      data,
      filename || "数据列表.xlsx",
      "post",
    );
  },
  /**
   * @name 查询发票明细
   */
  getInvoiceDetail: (data: any) => {
    return http.post("/invoice/detail", data);
  },
  /**
   * @name 发票人工通过
   */
  invoicePass: (data: any) => {
    return http.post("/invoice/manualPass", data);
  },
  /**
   * @name 发票人工拒绝
   */
  invoiceReject: (data: any) => {
    return http.post("/invoice/manualReject", data);
  },
  /**
   * @name 发票查验保存
   * @param data 保存参数
   * @param data.conInvId      合同发票主表ID（与 nconInvId 至少传一个）
   * @param data.nconInvId     非合同发票主表ID（与 conInvId 至少传一个）
   * @param data.finalData     最终发票数据，来源于 recognizeAndCheckInvoice 的 finalData（必填）
   * @param data.recognizeData OCR 识别结果 Data 字段，用于保存 ocrRes（可选）
   * @param data.checkData     查验结果 Data 字段，用于保存 validateRes 并判断查验成功与否（可选）
   */
  editInvoice: (data: any) => {
    return http.post("/system/editInvoice", data);
  },
};

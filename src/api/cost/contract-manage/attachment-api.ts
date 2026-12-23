import { http } from "@/axios/service";
import { ContractAnnexFormData } from "@/types/cost/contract-manage/attachment-type";

/**
 * 合同附件相关接口
 */
export const attachmentApi = {
  /**
   * 查询合同附件列表
   * @param data.conId 合同ID（必填）
   * @param data.linkConType 合同类型：CON=主合同，ADD=补充合同
   * @param data.linkConNo 关联合同编号
   * @param data.annexType 附件类型：0=电子文档，1=签署文件，2=结算文件
   * @param data.annexName 附件名称
   */
  getAnnexList: (data: {
    conId: number;
    linkConType?: string;
    linkConNo?: string;
    annexType?: number;
    annexName?: string;
  }) => {
    return http.formPost("/con/annex/list", data);
  },
  /** 新增合同附件 */
  addAnnex: (data: ContractAnnexFormData) => {
    return http.post("/con/annex/add", data);
  },
  /** 删除合同附件 */
  delAnnex: (data: { id: number }) => {
    return http.formPost("/con/annex/del", data);
  },
};

import { ref, unref, type Ref } from "vue";
import { ElMessage } from "element-plus";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { confirmAction } from "@/utils/confirm-action";

/** 单据归档（测试环境超管专用）可配置项 */
export interface BillArchiveOptions {
  /** 单据业务类型编码，如 formType.CON_PROD；不传时回退取 billData.bizItemCode */
  bizItemCode?: string;
  /** 单据主体数据，读取 bizNo / bizItemCode */
  billData: Ref<any>;
  /** 业务明细数据，读取 id（业务主键） */
  formData: Ref<any>;
  /**
   * 业务主键数据源，默认取 formData.id；
   * 非合同类页面主键挂在 processData / paymentData 上，需显式传入
   */
  bizIdSource?: Ref<any>;
  /** 是否新增态，新增态未保存的单据禁止归档 */
  isAdd?: Ref<boolean>;
  /** 归档成功后的回调，一般用于重新加载详情 */
  onSuccess?: () => void | Promise<void>;
}

/**
 * 单据归档能力（对应 bill-header 的 archiving 事件）
 * - 归档接口认 bizItemCode / bizNo / bizId 三个参数，各页面结构完全一致
 * - 接口 /workflow/oaWorkflowCallBackTest 为测试环境兜底回调，非正式业务流程
 */
export function useBillArchive(options: BillArchiveOptions) {
  const archivingLoading = ref(false);

  /** 归档参数：保留接口必需的 业务类型 / 单据编号 / 业务主键 */
  const buildArchiveParams = () => ({
    bizItemCode:
      options.bizItemCode || options.billData.value?.bizItemCode || "",
    bizNo: options.billData.value?.bizNo,
    bizId: options.bizIdSource
      ? options.bizIdSource.value?.id
      : options.formData.value?.id,
  });

  const handleArchiving = async () => {
    if (archivingLoading.value) return;
    if (unref(options.isAdd)) {
      ElMessage.warning("请先保存再归档！");
      return;
    }
    const params = buildArchiveParams();
    archivingLoading.value = true;
    try {
      const isDone = await confirmAction({
        title: "归档确认",
        message: "确认对该单据执行归档操作？",
        successMessage: "归档成功！",
        // 业务失败/接口异常均由请求拦截器统一提示，这里不再重复弹窗
        errorMessage: false,
        exceptionMessage: false,
        action: () => contractLedgerApi.oaWorkflowCallBackTest(params),
      });
      if (isDone) await options.onSuccess?.();
    } finally {
      archivingLoading.value = false;
    }
  };

  return { handleArchiving, archivingLoading };
}

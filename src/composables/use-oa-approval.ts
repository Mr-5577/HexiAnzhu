import { commonApi } from "@/api/cost/common-api";

/** OA 流程 ID，兼容接口返回的字符串或数字 */
type OaRequestId = string | number | null | undefined;

interface OpenApprovalOptions {
  /** 延迟打开审批页的毫秒数，默认 0（提交后需等页面返回时用 800） */
  delay?: number;
  /** 异常日志前缀 */
  errorLabel?: string;
  /** 接口异常是否继续向外抛出，默认 false（由调用方 catch） */
  rethrow?: boolean;
}

/**
 * 统一的 OA 审批页打开能力：
 * - 负责调接口、判断返回、打开新标签页
 * - 页面自己的返回/关闭 tab 逻辑不在这里，避免破坏现有流程
 */
export function useOaApproval() {
  /**
   * 生成并打开 OA 审批页
   * @returns 是否成功打开；接口异常且 rethrow=true 时抛出异常
   */
  const openApproval = async (
    oaRequestId: OaRequestId,
    options: OpenApprovalOptions = {},
  ): Promise<boolean> => {
    const { delay = 0, errorLabel = "生成OA审批重定向地址失败", rethrow = false } = options;

    // 空 ID 直接返回，由调用方决定提示文案
    if (oaRequestId === null || oaRequestId === undefined || oaRequestId === "") {
      return false;
    }

    try {
      const res = await commonApi.generateRedirectUrl({
        oaRequestId: oaRequestId as string,
      });
      if (res.code !== 200 || !res.data) return false;

      if (delay > 0) {
        setTimeout(() => window.open(res.data, "_blank"), delay);
      } else {
        window.open(res.data, "_blank");
      }
      return true;
    } catch (error) {
      console.error(`${errorLabel}:`, error);
      if (rethrow) throw error;
      return false;
    }
  };

  return { openApproval };
}

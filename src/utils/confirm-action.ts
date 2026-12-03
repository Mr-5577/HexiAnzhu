import { ElMessageBox, ElMessage } from "element-plus";

export interface ConfirmActionOptions<T = any> {
  /** 弹框内容，默认 "确定要执行此操作吗？" */
  message?: string;
  /** 弹框标题，默认 "提示" */
  title?: string;
  /** 弹框类型，默认 "warning" */
  type?: "warning" | "info" | "success" | "error";
  confirmButtonText?: string;
  cancelButtonText?: string;

  /** 实际执行的接口调用 */
  action: () => Promise<T>;
  /** 成功提示；false 不提示 */
  successMessage?: string | false;
  /** 业务失败提示；函数版本仅用于业务失败分支 */
  errorMessage?: string | false | ((res: T) => string | undefined);
  /**
   * 接口异常（网络/超时/代码错误）时的提示；
   * 不传时：errorMessage 为字符串则沿用；errorMessage 为 false 则不提示；否则用 "操作失败"。
   * 传 false 可显式关闭异常提示。
   */
  exceptionMessage?: string | false;
  /** 判断接口是否成功，默认 res.code === 200 */
  isSuccess?: (res: T) => boolean;
  /** 成功回调（如 goBack），回调自身异常会被安全捕获 */
  onSuccess?: (res: T) => void;
  /** 业务失败回调，参数是接口响应；回调自身异常会被安全捕获 */
  onFail?: (res: T) => void;
  /** 接口异常回调，参数是异常对象；回调自身异常会被安全捕获 */
  onException?: (error: any) => void;
  /**
   * 接口执行完成后的回调，便于重置 loading；
   * 用户取消时不会触发；回调自身异常会被安全捕获。
   */
  onSettled?: (result: "success" | "fail" | "error") => void;
}

/** 安全执行回调，避免回调自身异常污染主流程 */
function safeCall(fn: (() => void) | undefined) {
  if (!fn) return;
  try {
    fn();
  } catch (e) {
    console.error("confirmAction callback error:", e);
  }
}

/**
 * 带确认框的通用操作
 * @returns 是否执行成功（用户取消、业务失败、接口异常均返回 false）
 */
export async function confirmAction<T = any>(
  options: ConfirmActionOptions<T>,
): Promise<boolean> {
  const {
    message = "确定要执行此操作吗？",
    title = "提示",
    type = "warning",
    confirmButtonText = "确定",
    cancelButtonText = "取消",
    action,
    successMessage = "操作成功",
    errorMessage = "操作失败",
    exceptionMessage,
    isSuccess = (res: any) => res?.code === 200,
    onSuccess,
    onFail,
    onException,
    onSettled,
  } = options;

  // 1. 确认框：只把取消/关闭当作返回 false，其他异常继续抛出
  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText,
      cancelButtonText,
      type,
    });
  } catch (reason) {
    if (reason === "cancel" || reason === "close") return false;
    throw reason;
  }

  // 2. 只包住"接口调用"，回调异常不再影响结果判定
  let res: T;
  try {
    res = await action();
  } catch (error) {
    // 接口异常：日志始终打印，提示文案由 exceptionMessage 控制
    console.error("confirmAction error:", error);
    const excMsg =
      exceptionMessage !== undefined
        ? exceptionMessage
        : errorMessage === false
          ? false
          : typeof errorMessage === "string"
            ? errorMessage
            : "操作失败";
    if (excMsg !== false) ElMessage.error(excMsg);
    safeCall(() => onException?.(error));
    safeCall(() => onSettled?.("error"));
    return false;
  }

  // 3. 判断业务结果：isSuccess 自身异常只记录日志，按业务失败处理
  let ok = false;
  try {
    ok = isSuccess(res);
  } catch (e) {
    console.error("confirmAction isSuccess error:", e);
  }

  if (ok) {
    if (successMessage !== false) ElMessage.success(successMessage);
    safeCall(() => onSuccess?.(res));
    safeCall(() => onSettled?.("success"));
    return true;
  }

  // 4. 业务失败：优先使用接口返回的 message
  if (errorMessage !== false) {
    const msg =
      typeof errorMessage === "function"
        ? errorMessage(res)
        : (res as any)?.message || errorMessage;
    if (msg) ElMessage.error(msg);
  }
  safeCall(() => onFail?.(res));
  safeCall(() => onSettled?.("fail"));
  return false;
}

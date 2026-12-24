/**
 * @name 防抖函数 - 在等待时间内只执行最后一次调用
 * @param func 要防抖的函数
 * @param wait 等待时间(毫秒)，默认500ms
 * @param immediate 是否立即执行，默认false
 * @returns 防抖后的函数
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number = 500,
  immediate: boolean = false,
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let result: any;

  return function (this: any, ...args: Parameters<T>) {
    const context = this;
    // 如果存在定时器，清除它
    if (timeout) clearTimeout(timeout);
    if (immediate) {
      // 立即执行模式
      const callNow = !timeout;
      timeout = setTimeout(() => {
        timeout = null;
      }, wait);
      if (callNow) result = func.apply(context, args);
    } else {
      // 延迟执行模式
      timeout = setTimeout(() => {
        func.apply(context, args);
      }, wait);
    }
    return result;
  };
}

/**
 * @name 节流函数 - 在指定时间内只执行一次调用
 * @param func 要节流的函数
 * @param limit 时间限制(毫秒)，默认300ms
 * @returns 节流后的函数
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number = 300,
): (...args: Parameters<T>) => void {
  let inThrottle: boolean = false;
  let lastResult: any;

  return function (this: any, ...args: Parameters<T>) {
    const context = this;
    if (!inThrottle) {
      inThrottle = true;
      lastResult = func.apply(context, args);
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }

    return lastResult;
  };
}

/**
 * 等待指定时间
 * @param ms 等待时间(毫秒)，默认1000ms
 * @returns Promise对象
 */
export function sleep(ms: number = 1000): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @name 获取数据类型
 * @param value 要检测的值
 * @returns 数据类型的字符串表示
 */
export function obtainDataType(value: any): string {
  return Object.prototype.toString.call(value).slice(8, -1).toLowerCase();
}

/**
 * @name 格式化数值（返回数字类型）
 * @description 将输入值格式化为指定小数位数的数字，支持不同的舍入模式
 * @param value - 要格式化的值（支持数字、字符串、null、undefined）
 * @param decimals - 保留小数位数，默认2位
 * @param rounding - 舍入模式：round（四舍五入，默认）、floor（向下取整）、ceil（向上取整）
 * @returns 格式化后的数字，如果输入无效则返回0
 * @example formatNumber(1234567.891) // 1234567.89
 * @example formatNumber(1234567.895) // 1234567.90
 * @example formatNumber(null) // 0
 * @example formatNumber('abc') // 0
 * @example formatNumber(1234567.891, 0) // 1234568
 * @example formatNumber(1234567.891, 4) // 1234567.8910
 * @example formatNumber(123.456, 2, 'floor') // 123.45（向下取整）
 * @example formatNumber(123.451, 2, 'ceil') // 123.46（向上取整）
 */
export const formatNumber = (
  value: any,
  decimals: number = 2,
  rounding: "round" | "floor" | "ceil" = "round",
): number => {
  // 处理空值
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  // 转换为数字
  const num = Number(value);
  // 处理非数字值
  if (isNaN(num)) {
    return 0;
  }

  const factor = Math.pow(10, decimals);

  // 根据舍入模式处理
  switch (rounding) {
    case "floor": // 向下取整（截断）
      return Math.floor(num * factor) / factor;
    case "ceil": // 向上取整
      return Math.ceil(num * factor) / factor;
    case "round": // 四舍五入（默认）
    default:
      return Math.round(num * factor) / factor;
  }
};

/**
 * @name 格式化数值,带千分位分隔符（字符串）
 * @param value - 要格式化的值
 * @param decimals - 保留小数位数，默认2位
 * @param nullText - 空值显示文本，默认'0.00'
 * @returns 格式化后的字符串（带千分位）
 * @example formatNumberDisplay(1234567.891) // "1,234,567.89" (string)
 * @example formatNumberDisplay(1234567.891, 2, '暂无') // "1,234,567.89" (string)
 * @example formatNumberDisplay(null) // "0" (string)
 * @example formatNumberDisplay('') // "0" (string)
 * @example formatNumberDisplay('abc') // "0" (string)
 */
export const formatNumberDisplay = (
  value: any,
  decimals: number = 2,
  nullText: string = "",
): string => {
  // 转成number类型
  const num = formatNumber(value, decimals);
  // 如果结果是0且原始值是空值，返回自定义文本
  if (num === 0 && (value === null || value === undefined || value === "")) {
    return nullText;
  }
  // 使用 Intl.NumberFormat 添加千分位
  if (typeof Intl !== "undefined" && Intl.NumberFormat) {
    try {
      return new Intl.NumberFormat("zh-CN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: true,
      }).format(num);
    } catch (error) {
      // 降级处理
      return fallbackFormatDisplay(num, decimals);
    }
  }

  // 降级方案
  return fallbackFormatDisplay(num, decimals);
};

/**
 * 降级显示格式化
 */
const fallbackFormatDisplay = (num: number, decimals: number): string => {
  const fixedNum = num.toFixed(decimals);
  const [integerPart, decimalPart] = fixedNum.split(".");
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals > 0 ? `${formattedInteger}.${decimalPart}` : formattedInteger;
};

/**
 * 标准化编码：去除前导零
 * @param code 原始编码
 * @returns 标准化后的编码字符串
 */
export const normalizeCode = (code: any): string => {
  if (code == null) return "";
  return String(code).replace(/^0+(?=\d)/, "");
};

/**
 * 通过 fetch + Blob 方式下载文件（强制下载，不预览）
 * 前提：目标服务器允许跨域（即响应头包含 Access-Control-Allow-Origin）
 *
 * @param url - 文件地址
 * @param fileName - 自定义文件名（可选，若不传则尝试从 URL 中提取）
 * @returns Promise<boolean> - 下载是否成功
 */
export const downloadByUrl = async (
  url: string,
  fileName?: string,
): Promise<boolean> => {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) {
      throw new Error(`下载失败（HTTP ${response.status}）`);
    }

    // 获取文件名：优先级 参数 > URL 最后一段
    let finalName = fileName;
    if (!finalName) {
      // 解码 URL 最后一段作为文件名
      finalName =
        decodeURIComponent(url.substring(url.lastIndexOf("/") + 1)) ||
        "download";
    }

    const blob = await response.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    // 延迟释放内存，确保下载已触发
    setTimeout(() => URL.revokeObjectURL(link.href), 150);
    return true;
  } catch (error) {
    console.error("文件下载失败:", error);
    return false;
  }
};

/**
 * 计算树形数据最大深度
 * @param data 树形数据（根节点数组）
 * @param depth 当前深度，默认为 0
 * @returns 树形数据最大深度
 */
export const calcMaxDepth = (data: any[], depth: number = 0): number => {
  if (!data || data.length === 0) return depth - 1;
  let max = depth;
  for (const node of data) {
    if (node.children && node.children.length > 0) {
      const childDepth = calcMaxDepth(node.children, depth + 1);
      max = Math.max(max, childDepth);
    }
  }
  return max;
};
/**
 * 层级映射
 */
export const levelMap: Record<number, string> = {
  1: "一级科目",
  2: "二级科目",
  3: "三级科目",
  4: "四级科目",
  5: "五级科目",
  6: "六级科目",
  7: "七级科目",
  8: "八级科目",
};

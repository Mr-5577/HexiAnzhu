import dayjs, { Dayjs } from "dayjs";
import "dayjs/locale/zh-cn";

// 设置全局为中文
dayjs.locale("zh-cn");

/**
 * 定义常用格式常量
 */
// 日期时间格式：2025-12-12 14:30:25
const DATE_TIME_FORMAT = "YYYY-MM-DD HH:mm:ss";
// 日期格式：2025-12-12
const DATE_FORMAT = "YYYY-MM-DD";
// 业务初始日期（纯日期，ISO 格式）
export const INITIAL_DATE = "2000-01-01" as const;
// 业务初始月份（ISO 格式）
export const INITIAL_MONTH = "2000-01" as const;

/**
 * 格式化为日期时间字符串
 * @param date - 要格式化的日期，支持 Date 对象、时间戳、ISO 字符串等。如果为空，使用当前时间
 * @param format - 目标格式字符串，默认为 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的日期时间字符串
 * @example
 * formatToDateTime(new Date()) // "2023-12-01 14:30:25"
 * formatToDateTime('2023-12-01T10:30:00Z') // "2023-12-01 18:30:00"
 * formatToDateTime(1701405025000, 'YYYY/MM/DD HH:mm') // "2023/12/01 14:30"
 */
export function formatToDateTime(
  date?: dayjs.ConfigType,
  format = DATE_TIME_FORMAT,
): string {
  return dayjs(date).format(format);
}

/**
 * 格式化为日期字符串（不包含时间部分）
 * @param date - 要格式化的日期，支持 Date 对象、时间戳、ISO 字符串等。如果为空，使用当前时间
 * @param format - 目标格式字符串，默认为 'YYYY-MM-DD'
 * @returns 格式化后的日期字符串
 * @example
 * formatToDate(new Date()) // "2023-12-01"
 * formatToDate('2023-12-01T10:30:00Z') // "2023-12-01"
 * formatToDate(1701405025000, 'YYYY年MM月DD日') // "2023年12月01日"
 */
export function formatToDate(
  date?: dayjs.ConfigType,
  format = DATE_FORMAT,
): string {
  if (date === null || date === undefined || date === "") return "";
  return dayjs(date).format(format);
}

/**
 * 计算两个日期之间的间隔天数（带符号）
 * 正数：date2 在 date1 之后
 * 负数：date2 在 date1 之前
 * 零：同一天
 * @param date1 - 第一个日期
 * @param date2 - 第二个日期
 * @returns 间隔天数
 * @example
 */
export function getDaysDiff(
  date1: string | Date | null,
  date2: string | Date | null,
): number {
  if (!date1 || !date2) return 0;

  const d1 = new Date(date1);
  const d2 = new Date(date2);

  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);

  const diffMs = d2.getTime() - d1.getTime();
  const rawDiff = Math.floor(diffMs / 86400000);

  // 根据正负情况决定是否+1
  if (rawDiff >= 0) {
    return rawDiff + 1; // 正数情况：包含首尾
  } else {
    return rawDiff; // 负数情况：不加1，保持负数
  }
}
/**
 * 日期范围格式化辅助函数
 * @param dates 日期范围数组
 * @param type 类型（start: 起始日期，end: 结束日期）
 */
export const formatDateRange = (dates, type) => {
  if (!dates || !Array.isArray(dates) || dates.length < 2) return undefined;
  const [start, end] = dates;
  if (type === "start") {
    return start
      ? dayjs(start).startOf("month").format("YYYY-MM-DD")
      : undefined;
  }
  if (type === "end") {
    return end ? dayjs(end).endOf("month").format("YYYY-MM-DD") : undefined;
  }
  return undefined;
};

/**
 * 日期格式化通用方法
 *
 * @param value   日期值，支持 string / number / Date / Dayjs / null / undefined
 * @param format  目标格式，默认 'YYYY-MM'（年月）
 * @param fallback 无效或空值时的兜底返回，默认 ''
 * @returns 格式化后的字符串
 * @example
 * safeFormatDate('2026-11-17')                    // '2026-11'
 * safeFormatDate('2026-11-17 10:30:00', 'YYYY/MM/DD') // '2026/11/17'
 * safeFormatDate(new Date(), 'YYYY年MM月')        // '2026年11月'
 * safeFormatDate(null)                             // ''
 * safeFormatDate('abc', 'YYYY-MM', '--')           // '--'
 */
export function safeFormatDate(
  value?: string | number | Date | Dayjs | null,
  format: string = "YYYY-MM",
  fallback: string = "",
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const d = dayjs(value);
  return d.isValid() ? d.format(format) : fallback;
}
/** 转为当月第一天，返回 'YYYY-MM-DD' */
export const toMonthFirstDay = (
  value?: string | number | Date | Dayjs | null,
): string => {
  if (!value) return undefined;
  const d = dayjs(value);
  return d.isValid() ? d.startOf("month").format("YYYY-MM-DD") : undefined;
};

/** 转为当月最后一天，返回 'YYYY-MM-DD' */
export const toMonthLastDay = (
  value?: string | number | Date | Dayjs | null,
): string => {
  if (!value) return undefined;
  const d = dayjs(value);
  return d.isValid() ? d.endOf("month").format("YYYY-MM-DD") : undefined;
};
/**
 * dayjs 实例，用于复杂的日期操作
 * @example
 * dateUtil().add(1, 'day') // 明天
 * dateUtil('2023-12-01').isBefore(dateUtil()) // 判断日期是否在今天之前
 */
export const dateUtil = dayjs;

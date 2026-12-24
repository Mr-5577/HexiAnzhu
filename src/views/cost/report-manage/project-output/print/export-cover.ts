import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import dayjs from "dayjs";
import { toBig } from "@/utils/big-number";
import { buildCoverSheet } from "./sheet-cover";
import { buildSheetName } from "./sheet-name";
import type { AmountType, CoverData } from "./types";

/** 列表单位换算成「元的倍数」：封面/明细一律按元出纸 */
const UNIT_FACTOR: Record<string, number> = {
  万元: 10000,
  元: 1,
};

/** 金额换成元并按两位小数收敛，避免万元换算带来的浮点尾巴 */
const toYuan = (value: any, factor: number): number => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Number(toBig(num).times(factor).toFixed(2));
};

export interface CoverExportOptions {
  /** 列表单位（'万元' | '元'），用于换算成元 */
  unit?: string;
  /** 产值审批期间（yyyy-MM），派生「2026年12月」样式的期间文字，用于封面/明细 */
  endMonth?: string;
  /** 出表金额类型：1-产值（默认） 2-应付，仅影响明细表数值列 */
  amountType?: AmountType;
  /** 下载文件名（不含扩展名） */
  fileName?: string;
}

/** 期间文字：yyyy-MM → 2026年12月；无期间返回空串 */
export const toPeriodText = (endMonth?: string): string =>
  endMonth ? dayjs(endMonth).format("YYYY年M月") : "";

/**
 * 列表行 → 封面数据
 *
 * 只做两件事：挑字段、把金额统一换算成「元」。
 * 版式相关的加工（千分位、大写、合并、边框）全部留给 sheet-cover.ts，这里保持纯数据转换，
 * 方便单测和以后接明细表时复用。
 *
 * 字段对应关系：
 *   projName          → 标题里的项目名称（取每一行自己的 projName，多项目混合导出不会串）
 *   compName          → 发包方（列表行自带，每行动态取值）
 *   supName           → 供货方
 *   conName/conSysNo  → 合同名称 / 合同编号
 *   conAmt            → 合同金额
 *   lastMonthProdVal  → 至上月累计进度金额
 *   curMonthProdVal   → 本月进度金额
 *   curMonthTotalProdVal → 至本月累计进度金额（封面上的大写也用它）
 */
export const toCoverData = (
  row: any,
  options: CoverExportOptions = {},
): CoverData => {
  // 单位换算系数：万元 → ×10000，元 → ×1
  const factor = UNIT_FACTOR[options.unit || "元"] ?? 1;
  return {
    projName: row?.projName || "", // 项目名称
    compName: row?.compName, // 发包方名称（列表 compName，动态生成）
    supName: row?.supName, // 供应商名称
    conName: row?.conName, // 合同名称
    conSysNo: row?.conSysNo, // 合同系统号
    periodText: toPeriodText(options.endMonth), // 产值期间文字
    conAmt: toYuan(row?.conAmt, factor), // 合同金额
    lastMonthAmt: toYuan(row?.lastMonthProdVal, factor), // 截止上月累计产值
    curMonthAmt: toYuan(row?.curMonthProdVal, factor), // 本月产值
    totalAmt: toYuan(row?.curMonthTotalProdVal, factor), // 截止本月累计产值
  };
};

/**
 * 导出封面到本地
 *
 * 执行步骤：
 *   ① 空数组直接返回 false，不生成空文件
 *   ② 建一个工作簿，一份合同 addWorksheet 一张 sheet
 *   ③ 每张 sheet 交给 buildCoverSheet 按样张版式铺内容
 *   ④ writeBuffer 把工作簿序列化成 xlsx 二进制
 *   ⑤ 包成 Blob，用 file-saver 触发浏览器下载
 *
 * 为什么"一份合同一张 sheet"：
 * Excel 打印时按 sheet 顺序逐页输出，多合同时自然是「01封面-A → 02封面-B …」连续打印，
 * 不需要自己算分页；用户也能在 Excel 里单独选中某一张 sheet 只打那一份。
 * sheet 名带序号和合同编号，几十份时底栏也能一眼定位到具体合同。
 */
export async function exportCover(
  rows: any[],
  options: CoverExportOptions = {},
): Promise<boolean> {
  // ① 没有数据就没有可导出的内容
  if (!rows || rows.length === 0) return false;

  // ② 工作簿容器：所有合同的封面都挂在同一个文件里
  const workbook = new ExcelJS.Workbook();

  // ③ 逐份合同生成一张 sheet
  //    sheet 名 = 序号 + 类型 + 合同编号，如「01封面-HARJ-PXXM-GC-2026-007」
  //    这样 Excel 底栏按序号排好、同一合同的封面/明细也相邻，几十份时也能快速定位
  rows.forEach((row, index) => {
    const sheetName = buildSheetName(index + 1, "封面", row?.conSysNo);
    buildCoverSheet(workbook, toCoverData(row, options), sheetName);
  });

  // ④ 序列化：这一步才真正把样式、合并、页面设置写进 xlsx
  const buffer = await workbook.xlsx.writeBuffer();

  // ⑤ 转 Blob 并下载，MIME 必须是 xlsx 的，否则部分浏览器会存成无后缀文件
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, `${options.fileName || `产值封面_${rows.length}份`}.xlsx`);
  return true;
}

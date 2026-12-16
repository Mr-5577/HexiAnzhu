/**
 * 明细制表 绘制方法
 */
import type { Borders, Workbook, Worksheet } from "exceljs";
import { toBig } from "@/utils/big-number";
import type { DetailSheetData } from "./types";

/** 公文报表统一宋体（与封面一致） */
const FONT = "宋体";

/** 细实线，样张所有边框都是 thin */
const THIN: Borders["top"] = { style: "thin" };
/** 完整四边框（画在合并矩形上时，左边落首列、右边落末列） */
const FULL_BORDER: Partial<Borders> = {
  top: THIN,
  left: THIN,
  bottom: THIN,
  right: THIN,
};

/** 列宽（字符数），按样张 A37~K104 px 折算 */
const COL_WIDTHS = [
  4.57, 11.43, 19.14, 5.43, 5.43, 14.86, 15.43, 19.71, 22.29, 14.29, 14.14,
];
/** 总列数（A~K） */
const COL_COUNT = COL_WIDTHS.length;

/** 行号约定 */
const ROW = {
  title: 1, // 标题
  info: 2, // 合同信息行
  headerTop: 3, // 一级表头
  headerSub: 4, // 二级表头
};

/**
 * 设置单元格字体与对齐，并返回该单元格方便链式赋值
 * 样张约定：宋体、9pt、水平+垂直居中；仅信息行/落款 10pt、标题 14pt
 */
const setCellStyle = (
  ws: Worksheet,
  row: number,
  col: number,
  options: {
    size?: number;
    bold?: boolean;
    align?: "left" | "center" | "right";
    wrap?: boolean;
    numFmt?: string;
  } = {},
) => {
  const cell = ws.getCell(row, col);
  cell.font = { name: FONT, size: options.size ?? 9, bold: options.bold };
  cell.alignment = {
    horizontal: options.align ?? "center",
    vertical: "middle",
    wrapText: options.wrap,
  };
  if (options.numFmt) cell.numFmt = options.numFmt;
  return cell;
};

/** 给一个矩形区域逐格设边框（Excel 边框存在单元格样式上，必须逐格赋值） */
const setRangeBorder = (
  ws: Worksheet,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  border: Partial<Borders>,
) => {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      ws.getCell(r, c).border = border;
    }
  }
};

/**
 * 生成一张明细 sheet（版式对照「明细.xls」样张，11 列 A~K）：
 *   1. 标题     —— 材料计算汇总表，14pt 居中，无边框
 *   2. 信息行   —— 合同名称/编号/产值期间/供应商名称，取列表行数据
 *   3. 两级表头 —— 序号~本月价格纵向合并；至上月/至本月/本月 产值三组横向各跨「用量+产值」两列
 *   4. 数据区   —— 班组分组行（中文序号 + 班组名加粗）+ 组内明细行交错
 *   5. 合计行   —— A:B 合并「合计」加粗，F~K 为各列合计（按分组级汇总，避免逐行累加误差）
 *   6. 落款行   —— 编制人 / 复核人，在外框之外
 *
 * 页面设置：A4 横向、宽度锁一页；fitToHeight=0 表示行数多时纵向自动分页，
 * 与封面（锁一页）不同——明细行数不定，不能强行压进一页。
 *
 * @param workbook  已创建的工作簿，本函数只往里加 sheet
 * @param data      明细数据：上下文（合同名称/编号/期间/供应商）+ 接口分组数据
 * @param sheetName 工作表名（同一文件内必须唯一）
 */
export function buildDetailSheet(
  workbook: Workbook,
  data: DetailSheetData,
  sheetName: string,
): Worksheet {
  const ws = workbook.addWorksheet(sheetName, {
    pageSetup: {
      paperSize: 9, // 纸张：9 = A4
      orientation: "landscape", // 横向:landscape  纵向: portrait   11 列总宽约 27cm，纵向装不下
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.3,
        bottom: 0.3,
        header: 0.2,
        footer: 0.2,
      },
      fitToPage: true, // 开启「缩放以适应页面」
      fitToWidth: 1, // 宽度锁 1 页
      fitToHeight: 0, // 高度不限页数，行多自动分页
      horizontalCentered: true,
    },
    views: [{ showGridLines: false }],
  });

  COL_WIDTHS.forEach((width, index) => {
    ws.getColumn(index + 1).width = width;
  });

  // ===== 1. 标题（无边框，样张如此） =====
  ws.mergeCells(ROW.title, 1, ROW.title, COL_COUNT);
  setCellStyle(ws, ROW.title, 1, { size: 14 }).value = "材料计算汇总表";
  ws.getRow(ROW.title).height = 23;

  // ===== 2. 信息行：合同名称/合同编号/产值期间/供应商名称 均取列表行 =====
  ws.mergeCells(ROW.info, 1, ROW.info, COL_COUNT);
  setCellStyle(ws, ROW.info, 1, { size: 10, align: "left" }).value =
    `合同名称：${data.conName || ""}    合同编号：${data.conSysNo || ""}    产值期间：${data.periodText || ""}    供应商名称：${data.supName || ""}`;
  ws.getRow(ROW.info).height = 18;

  // ===== 3. 两级表头 =====
  // 一级表头 A~E：纵向合并两行（序号/类型/规格型号/计量单位/本月价格）
  const leftHeaders = ["序号", "类型", "规格型号", "计量单位", "本月价格"];
  leftHeaders.forEach((text, i) => {
    ws.mergeCells(ROW.headerTop, i + 1, ROW.headerSub, i + 1);
    setCellStyle(ws, ROW.headerTop, i + 1, { wrap: true }).value = text;
  });
  // 一级表头 F~K：三组横向各跨 2 列（用量+产值）
  ws.mergeCells(ROW.headerTop, 6, ROW.headerTop, 7);
  ws.mergeCells(ROW.headerTop, 8, ROW.headerTop, 9);
  ws.mergeCells(ROW.headerTop, 10, ROW.headerTop, 11);
  setCellStyle(ws, ROW.headerTop, 6, { wrap: true }).value = "至上月累计产值";
  setCellStyle(ws, ROW.headerTop, 8, { wrap: true }).value = "至本月累计产值";
  setCellStyle(ws, ROW.headerTop, 10, { wrap: true }).value = "本月产值";
  // 二级表头 F~K：用量/产值 交替
  ["用量", "产值", "用量", "产值", "用量", "产值"].forEach((text, i) => {
    setCellStyle(ws, ROW.headerSub, 6 + i).value = text;
  });
  ws.getRow(ROW.headerTop).height = 22;
  ws.getRow(ROW.headerSub).height = 22;

  // ===== 4. 数据区：分组行（班组）+ 明细行交错 =====
  // F~K 数值列统一两位小数格式（样张 numFmt: 0.00_ ），显示交给 Excel，不转字符串
  const NUM_FMT = "0.00_ ";
  // 分组行/合计行共用的汇总列位次：至上月(用量/产值)、至本月(用量/产值)、本月(用量/产值)
  const SUMMARY_COLS: Array<
    [number, "lastQty" | "lastVal" | "toQty" | "toVal" | "curQty" | "curVal"]
  > = [
    [6, "lastQty"],
    [7, "lastVal"],
    [8, "toQty"],
    [9, "toVal"],
    [10, "curQty"],
    [11, "curVal"],
  ];
  let currentRow = ROW.headerSub + 1;
  const groups = data.groups || [];
  for (const group of groups) {
    // 分组行（父级）：A=中文序号，B=班组名（加粗），
    // F~K 展示组内明细的累计汇总——直接用后端分组级合计字段（=items 各列之和），
    // 不在已展示的明细行上再累加，避免与底部合计重复计算
    setCellStyle(ws, currentRow, 1).value = group.seq ?? "";
    setCellStyle(ws, currentRow, 2, { bold: true, wrap: true }).value =
      group.groupName ?? "";
    SUMMARY_COLS.forEach(([col, key]) => {
      const cell = setCellStyle(ws, currentRow, col);
      cell.value = group[key] ?? "";
      if (group[key] != null) cell.numFmt = NUM_FMT;
    });
    ws.getRow(currentRow).height = 17;
    currentRow++;

    // 明细行：序号~本月产值 11 个字段逐列填入
    for (const item of group.items || []) {
      const values = [
        item.seq,
        item.typeName,
        item.spec,
        item.unit,
        item.curPrice,
        item.lastQty,
        item.lastVal,
        item.toQty,
        item.toVal,
        item.curQty,
        item.curVal,
      ];
      values.forEach((value, i) => {
        const cell = setCellStyle(ws, currentRow, i + 1);
        cell.value = value ?? "";
        // F~K（第 6 列起）为数值列，套两位小数格式
        if (i >= 5 && value != null) cell.numFmt = NUM_FMT;
      });
      ws.getRow(currentRow).height = 17;
      currentRow++;
    }
  }

  // ===== 5. 合计行：A:B 合并加粗，F~K 按分组级数据累加（分组级=组内明细之和，再相加不会重复） =====
  const totalRowNo = currentRow;
  const sumOf = (
    key: "lastQty" | "lastVal" | "toQty" | "toVal" | "curQty" | "curVal",
  ) =>
    groups
      .reduce((sum, group) => sum.plus(toBig(group[key])), toBig(0))
      .toNumber();
  ws.mergeCells(totalRowNo, 1, totalRowNo, 2);
  setCellStyle(ws, totalRowNo, 1, { bold: true }).value = "合计";
  SUMMARY_COLS.forEach(([col, key]) => {
    const cell = setCellStyle(ws, totalRowNo, col, { bold: true });
    cell.value = sumOf(key);
    cell.numFmt = NUM_FMT;
  });
  ws.getRow(totalRowNo).height = 17;

  // 边框：信息行 ~ 合计行统一细网格（样张 A2:K30，标题/空行/落款行无框）
  setRangeBorder(ws, ROW.info, 1, totalRowNo, COL_COUNT, FULL_BORDER);

  // ===== 6. 空行 + 落款行（外框之外，无边框） =====
  const signRow = totalRowNo + 2; // 空一行再落款
  setCellStyle(ws, signRow, 2, { size: 10 }).value = "编制人：";
  setCellStyle(ws, signRow, 9, { size: 10, align: "left" }).value = "复核人：";
  ws.getRow(signRow).height = 29;

  // 打印区域到落款行为止
  ws.pageSetup.printArea = `A1:K${signRow}`;

  return ws;
}

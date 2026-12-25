/**
 * 明细制表 绘制方法
 *
 * 列布局按「金额类型」配置驱动：
 *   公用列 A~E（序号/类型/规格型号/计量单位/本月价格）固定，
 *   数值列两种类型结构一致——每组「用量 + 金额」两列 ×3 期间，共 11 列，
 *   仅组标题（产值/应付）与金额取值字段（Val / PayAmt）不同。
 *   后续新增类型只需在 SUMMARY_LAYOUT 里加一组配置。
 */
import type { Borders, Workbook, Worksheet } from "exceljs";
import { toBig } from "@/utils/big-number";
import type { AmountType, DetailSheetData } from "./types";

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

/** 公用列（A~E）：序号/类型/规格型号/计量单位/本月价格，两种金额类型共用 */
const COMMON_HEADERS = ["序号", "类型", "规格型号", "计量单位", "本月价格"];
const COMMON_WIDTHS = [4.57, 11.43, 19.14, 5.43, 5.43];

/** 汇总列取值字段（Item / Group 上同名字段，产值、应付共用一套键） */
type SummaryFieldKey =
  | "lastQty"
  | "lastVal"
  | "toQty"
  | "toVal"
  | "curQty"
  | "curVal"
  | "lastPayAmt"
  | "toPayAmt"
  | "curPayAmt";

/** 数值组配置：一级表头文案 + 组内各列（二级表头文案 / 取值字段 / 列宽） */
interface SummaryGroupConfig {
  groupLabel: string;
  cols: Array<{ subLabel?: string; field: SummaryFieldKey; width: number }>;
}

/** 金额类型 → 数值列布局（顺序固定：至上月 → 至本月 → 本月） */
const SUMMARY_LAYOUT: Record<AmountType, SummaryGroupConfig[]> = {
  // 产值：每组「用量 + 产值」两列，11 列（A~K），与样张一致
  1: [
    {
      groupLabel: "至上月累计产值",
      cols: [
        { subLabel: "用量", field: "lastQty", width: 14.86 },
        { subLabel: "产值", field: "lastVal", width: 15.43 },
      ],
    },
    {
      groupLabel: "至本月累计产值",
      cols: [
        { subLabel: "用量", field: "toQty", width: 19.71 },
        { subLabel: "产值", field: "toVal", width: 22.29 },
      ],
    },
    {
      groupLabel: "本月产值",
      cols: [
        { subLabel: "用量", field: "curQty", width: 14.29 },
        { subLabel: "产值", field: "curVal", width: 14.14 },
      ],
    },
  ],
  // 应付：列结构与产值一致（每组「用量 + 应付」两列，共 11 列），仅组标题与金额字段不同
  2: [
    {
      groupLabel: "至上月累计应付",
      cols: [
        { subLabel: "用量", field: "lastQty", width: 14.86 },
        { subLabel: "应付", field: "lastPayAmt", width: 15.43 },
      ],
    },
    {
      groupLabel: "至本月累计应付",
      cols: [
        { subLabel: "用量", field: "toQty", width: 19.71 },
        { subLabel: "应付", field: "toPayAmt", width: 22.29 },
      ],
    },
    {
      groupLabel: "本月应付",
      cols: [
        { subLabel: "用量", field: "curQty", width: 14.29 },
        { subLabel: "应付", field: "curPayAmt", width: 14.14 },
      ],
    },
  ],
};

/** 标题后缀：打开文件第一眼区分金额类型 */
const TITLE_SUFFIX: Record<AmountType, string> = { 1: "（产值）", 2: "（应付）" };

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
 * 生成一张明细 sheet（版式对照「明细.xls」样张，列数随金额类型变化）：
 *   1. 标题     —— 材料计算汇总表（产值/应付），14pt 居中，无边框
 *   2. 信息行   —— 合同名称/编号/产值期间/供应商名称，取列表行数据
 *   3. 两级表头 —— 公用列 A~E 纵向合并；数值组横向合并跨「用量+产值」，单列组纵向合并
 *   4. 数据区   —— 班组分组行（中文序号 + 班组名加粗 + 组内汇总）+ 组内明细行交错
 *   5. 合计行   —— A:B 合并「合计」加粗，数值列按分组级汇总（避免逐行累加误差/重复计算）
 *   6. 落款行   —— 编制人 / 复核人，在外框之外
 *
 * 页面设置：A4 横向、宽度锁一页；fitToHeight=0 表示行数多时纵向自动分页，
 * 与封面（锁一页）不同——明细行数不定，不能强行压进一页。
 *
 * @param workbook  已创建的工作簿，本函数只往里加 sheet
 * @param data      明细数据：上下文（合同名称/编号/期间/供应商）+ 金额类型 + 接口分组数据
 * @param sheetName 工作表名（同一文件内必须唯一）
 */
export function buildDetailSheet(
  workbook: Workbook,
  data: DetailSheetData,
  sheetName: string,
): Worksheet {
  // 金额类型：默认产值；数值列布局 / 汇总列位次全部由配置派生
  const amountType: AmountType = data.amountType ?? 1;
  const summaryGroups = SUMMARY_LAYOUT[amountType];
  // 汇总列位次：列号（公用 5 列之后，按前面各组的列数累加偏移）+ 取值字段，分组行/合计行/明细行共用
  let groupOffset = 0;
  const summaryCols = summaryGroups.flatMap((group) => {
    const cols = group.cols.map((col, ci) => ({
      col: COMMON_HEADERS.length + groupOffset + ci + 1,
      field: col.field,
      subLabel: col.subLabel,
    }));
    groupOffset += group.cols.length;
    return cols;
  });
  const colWidths = [
    ...COMMON_WIDTHS,
    ...summaryGroups.flatMap((group) => group.cols.map((col) => col.width)),
  ];
  const COL_COUNT = colWidths.length;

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

  colWidths.forEach((width, index) => {
    ws.getColumn(index + 1).width = width;
  });

  // ===== 1. 标题（无边框，样张如此）—— 后缀标明金额类型 =====
  ws.mergeCells(ROW.title, 1, ROW.title, COL_COUNT);
  setCellStyle(ws, ROW.title, 1, { size: 14 }).value =
    `材料计算汇总表${TITLE_SUFFIX[amountType]}`;
  ws.getRow(ROW.title).height = 30;

  // ===== 2. 信息行：合同名称/合同编号/产值期间/供应商名称 均取列表行 =====
  ws.mergeCells(ROW.info, 1, ROW.info, COL_COUNT);
  setCellStyle(ws, ROW.info, 1, { size: 10, align: "left" }).value =
    `合同名称：${data.conName || ""}    合同编号：${data.conSysNo || ""}    产值期间：${data.periodText || ""}    供应商名称：${data.supName || ""}`;
  ws.getRow(ROW.info).height = 30; // 信息行行高

  // ===== 3. 两级表头 =====
  // 一级表头公用列 A~E：纵向合并两行
  COMMON_HEADERS.forEach((text, i) => {
    ws.mergeCells(ROW.headerTop, i + 1, ROW.headerSub, i + 1);
    setCellStyle(ws, ROW.headerTop, i + 1, { wrap: true }).value = text;
  });
  // 数值组：多列（用量+产值）横向合并 + 二级表头分列；单列（应付）纵向合并
  let groupStartCol = COMMON_HEADERS.length + 1;
  for (const group of summaryGroups) {
    const groupEndCol = groupStartCol + group.cols.length - 1;
    if (group.cols.length > 1) {
      ws.mergeCells(ROW.headerTop, groupStartCol, ROW.headerTop, groupEndCol);
      setCellStyle(ws, ROW.headerTop, groupStartCol, { wrap: true }).value =
        group.groupLabel;
      group.cols.forEach((col, ci) => {
        setCellStyle(ws, ROW.headerSub, groupStartCol + ci).value =
          col.subLabel ?? "";
      });
    } else {
      ws.mergeCells(ROW.headerTop, groupStartCol, ROW.headerSub, groupStartCol);
      setCellStyle(ws, ROW.headerTop, groupStartCol, { wrap: true }).value =
        group.groupLabel;
    }
    groupStartCol = groupEndCol + 1;
  }
  ws.getRow(ROW.headerTop).height = 22;
  ws.getRow(ROW.headerSub).height = 22;

  // ===== 4. 数据区：分组行（班组）+ 明细行交错 =====
  // 数值列统一两位小数格式（样张 numFmt: 0.00_ ），显示交给 Excel，不转字符串
  const NUM_FMT = "0.00_ ";
  let currentRow = ROW.headerSub + 1;
  const groups = data.groups || [];
  for (const group of groups) {
    // 分组行（父级）：A=中文序号，B=班组名（加粗），
    // 数值列展示组内明细的累计汇总——直接用后端分组级合计字段（=items 各列之和），
    // 不在已展示的明细行上再累加，避免与底部合计重复计算
    setCellStyle(ws, currentRow, 1).value = group.seq ?? "";
    setCellStyle(ws, currentRow, 2, { bold: true, wrap: true }).value =
      group.groupName ?? "";
    summaryCols.forEach(({ col, field }) => {
      const cell = setCellStyle(ws, currentRow, col);
      cell.value = group[field] ?? "";
      if (group[field] != null) cell.numFmt = NUM_FMT;
    });
    ws.getRow(currentRow).height = 17;
    currentRow++;

    // 明细行：公用列 + 当前金额类型的数值字段逐列填入
    for (const item of group.items || []) {
      const values: Array<string | number> = [
        item.seq,
        item.typeName,
        item.spec,
        item.unit,
        item.curPrice,
        ...summaryCols.map(({ field }) => item[field]),
      ];
      values.forEach((value, i) => {
        const cell = setCellStyle(ws, currentRow, i + 1);
        cell.value = value ?? "";
        // 公用 5 列之后为数值列，套两位小数格式
        if (i >= COMMON_HEADERS.length && value != null) cell.numFmt = NUM_FMT;
      });
      ws.getRow(currentRow).height = 17;
      currentRow++;
    }
  }

  // ===== 5. 合计行：A:B 合并加粗，数值列按分组级数据累加（分组级=组内明细之和，再相加不会重复） =====
  const totalRowNo = currentRow;
  const sumOf = (key: SummaryFieldKey) =>
    groups
      .reduce((sum, group) => sum.plus(toBig(group[key])), toBig(0))
      .toNumber();
  ws.mergeCells(totalRowNo, 1, totalRowNo, 2);
  setCellStyle(ws, totalRowNo, 1, { bold: true }).value = "合计";
  summaryCols.forEach(({ col, field }) => {
    const cell = setCellStyle(ws, totalRowNo, col, { bold: true });
    cell.value = sumOf(field);
    cell.numFmt = NUM_FMT;
  });
  ws.getRow(totalRowNo).height = 17;

  // 边框：信息行 ~ 合计行统一细网格（标题/空行/落款行无框）
  setRangeBorder(ws, ROW.info, 1, totalRowNo, COL_COUNT, FULL_BORDER);

  // ===== 6. 空行 + 落款行（外框之外，无边框） =====
  const signRow = totalRowNo + 2; // 空一行再落款
  setCellStyle(ws, signRow, 2, { size: 10 }).value = "编制人：";
  // 复核人靠右：倒数第 2 列起落位（11 列=I、8 列=G），随列数自适应
  setCellStyle(ws, signRow, COL_COUNT - 2, { size: 10, align: "left" }).value =
    "复核人：";
  ws.getRow(signRow).height = 29;

  // 打印区域到落款行为止（末列字母随金额类型自适应）
  ws.pageSetup.printArea = `A1:${ws.getColumn(COL_COUNT).letter}${signRow}`;

  return ws;
}

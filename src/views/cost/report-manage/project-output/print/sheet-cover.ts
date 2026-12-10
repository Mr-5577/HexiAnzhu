import type { Borders, Workbook, Worksheet } from "exceljs";
import { toRmbUpper } from "./rmb-upper";
import type { CoverData } from "./types";

/** 公文报表统一宋体 */
const FONT = "宋体";
/** 默认发包方（我方公司）；如按板块/项目不同，改为从接口取即可 */
const DEFAULT_PARTY_A = "四川锦熙隆建筑工程有限公司";

/**
 * 金额转文本：千分位 + 两位小数。
 * 金额行是「标签：金额 元」的整串文本，单格里没法既放标签又保留数值，所以直接出字符串。
 * 想跟样张一样不要千分位，把 zh-CN 的 useGrouping 去掉即可。
 */
const formatAmount = (value: any): string =>
  toAmount(value).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** 细实线，样张所有边框都是 thin */
const THIN: Borders["top"] = { style: "thin" };
/**
 * 完整四边框。
 * 注意：合并单元格的边框是画在「合并矩形」上的，所以整行合并的行设这个就等于给整行加外框，
 * 不会在行内出现多余竖线。
 */
const FULL_BORDER: Partial<Borders> = {
  top: THIN,
  left: THIN,
  bottom: THIN,
  right: THIN,
};

/** 列宽（字符数），近似样张 A212~H66 px 的比例 */
const COL_WIDTHS = [28, 20, 15, 15, 16, 13, 10, 8];

/** 行号约定：标题也在外框内，所以标题与信息框之间不留空行 */
const ROW = {
  title: 1,
  partyA: 2,
  supplier: 3,
  conName: 4,
  conNoAndAmt: 5,
  lastMonth: 6,
  curMonth: 7,
  total: 8,
  sign: 9,
};

/**
 * 给一个矩形区域整体设边框
 * 必须逐格赋值：Excel 的边框是存在「单元格样式」上的，
 * 只给合并区左上角那一格设，右边和下边不会画出来。
 *
 * @param r1/c1 区域左上角（行/列，从 1 开始）
 * @param r2/c2 区域右下角
 */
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

/*
 * 边框踩坑记录（别再踩）：
 * 合并单元格里 getCell(r, c) 都指向同一个 master 格，所以
 * 「首格设 left、末格设 right」的写法在整行合并时会被最后一次赋值覆盖，结果只剩右边框。
 * 整行合并的行直接用 FULL_BORDER —— Excel 会把边框画在合并矩形上，左边落 A、右边落 H。
 */

/**
 * 设置单元格字体与对齐，并返回该单元格，方便链式直接赋 value
 * 默认：宋体、14pt、左对齐、垂直居中 —— 公文报表的常规样式
 *
 * @param size  字号，标题 22、正文 14
 * @param bold  是否加粗
 * @param align 水平对齐，默认 left
 * @param wrap  是否自动换行（长文本必须开，否则会被截断）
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
  },
) => {
  const cell = ws.getCell(row, col);
  cell.font = { name: FONT, size: options.size ?? 14, bold: options.bold };
  cell.alignment = {
    horizontal: options.align ?? "left",
    vertical: "middle",
    wrapText: options.wrap,
  };
  return cell;
};

/** 金额兜底：非数字一律按 0 */
const toAmount = (value: any): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

/**
 * 估算单行文本需要的行高
 * 金额行是「标签 + 金额 + 大写」的整串文本，放在合并的 A:H 里，
 * 中文按 2 个字符宽、ASCII 按 1 个算，超出可用宽度就按两行给高度，避免长金额被截断。
 */
const estimateHeight = (text: string, usableWidth = 118): number => {
  const units = [...text].reduce(
    (sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 2 : 1),
    0,
  );
  const lines = Math.max(1, Math.ceil(units / usableWidth));
  return Math.max(30, lines * 26);
};

/**
 * 生成一张封面 sheet
 *
 * 版式对照「产值打印-封面」样张，自上而下 5 块：
 *   0. 页面设置 —— A4 横向、缩放锁一页、隐藏网格线
 *   1. 标题     —— 22pt 加粗居中，带边框，属于整张表外框的一部分
 *   2. 合同信息 —— 发包方 / 供货方 / 合同名称 / （合同编号 | 合同金额）
 *   3. 金额行   —— 至上月、本月、至本月（含大写），每行「标签+金额+单位」拼成一串独占一行
 *   4. 签名行   —— 编制人 / 复核人，在外框之外
 *
 * 通用约定（后面每一块都按这个套路写）：
 *   合并 mergeCells → 设字体/对齐 setCellStyle → 设边框 setRangeBorder → 设行高
 *
 * @param workbook 已创建的工作簿，本函数只往里加 sheet
 * @param data     封面数据，金额单位已是「元」
 * @param sheetName 工作表名（同一文件内必须唯一）
 */
export function buildCoverSheet(
  workbook: Workbook,
  data: CoverData,
  sheetName: string,
): Worksheet {
  // ===== 0. 页面设置：决定打印出来长什么样 =====
  const ws = workbook.addWorksheet(sheetName, {
    pageSetup: {
      paperSize: 9, // 纸张：9 = A4
      orientation: "landscape", // 横向：内容宽约 26cm，纵向装不下
      margins: {
        left: 0.6,
        right: 0.6,
        top: 0.6,
        bottom: 0.6,
        header: 0.2,
        footer: 0.2,
      }, // 单位英寸
      fitToPage: true, // 开启「缩放以适应页面」
      fitToWidth: 1, // 宽度锁 1 页，列宽再宽也不会折到第二页
      fitToHeight: 1, // 高度锁 1 页：封面固定单页
      horizontalCentered: true, // 打印时水平居中，避免靠左留白
      printArea: `A1:H${ROW.sign}`, // 只打印 A1:H9，签名行也算在内
    },
    views: [{ showGridLines: false }], // 屏幕上不显示网格线，看起来像纸
  });

  // 列宽：单位是「字符数」，按样张 A212~H66 px 的比例折算
  COL_WIDTHS.forEach((width, index) => {
    ws.getColumn(index + 1).width = width;
  });

  // ===== 1. 标题 =====
  // 合并 A1:H1 成一整行；有项目名称就拼在括号里，没有则退化为纯标题，不出现空括号
  ws.mergeCells(ROW.title, 1, ROW.title, 8);
  setCellStyle(ws, ROW.title, 1, {
    size: 22,
    bold: true,
    align: "center",
  }).value = data.projName
    ? `材料进度报表（${data.projName}）`
    : "材料进度报表";
  // 标题也设外框，这样整张表从第 1 行起就是闭合的（用户反馈过标题游离在框外）
  setRangeBorder(ws, ROW.title, 1, ROW.title, 8, FULL_BORDER);
  ws.getRow(ROW.title).height = 48; // 22pt 标题需要更高的行

  // ===== 2. 合同信息框 =====
  // 三行结构一致，用数组驱动，避免复制粘贴三遍
  const infoRows: Array<{ row: number; text: string }> = [
    { row: ROW.partyA, text: `发包方：${data.partyA || DEFAULT_PARTY_A}` },
    { row: ROW.supplier, text: `供货方：${data.supName || ""}` },
    {
      row: ROW.conName,
      // 合同名称后面拼产值期间，形如「XX合同（2026年12月）」；没有期间就只显示合同名
      text: `合同名称：${data.conName || ""}${data.periodText ? `（${data.periodText}）` : ""}`,
    },
  ];

  infoRows.forEach(({ row, text }) => {
    ws.mergeCells(row, 1, row, 8); // 整行合并
    setCellStyle(ws, row, 1, { size: 14 }).value = text; // 14pt 左对齐、垂直居中
    setRangeBorder(ws, row, 1, row, 8, FULL_BORDER); // 四边框，行与行之间共用一条线
    ws.getRow(row).height = 30;
  });

  // 第 5 行拆成两段：A:D 放合同编号，E:H 放合同金额
  // 样张是把两者塞进一个单元格用空格对齐的，合同名一长就错位，所以拆开各自占位
  ws.mergeCells(ROW.conNoAndAmt, 1, ROW.conNoAndAmt, 4);
  ws.mergeCells(ROW.conNoAndAmt, 5, ROW.conNoAndAmt, 8);
  setCellStyle(ws, ROW.conNoAndAmt, 1, { size: 14 }).value =
    `合同编号：${data.conSysNo || ""}`;
  setCellStyle(ws, ROW.conNoAndAmt, 5, { size: 14 }).value =
    `合同金额：${formatAmount(data.conAmt)} 元`;
  // 两段各自设满边框，中间自然形成一条分隔竖线
  setRangeBorder(ws, ROW.conNoAndAmt, 1, ROW.conNoAndAmt, 8, FULL_BORDER);
  ws.getRow(ROW.conNoAndAmt).height = 30;

  // ===== 3. 金额行 =====
  // 单格里没法既放标签又保留数值，所以金额直接转成文本，和标签拼成一整串
  const amountRows: Array<{ row: number; text: string }> = [
    {
      row: ROW.lastMonth,
      text: `至上月累计进度金额：${formatAmount(data.lastMonthAmt)} 元`,
    },
    {
      row: ROW.curMonth,
      text: `本月进度金额：${formatAmount(data.curMonthAmt)} 元`,
    },
  ];

  amountRows.forEach(({ row, text }) => {
    ws.mergeCells(row, 1, row, 8); // 整行合并成一格
    // wrap: true —— 金额特别长时允许换行，配合下面的行高估算不会截断
    setCellStyle(ws, row, 1, { size: 14, wrap: true }).value = text;
    // 整行已合并成一格，直接设完整四边框即可：
    // 合并格的边框是画在合并矩形上的，左边落在 A、右边落在 H，内部本来就没有竖线
    setRangeBorder(ws, row, 1, row, 8, FULL_BORDER);
    // 行高按文本长度估算：短的一行 30，长的自动给两行
    ws.getRow(row).height = estimateHeight(text);
  });

  // 第 8 行：累计金额 + 人民币大写，同样整串放在一格
  const totalRow = ROW.total;
  const totalAmount = toAmount(data.totalAmt);
  // 大写由 toRmbUpper 算好后直接拼进文本，不用 Excel 的 [DBNum2] 格式（WPS 下表现不一致）
  const totalText = `至本月累计进度金额：${formatAmount(
    totalAmount,
  )} 元（大写）：${toRmbUpper(totalAmount)}`;
  ws.mergeCells(totalRow, 1, totalRow, 8);
  setCellStyle(ws, totalRow, 1, { size: 14, wrap: true }).value = totalText;
  setRangeBorder(ws, totalRow, 1, totalRow, 8, FULL_BORDER);
  ws.getRow(totalRow).height = estimateHeight(totalText);

  // ===== 4. 签名行（外框之外，留白给手写签字） =====
  // A:C 放编制人，D:H 放复核人，两段都不设边框
  ws.mergeCells(ROW.sign, 1, ROW.sign, 3);
  ws.mergeCells(ROW.sign, 4, ROW.sign, 8);
  setCellStyle(ws, ROW.sign, 1, { size: 14 }).value = "编制人：";
  setCellStyle(ws, ROW.sign, 4, { size: 14 }).value = "复核人：";
  ws.getRow(ROW.sign).height = 36;

  return ws;
}

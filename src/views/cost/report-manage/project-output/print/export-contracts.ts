import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import dayjs from "dayjs";
import { buildCoverSheet } from "./sheet-cover";
import { toCoverData, type CoverExportOptions } from "./export-cover";
import { buildDetailSheet } from "./sheet-detail";
import { buildSheetName } from "./sheet-name";
import type { MaterialRecvSumGroup } from "./types";

type Workbook = ExcelJS.Workbook;

/** 合同编号等文本里不允许出现在文件名中的字符（与 sheet 名同一批） */
const INVALID_FILE_CHARS = /[\\/:*?"<>|]/g;

/** 文件名清洗：去掉非法字符与首尾空格，空串时回退占位名 */
const safeFileName = (text?: string | null, fallback = "未命名"): string => {
  const cleaned = String(text ?? "")
    .replace(INVALID_FILE_CHARS, "")
    .trim();
  return cleaned || fallback;
};

/** 期间文字：yyyy-MM → 2026年12月 */
const toPeriodText = (endMonth?: string): string =>
  dayjs(endMonth).isValid() ? dayjs(endMonth).format("YYYY年M月") : "";

/**
 * 合同文件名：合同编号(产值期间)，如 HARJ-PXXM-GC-2026-007(2026年12月)
 * 编号/期间各自清洗非法字符；编号为空时回退「未命名」占位
 */
const contractFileName = (row: any, endMonth?: string): string => {
  const conNo = safeFileName(row?.conSysNo);
  const period = safeFileName(toPeriodText(endMonth), "");
  return period ? `${conNo}(${period})` : conNo;
};

/**
 * 单个合同 → 一个工作簿（两张 sheet：封面 + 明细）
 *
 * sheet 顺序固定：01封面 → 02明细，打印时按 sheet 顺序连续出纸，
 * 同一合同的封面/明细天然相邻。
 *
 * @param row    列表行（封面数据 + 明细的合同名称/编号/供应商上下文）
 * @param groups 该合同的明细分组数据（getMaterialRecvSumReport 返回）
 * @param options 单位 / 期间 / 文件名等导出上下文
 */
const buildContractWorkbook = (
  row: any,
  groups: MaterialRecvSumGroup[],
  options: CoverExportOptions = {},
): Workbook => {
  const workbook = new ExcelJS.Workbook();
  buildCoverSheet(workbook, toCoverData(row, options), buildSheetName(1, "封面", row?.conSysNo));
  buildDetailSheet(
    workbook,
    {
      conName: row?.conName,
      conSysNo: row?.conSysNo,
      supName: row?.supName,
      periodText: dayjs(options.endMonth).isValid()
        ? dayjs(options.endMonth).format("YYYY年M月")
        : "",
      amountType: options.amountType, // 金额类型：决定明细表数值列（1产值/2应付）
      groups,
    },
    buildSheetName(2, "明细", row?.conSysNo),
  );
  return workbook;
};

/**
 * 单个合同导出：封面 + 明细 打成一个 xlsx 文件下载
 *
 * @param row     列表行
 * @param groups  该合同的明细分组数据
 * @param options 单位 / 期间；fileName 不传时按「合同编号(产值期间)」命名
 * @returns true 表示已触发下载
 */
export async function exportContractFile(
  row: any,
  groups: MaterialRecvSumGroup[],
  options: CoverExportOptions = {},
): Promise<boolean> {
  if (!row) return false;
  const workbook = buildContractWorkbook(row, groups, options);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const name = options.fileName || contractFileName(row, options.endMonth);
  saveAs(blob, `${name}.xlsx`);
  return true;
}

/**
 * 批量导出：每个合同一个 xlsx（封面 + 明细），全部打进一个 zip 下载
 *
 * 为什么打包成 zip：
 *   ExcelJS 一次 writeBuffer 只能产出一个工作簿；「一合同一文件」的语义下
 *   只能逐个生成再由前端压缩，jszip 纯前端打包，不需要后端参与。
 *
 * @param rows       已勾选的列表行
 * @param groupsList 与 rows 一一对应的明细分组数据（调用方逐合同请求后按序传入）
 * @param options    单位 / 期间；fileName 不传时按「制表_yyyy-MM-DD_N份」命名
 * @returns true 表示已触发下载
 */
export async function exportContractsZip(
  rows: any[],
  groupsList: MaterialRecvSumGroup[][],
  options: CoverExportOptions = {},
): Promise<boolean> {
  if (!rows || rows.length === 0) return false;

  // 按需加载 jszip，不放在页面初始包里（与 exceljs 的加载策略一致）
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  // 逐合同构建工作簿并序列化进 zip，文件名 = 合同编号(产值期间)，
  // 同名文件（同合同重复勾选等极端情况）追加序号避免 zip 内互相覆盖
  const usedNames = new Set<string>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const workbook = buildContractWorkbook(row, groupsList[i] || [], options);
    const buffer = await workbook.xlsx.writeBuffer();
    let fileName = contractFileName(row, options.endMonth);
    if (usedNames.has(fileName)) {
      fileName = `${fileName}_${i + 1}`;
    }
    usedNames.add(fileName);
    zip.file(`${fileName}.xlsx`, buffer);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const name =
    options.fileName || `制表_${dayjs().format("YYYY-MM-DD")}_${rows.length}份`;
  saveAs(blob, `${name}.zip`);
  return true;
}

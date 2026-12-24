/**
 * Excel 工作表命名工具
 *
 * Excel 对 sheet 名有硬限制，不加处理会直接抛错或生成打不开的文件：
 *   1. 最长 31 个字符
 *   2. 不能包含 \ / ? * [ ] :
 *   3. 不能为空、不能以单引号开头或结尾、不能叫 "History"
 * 合同编号里经常带 /（如 SCJX/2026/012），所以必须清洗。
 */

/** sheet 名里的非法字符 */
const INVALID_CHARS = /[\\/?*[\]:]/g;
/** Excel 允许的最大长度 */
const MAX_LENGTH = 31;

/**
 * 生成工作表名：{序号}{类型}-{合同编号}
 *
 * @example
 * buildSheetName(1, "封面", "HARJ-PXXM-GC-2026-007") // 01封面-HARJ-PXXM-GC-2026-007
 * buildSheetName(2, "明细", "SCJX/2026/012")          // 02明细-SCJX2026012
 * buildSheetName(3, "封面", "")                       // 03封面
 *
 * @param seq     合同序号（从 1 开始），补零到两位，保证 Excel 底栏按顺序排列
 * @param kind    表类型：封面 / 明细
 * @param suffix  合同编号，会被清洗非法字符并截断
 */
export function buildSheetName(seq: number, kind: string, suffix?: string | null): string {
  const prefix = `${String(seq).padStart(2, "0")}${kind}`;
  // 去掉非法字符和首尾空格；清洗后可能变成空串（编号全是斜杠之类的极端情况）
  const tail = String(suffix ?? "")
    .replace(INVALID_CHARS, "")
    .trim();

  // 没有可用编号时只保留前缀，避免出现 "01封面-" 这种尾巴
  const name = tail ? `${prefix}-${tail}` : prefix;
  // 超长截断：合同编号很长时只能牺牲尾部，序号和类型必须保住
  return name.slice(0, MAX_LENGTH);
}

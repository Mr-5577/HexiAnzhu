/**
 * 数字转人民币大写（财务凭证口径）
 * 项目里没有现成工具，Excel 的 [DBNum2] 格式在 WPS 下行为不一致，所以统一用这里的结果。
 */

const DIGITS = ["零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖"];
const UNITS = ["", "拾", "佰", "仟"];
const SECTIONS = ["", "万", "亿", "万亿"];

/**
 * 整数部分转中文大写
 * 按 4 位一节（个 / 万 / 亿 / 万亿）处理，节内按 仟 佰 拾 个 排位。
 */
function integerToChinese(num: number): string {
  const str = String(Math.floor(num));
  const len = str.length;
  let result = "";
  // 是否积压了一个待补的"零"（连续的 0 只补一个）
  let pendingZero = false;

  for (let i = 0; i < len; i++) {
    const digit = Number(str[i]);
    const pos = len - 1 - i;
    const unitIdx = pos % 4; // 节内位：0=个 1=拾 2=佰 3=仟
    const sectionIdx = Math.floor(pos / 4); // 节序号：0=个级 1=万级 2=亿级

    if (digit === 0) {
      pendingZero = true;
      if (unitIdx === 0) {
        // 走到一节的末位：只要本节有非零数字，就要补上"万/亿"
        const from = Math.max(i - 3, 0);
        let hasNonZero = false;
        for (let k = from; k <= i; k++) {
          if (str[k] !== "0") {
            hasNonZero = true;
            break;
          }
        }
        if (hasNonZero) result += SECTIONS[sectionIdx] || "";
      }
      continue;
    }

    if (pendingZero && result) result += DIGITS[0];
    pendingZero = false;
    result += DIGITS[digit] + UNITS[unitIdx];
    if (unitIdx === 0) result += SECTIONS[sectionIdx] || "";
  }

  return result;
}

/**
 * 数字转人民币大写
 * @example toRmbUpper(11000000) // 壹仟壹佰万元整
 * @example toRmbUpper(100.05)   // 壹佰元零伍分
 */
export function toRmbUpper(amount: number | string | null | undefined): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "";
  if (num === 0) return "零元整";

  const negative = num < 0;
  const cents = Math.round(Math.abs(num) * 100);
  const yuan = Math.floor(cents / 100);
  const jiao = Math.floor((cents % 100) / 10);
  const fen = cents % 10;

  let text = "";
  if (yuan > 0) text += integerToChinese(yuan) + "元";

  if (jiao === 0 && fen === 0) {
    text += "整";
  } else {
    if (jiao > 0) text += DIGITS[jiao] + "角";
    // 元位有值但角位为 0 时，分位前要补"零"（如 100.05 → 壹佰元零伍分）
    else if (yuan > 0) text += "零";

    if (fen > 0) text += DIGITS[fen] + "分";
    // 有角无分收"整"（如 1.50 → 壹元伍角整）
    else if (jiao > 0) text += "整";
  }

  return (negative ? "负" : "") + text;
}

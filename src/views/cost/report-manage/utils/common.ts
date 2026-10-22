import {
  toBig,
  roundBy,
  formatThousandWithPlaces,
  BigNumber,
} from "@/utils/big-number";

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

/** 报表管理-预警枚举 */
export const warnEnum = [
  { label: "红色预警", value: 0, type: "danger", color: "#FF0000" },
  { label: "黄色预警", value: 1, type: "warning", color: "#E6A23C" },
  { label: "绿色预警", value: 2, type: "success", color: "#67C23A" },
];

/** 报表管理-业务板块-枚举 */
export const segEnum = [
  { value: "ALL", label: "全部" },
  { value: "DC", label: "地产" },
  { value: "JZ", label: "建筑" },
];
/**
 * 审批状态 枚举
 */
export const reportStatusEnum = [
  { value: 0, label: "草稿", type: "info" },
  { value: 10, label: "审批中", type: "primary" },
  { value: 40, label: "已审批", type: "success" },
  { value: 80, label: "作废", type: "warning" },
  { value: 99, label: "其他", type: "info" },
];
/**
 * 汇总顶层金额分类
 * @param treeData 顶层节点数组
 * @param decimal 保留小数位数
 * @returns 四个统计卡片数据
 */

/** 土地类顶层科目编码（固定） */
const LAND_CODES = new Set(["201"]);

/** 工程类顶层科目编码（固定） */
const ENGINEERING_CODES = new Set(["202"]);

/**
 * 费用类中需要【独立成行】的已知顶层科目编码（固定口径）。
 * 除土地、工程、以及本清单之外的顶层科目，
 * 一律合并进费用类的「其他」，保证未来新增科目不会漏统计。
 * 102:房屋退款 203:销售费用 204:管理费用 205:税费 206:财务费用
 * 207:总公司咨询费 208:物业管理费
 */
const EXPENSE_DETAIL_CODES = new Set([
  "102",
  "203",
  "204",
  "205",
  "206",
  "207",
  "208",
]);

/** 「其他」的编码/名称（沿用原 210 口径） */
const OTHER_CODE = "210";
const OTHER_NAME = "其他";

/**
 * 财务支付  汇总统计卡片数据
 *
 * 计算口径：
 * 1. 土地类：固定取顶层科目 201（LAND_CODES）
 * 2. 工程类：固定取顶层科目 202（ENGINEERING_CODES）
 * 3. 费用类：除土地、工程外的【所有】顶层科目一律计入费用，
 *    避免新增科目（如 402/701/702 及未来新编码）漏统计。
 *    费用类中，编码命中 EXPENSE_DETAIL_CODES 的科目【独立成行】展示明细；
 *    其余全部合并到虚拟行「其他」（OTHER_CODE / OTHER_NAME）。
 *
 * 恒等关系：
 *   all = land + engineering + expense
 *   expense = Σ(EXPENSE_DETAIL_CODES 明细) + 「其他」
 *
 * @param treeData 树形结构数据（仅遍历顶层节点，各月金额已由子节点递归汇总到 total）
 * @param decimal  保留小数位数（万元 4 位 / 元 2 位，由调用方按单位传入）
 * @returns { all, land, engineering, expense, expenseDetails }
 *          - all/land/engineering/expense：已格式化的千分位字符串
 *          - expenseDetails：费用类明细，金额已格式化，按 sub_code 升序
 */
export function getSummaryData(treeData: any[], decimal = 2) {
  // 三大类累加器，使用 BigNumber 避免浮点误差
  let landTotal = new BigNumber(0);
  let engineeringTotal = new BigNumber(0);
  let expenseTotal = new BigNumber(0);

  /**
   * 费用类明细聚合表，key 为「展示编码」：
   * - 命中 EXPENSE_DETAIL_CODES → key = 原 sub_code，独立成行
   * - 未命中 → key = OTHER_CODE，合并到「其他」
   * 注意：该 Map 是由 treeData 动态构建的虚拟聚合结果，
   * 与接口是否真实返回 OTHER_CODE 这个节点无关；
   * 只要存在「其他类」科目，就会自动生成「其他」这一行。
   */
  const expenseDetailMap = new Map<
    string,
    { sub_name: string; sub_code: string; total: BigNumber }
  >();

  treeData.forEach((node) => {
    const code = String(node.sub_code);
    const amount = toBig(node.total);

    // 1. 土地类：固定编码 201，直接累加后跳过
    if (LAND_CODES.has(code)) {
      landTotal = landTotal.plus(amount);
      return;
    }

    // 2. 工程类：固定编码 202，直接累加后跳过
    if (ENGINEERING_CODES.has(code)) {
      engineeringTotal = engineeringTotal.plus(amount);
      return;
    }

    // 3. 兜底：除土地、工程外，全部计入费用（保证不遗漏任何新科目）
    expenseTotal = expenseTotal.plus(amount);

    // 已知费用明细独立成行；其余（209/211/402/701/702/未来新编码）统一并入「其他」
    const detailCode = EXPENSE_DETAIL_CODES.has(code) ? code : OTHER_CODE;
    const detailName = EXPENSE_DETAIL_CODES.has(code)
      ? node.sub_name
      : OTHER_NAME;

    // 累加到对应明细行；「其他」行可能由多个编码共同累加
    const existing = expenseDetailMap.get(detailCode);
    if (existing) {
      existing.total = existing.total.plus(amount);
    } else {
      expenseDetailMap.set(detailCode, {
        sub_name: detailName,
        sub_code: detailCode,
        total: amount,
      });
    }
  });

  // 费用明细：按 sub_code 升序排序，并对金额做四舍五入 + 千分位格式化
  const expenseDetails = Array.from(expenseDetailMap.values())
    .sort((a, b) => String(a.sub_code).localeCompare(String(b.sub_code)))
    .map((item) => ({
      sub_name: item.sub_name,
      sub_code: item.sub_code,
      total: formatThousandWithPlaces(roundBy(item.total, decimal), decimal),
    }));

  // 三大类金额统一按 decimal 位四舍五入
  const land = roundBy(landTotal, decimal);
  const engineering = roundBy(engineeringTotal, decimal);
  const expense = roundBy(expenseTotal, decimal);
  // 合计使用原始未 round 的 BigNumber 相加，避免 round 误差累积
  const all = roundBy(
    landTotal.plus(engineeringTotal).plus(expenseTotal),
    decimal,
  );

  return {
    all: formatThousandWithPlaces(all, decimal), // 合计（土地 + 工程 + 费用）
    land: formatThousandWithPlaces(land, decimal), // 土地类
    engineering: formatThousandWithPlaces(engineering, decimal), // 工程类
    expense: formatThousandWithPlaces(expense, decimal), // 费用类（含「其他」）
    expenseDetails, // 费用类明细（金额已格式化，按 sub_code 升序）
  };
}

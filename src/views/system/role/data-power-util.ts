/**
 * 角色数据权限页面的公共逻辑。
 *
 * <h3>为什么需要这些处理</h3>
 * 已删除/离职的授权对象身上同样挂着历史业务数据，后端已放开对目标对象的 is_del 过滤：
 * 已有授权行的对象照常返回（`isDelTarget = true`），但**不允许新勾选**（避免把历史垃圾节点重新授权）。
 * 前端据此做两件事：名称后追加「（已删除）」/「（离职）」、容器节点禁用勾选框。
 */

export interface PowerTargetNode {
  id?: number | null;
  isDelTarget?: boolean | null;
  children?: PowerTargetNode[];
  [key: string]: unknown;
}

/**
 * 勾选框是否禁用：已删除/离职、且当前没有授权行（id <= 0，多为仅为树连通性补出的祖先容器）。
 * <p>已有授权行（id > 0）的已删对象必须保持可操作，否则无法取消授权。</p>
 *
 * @param row 授权树/列表的一行
 * @return true 表示禁用
 */
export const isPowerCheckboxDisabled = (row?: PowerTargetNode | null): boolean =>
  row?.isDelTarget === true && !(Number(row?.id) > 0);

/**
 * 递归给已删除/离职对象的名称追加后缀，便于管理员区分。
 *
 * @param nodes   后端返回的树/列表
 * @param nameKey 名称字段名（orgName / majorName / empName）
 * @param suffix  后缀文案，人员维度传「（离职）」，其余传默认「（已删除）」
 * @return 新的树/列表（不修改入参）
 */
export const markPowerTargetNames = <T extends PowerTargetNode>(
  nodes: T[] | null | undefined,
  nameKey: string,
  suffix = "（已删除）"
): T[] =>
  (nodes || []).map((node) => {
    const marked:any = { ...node } as T & Record<string, unknown>;
    if (node.isDelTarget === true) {
      marked[nameKey] = `${node[nameKey] ?? ""}${suffix}`;
    }
    if (node.children) {
      marked.children = markPowerTargetNames(node.children as T[], nameKey, suffix);
    }
    return marked as T;
  });

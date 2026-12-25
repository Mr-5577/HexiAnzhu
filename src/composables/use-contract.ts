import { normalizeCode } from "@/utils/common";
import {
  ClassificationNode,
  getClassificationPath,
  queryClassificationNode,
} from "@/utils/tree";
import { MaybeRef } from "vue";

/**
 * 判断是否为建安分类
 * @param tree 分类树数据（支持 ref）
 * @param nodeId 节点ID
 * @returns 是否为建安分类
 */
export function isJianAnByConType(
  tree: MaybeRef<ClassificationNode[]>,
  nodeId: string | number | null | undefined
): boolean {
  const resType = queryClassificationNode(tree, nodeId, {
    targetLevel: 1,
    idField: 'id',
    pidField: 'pid',
    codeField: 'conTypeCode',
    nameField: 'conTypeName',
    childrenField: 'children',
  });

  if (resType.code === null) return false;

  // ✅ 两边都归一化，防止 "03" !== "3"
  return normalizeCode(resType.code) === normalizeCode("02");
}

/**
 * 内部公共方法：按节点ID找到选中节点，取该节点自身的 isNeedCost
 * @param tree 树形或扁平数据（支持 ref）
 * @param nodeId 节点ID
 * @param nameField 名称字段名（仅用于内部路径结果，不参与判定）
 */
function isNeedCostByNodeId(
  tree: MaybeRef<ClassificationNode[]>,
  nodeId: string | number | null | undefined,
  nameField: string
): boolean {
  if (nodeId == null) return false;

  // 取「根 → 选中节点」的路径，末位即选中节点本身
  const path = getClassificationPath(tree, nodeId, {
    idField: "id",
    pidField: "pid",
    nameField,
    childrenField: "children",
  });
  const targetNode = path[path.length - 1]?.node;

  // 只取选中节点自身的 isNeedCost，未配置则视为不允许
  return targetNode?.isNeedCost === true;
}

/**
 * 判断合同分类是否允许成本分摊
 * @param tree 分类树数据（支持 ref）
 * @param nodeId 节点ID
 * @returns 是否允许成本分摊（选中节点自身 isNeedCost === true）
 */
export function isNeedCostByConType(
  tree: MaybeRef<ClassificationNode[]>,
  nodeId: string | number | null | undefined
): boolean {
  return isNeedCostByNodeId(tree, nodeId, "conTypeName");
}

/**
 * 判断费用类型是否允许财务分摊
 * @param tree 费用类型数据（树形或扁平都可，支持 ref）
 * @param nodeId 节点ID
 * @returns 是否允许分摊（选中节点自身 isNeedCost === true）
 */
export function isNeedAllocByFinaType(
  tree: MaybeRef<ClassificationNode[]>,
  nodeId: string | number | null | undefined
): boolean {
  return isNeedCostByNodeId(tree, nodeId, "finaTypeName");
}
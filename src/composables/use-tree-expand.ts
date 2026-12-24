import { nextTick, ref, unref, type Ref } from "vue";
import { ElMessage } from "element-plus";
import { calcMaxDepth } from "@/utils/common";

/** 全部展开 */
export const TREE_EXPAND_ALL = 999;
/** 全部收起 */
export const TREE_COLLAPSE_ALL = 0;

export interface TreeExpandOptions {
  /** 初始展开层级，默认 0（全部收起） */
  initialLevel?: number;
  /** 数据刷新后重置到的层级，默认与 initialLevel 一致 */
  resetLevel?: number;
  /** 表格实例未就绪时的提示文案，不传则静默返回 */
  emptyMessage?: string;
}

/**
 * 树形表格的层级展开控制
 *
 * 与 `LevelControls` 组件配合使用：
 * - `maxDepth` 传给组件的 `max-depth`，决定渲染几个层级按钮
 * - `expandLevel` 传给组件的 `model-value`，用于高亮当前层级
 * - 组件的 `@change` 绑定 `handleExpandLevel`
 * - 表格数据刷新后调用 `resetExpand()`，会重算层级并回到 `resetLevel`
 *
 * @param tableRef 表格实例（需暴露 expandAll / collapseAll / expandToLevel）
 * @param tableData 树形数据，用于计算最大层级
 * @param options 初始层级 / 刷新后重置层级，默认均为 0（全部收起）
 */
export const useTreeExpand = (
  tableRef: Ref<any>,
  tableData: Ref<any[]>,
  options: TreeExpandOptions = {},
) => {
  const initialLevel = options.initialLevel ?? TREE_COLLAPSE_ALL;
  const resetLevel = options.resetLevel ?? initialLevel;

  // 当前展开层级：999-全部展开，0-全部收起，1~N-展开到对应层级
  const expandLevel = ref(initialLevel);
  const maxDepth = ref(0);

  // 切换展开层级
  const handleExpandLevel = (level: number) => {
    const table = unref(tableRef);
    // 配了 emptyMessage 时，表格未就绪或没数据都给出提示
    if (!table || (options.emptyMessage && !unref(tableData)?.length)) {
      if (options.emptyMessage) ElMessage.warning(options.emptyMessage);
      return;
    }
    expandLevel.value = level;
    if (level === TREE_EXPAND_ALL) {
      table.expandAll?.();
    } else if (level === TREE_COLLAPSE_ALL) {
      table.collapseAll?.();
    } else {
      table.expandToLevel?.(level);
    }
  };

  // 数据变化后重算最大层级，并修正越界的已选层级
  const updateMaxDepth = () => {
    maxDepth.value = Math.max(0, calcMaxDepth(unref(tableData) || []));
    if (expandLevel.value > maxDepth.value) {
      expandLevel.value = maxDepth.value > 0 ? 1 : TREE_COLLAPSE_ALL;
    }
  };

  // 数据刷新后：重算层级并回到 resetLevel
  const resetExpand = async () => {
    await nextTick();
    updateMaxDepth();
    if (maxDepth.value > 0) {
      expandLevel.value = Math.min(resetLevel, maxDepth.value);
      await nextTick();
      handleExpandLevel(expandLevel.value);
    }
  };

  return {
    expandLevel,
    maxDepth,
    handleExpandLevel,
    updateMaxDepth,
    resetExpand,
  };
};

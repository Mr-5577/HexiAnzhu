import { computed, ref } from "vue";

/**
 * 产值打印上下文
 * 由「项目产值概览」在查询时写入，供「批量制表」出表时使用（期间 / 单位 / 项目）。
 */
export interface OutputPrintContext {
  /** 业务板块 */
  segId?: number;
    /** 项目 */
    projId?: number;
  /** 截止月份（YYYY-MM），即产值审批期间 */
  endMonth?: string;
  /** 单位（'万元' | '元'） */
  unit?: string;
}

/**
 * 合同唯一键
 * 列表接口不返回 id，唯一标识是 conSysNo（合同编号）。
 * 兜底 conId / id 仅为防御，正常不会走到。
 */
const getRowKey = (row: any): string => {
    const val = row?.conSysNo ?? row?.conId ?? row?.id;
    return val === undefined || val === null ? "" : String(val);
};

/**
 * 已选合同集合（模块作用域 = 单例）
 *
 * 为什么不用表格自身的勾选状态：
 * 概览列表是前端分页（v-model 只喂当前页数据），切页后 vxe 的 checkbox 记录会被清掉，
 * 勾选无法跨页保留。把选中态提到组件之外，页面怎么翻、tab 怎么切都不受影响。
 *
 * 为什么用 Map 而不是 Set：
 * 「批量制表」要直接渲染已选合同的行数据，存快照就不必回查概览的 tableData
 * （概览重新查询后 tableData 会被替换，回查会拿到错的数据）。
 */
const selectedMap = ref<Map<string, any>>(new Map());

/** 出表上下文（期间 / 单位），仅由概览写入 */
const context = ref<OutputPrintContext>({});

export function useOutputSelection() {
  /** 已选合同行数据（按勾选顺序） */
  const selectedRows = computed(() => Array.from(selectedMap.value.values()));
  /** 已选数量 */
  const selectedCount = computed(() => selectedMap.value.size);
  /** 已选键集合，供列表渲染时快速判断 */
  const selectedKeys = computed(() => new Set(selectedMap.value.keys()));

  /** 某行是否已勾选 */
  const isSelected = (row: any): boolean =>
    selectedKeys.value.has(getRowKey(row));

  /** 覆盖式写入：换新 Map 引用，保证依赖一定能感知变化 */
  const commit = (next: Map<string, any>) => {
    selectedMap.value = next;
  };

  /** 勾选一行 */
  const addRow = (row: any) => {
    const key = getRowKey(row);
    if (!key) return;
    const next = new Map(selectedMap.value);
    next.set(key, { ...row });
    commit(next);
  };

  /** 取消一行 */
  const removeRow = (row: any) => {
    const key = getRowKey(row);
    if (!key || !selectedMap.value.has(key)) return;
    const next = new Map(selectedMap.value);
    next.delete(key);
    commit(next);
  };

  /** 切换一行 */
  const toggleRow = (row: any) => {
    if (isSelected(row)) removeRow(row);
    else addRow(row);
  };

  /** 批量勾选（全选当前页） */
  const addRows = (rows: any[]) => {
    const next = new Map(selectedMap.value);
    (rows || []).forEach((row) => {
      const key = getRowKey(row);
      if (key) next.set(key, { ...row });
    });
    commit(next);
  };

  /** 批量取消 */
  const removeRows = (rows: any[]) => {
    const next = new Map(selectedMap.value);
    (rows || []).forEach((row) => {
      const key = getRowKey(row);
      if (key) next.delete(key);
    });
    commit(next);
  };

    /** 清空全部已选 */
    const clear = () => commit(new Map());

  /** 写入出表上下文 */
  const setContext = (ctx: OutputPrintContext) => {
    context.value = { ...ctx };
  };

  return {
    selectedRows,
    selectedCount,
    selectedKeys,
    isSelected,
    addRow,
    removeRow,
    toggleRow,
        addRows,
        removeRows,
        clear,
        context,
        setContext,
    };
}

<!-- 选择科目弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择分摊科目" width="1100px" :confirm-loading="confirmLoading"
    :confirm-text="'确定'" @confirm="handleConfirm" @close="handleClose">
    <div class="subject-select-wrapper">
      <div class="content-area">
        <!-- 左侧：树形结构 -->
        <div class="tree-area">
          <div class="tree-header">
            <span class="tree-title">成本科目</span>
            <div class="tree-actions">
              <!-- 新增搜索框 -->
              <el-input v-model="searchKeyword" placeholder="搜索科目" clearable prefix-icon="Search"
                style="width: 180px; margin-right: 8px;" @input="handleSearch" />
              <el-button size="small" type="primary" link @click="handleExpandAll">
                展开
              </el-button>
              <el-button size="small" type="primary" link @click="handleCollapseAll">
                收起
              </el-button>
            </div>
          </div>
          <div class="tree-wrapper" v-loading="treeLoading">
            <el-tree ref="treeRef" :data="treeData" :props="treeProps" node-key="id" show-checkbox
              :default-expanded-keys="defaultExpandedKeys" @check="handleTreeCheck" :filter-node-method="filterNode">
              <template #default="{ data }">
                <span class="tree-node">
                  <span class="node-label">{{ data.subName }}</span>
                  <!-- <span class="node-code" v-if="data.subCode">
                    ({{ data.subCode }})
                  </span> -->
                </span>
              </template>
            </el-tree>
          </div>
          <div class="tree-footer">
            <span>已选：{{ selectedLeafCount }} 个科目</span>
          </div>
        </div>

        <!-- 右侧：树形表格展示已选科目 -->
        <div class="table-area">
          <div class="table-header">
            <span class="table-title">已选科目</span>
            <span v-if="isShowAllocRatio && selectedLeafIds.size > 0" class="ratio-sum"
              :class="ratioSumValid ? 'is-ok' : 'is-warn'">
              分摊比例合计：{{ formatThousandWithPlaces(ratioSum, 2) }}%
            </span>
          </div>
          <div class="table-wrapper">
            <vxe-editable-table ref="subVxeTableRef" v-model="selectedTreeTableData" :columns="tableColumns"
              :rowKey="'id'" :loading="tableLoading" :height="'450px'" :readonly="isReadonly" :pagination="false"
              :treeConfig="treeConfig" @data-change="handleRatioDataChange">
              <template #action="{ row }">
                <el-button v-if="row.isSelected" size="small" type="danger" text @click="handleRemoveRow(row)">
                  移除
                </el-button>
                <span v-else style="color: #c0c4cc; font-size: 12px">-</span>
              </template>
            </vxe-editable-table>
          </div>
        </div>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick, shallowRef } from "vue";
import { ElMessage, formatter } from "element-plus";
import type { ElTree } from "element-plus";
import { costAllocationApi } from "@/api/cost/contract-manage/cost-allocation-api";
import { costCategoryApi } from "@/api/cost/master-data/cost-category-api";
import { buildTree, normalizeSubjectList } from "@/utils/tree";
import { filterReservedCost, filterTreeByIds } from "./helpers";
import { bigSum, formatPercent, formatThousandWithPlaces, roundToTwo, toBig } from "@/utils/big-number";

// Props
interface Props {
  modelValue: boolean;
  projectId?: number | undefined;
  selectedSubIds?: number[]; // 外部已选中的科目ID列表
  segId?: number | undefined;
  isShowAllocRatio?: boolean;
  selectedSubjects?: any[], //  含分摊比例的已选数据，用于回显比例
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  projectId: undefined,
  selectedSubIds: () => [],
  segId: undefined,
  isShowAllocRatio: false,
  selectedSubjects: () => [], //  含分摊比例的已选数据，用于回显比例
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [data: any[], detailList: any[]];
}>();

// 树节点接口（用于el-tree展示）
interface TreeNode {
  id: number;
  pid: number;
  subCode: string;
  subName: string;
  subLevel: number;
  idPath: string;
  ctrlMode: number;
  isEnabled: boolean;
  busiSegId: number;
  allocRule: string;
  busiSegName?: string;
  segName?: string;
  allocRuleName?: string;
  remark?: string;
  children?: TreeNode[];
  // 扩展字段
  parentId?: number; // 父节点ID，用于快速查找
  allocRatio?: number; // 分摊比例
}

// 表格树节点
interface TableTreeNode extends TreeNode {
  isSelected: boolean;
  isPartialSelected: boolean;
  hasChildren: boolean;
  children?: TableTreeNode[];
}

// ---------- 响应式数据 ----------
const subVxeTableRef = ref();
const goalCostDetailList = ref([]);
const treeData = ref<TreeNode[]>([]);
const treeLoading = ref(false);
const dialogVisible = ref(props.modelValue);
const confirmLoading = ref(false);
const tableLoading = ref(false);
const searchKeyword = ref("");

// Tree ref
const treeRef = ref<InstanceType<typeof ElTree>>();

// 默认展开的节点
const defaultExpandedKeys = ref<number[]>([]);
const defaultExpandedTableKeys = ref<number[]>([]);

// Tree 配置
const treeProps = {
  children: "children",
  label: "subName",
};
// ---------- 树形配置 ----------
const treeConfig = {
  childrenField: 'children',
  hasChildrenField: 'hasChildren',
  expandAll: true,
  accordion: false,
}

// 存储选中的节点ID集合
const selectedNodeIds = ref<Set<number>>(new Set());
// 存储所有被选中的叶子节点ID（用于统计）
const selectedLeafIds = ref<Set<number>>(new Set());

// 节点映射（id -> TreeNode）
const nodeMap = ref<Map<number, TreeNode>>(new Map());
// 后代缓存（id -> 所有后代id列表）
const descendantsCache = ref<Map<number, number[]>>(new Map());
// table 是否只读，（isShowAllocRatio为true）显示分摊比例时为 false，可以编辑
const isReadonly = computed(() => !props.isShowAllocRatio);
// ---------- 表格列配置 ----------
const tableColumns = computed(() => {
  let baseColumns = [
    { type: "index", label: "序号", width: 70 },
    { prop: "subName", label: "科目名称", minWidth: 200, treeNode: true, align: "left", editable: false },
    { prop: "subCode", label: "科目编码", width: 100, editable: false },
    { prop: "subLevel", label: "层级", width: 80, editable: false },
    {
      prop: "allocRatio", label: "分摊比例", width: 120,
      editable: true,
      editType: "number",
      min: 0,
      max: 100,
      numberType: 'float',
      digits: 2,
      formatter: (val) => formatPercent(val, false),
      // 只有叶子节点（无子节点）可编辑
      disabled: (row: any) => !!(row?.hasChildren || (row?.children && row.children.length > 0)),
      disabledTip: "仅末级节点可编辑分摊比例",
      headerTip: { content: "仅末级科目可填写分摊比例，父级科目自动汇总" },
      editRules: [
        {
          field: "allocRatio",
          required: true,
          message: "请输入分摊比例",
        },
      ],
    },
    // { label: "操作", width: 90, slots: { default: "action" } },
  ]
  if (props.isShowAllocRatio) {
    return baseColumns;
  } else {
    // 隐藏分摊比例列
    baseColumns = baseColumns.filter((item) => item.prop !== 'allocRatio')
    return baseColumns;
  }
})

// ---------- 分摊比例存储 ----------
// 用普通对象 + 整体替换，保证 computed 能追踪变化
const ratioMap = ref<Record<number, number>>({});

// 读取
const getRatio = (id: number): number => {
  const v = ratioMap.value[id];
  return v === undefined ? 0 : roundToTwo(v);
};

// 写入（整体替换触发响应式）
const setRatio = (id: number, val: any) => {
  ratioMap.value = { ...ratioMap.value, [id]: roundToTwo(val) };
};

// 已选叶子节点比例合计（BigNumber 求和，返回 number）
const ratioSum = computed<number>(() => {
  const list: number[] = [];
  for (const id of selectedLeafIds.value) {
    list.push(getRatio(id));
  }
  return bigSum(list).toNumber();
});
// 合计是否为 100%（用 BigNumber 比较，规避 99.9999 这类浮点边界）
const ratioSumValid = computed(() => toBig(ratioSum.value).eq(100));
/**
 * 回填外部保存的分摊比例到 ratioMap。
 * 必须在 setCheckedKeys 之前调用：
 * handleTreeCheck -> buildTableTree 会通过 getRatio(id) 读取 ratioMap 来填充表格的 allocRatio。
 */
const fillRatiosFromProps = () => {
  const ratioObj: Record<number, number> = {};

  const walk = (nodes: any[]) => {
    for (const node of nodes) {
      if (node?.id != null && node.allocRatio != null) {
        ratioObj[node.id] = roundToTwo(node.allocRatio);
      }
      if (node.children?.length) {
        walk(node.children);
      }
    }
  };

  if (props.selectedSubjects?.length) {
    walk(props.selectedSubjects);
  }

  if (Object.keys(ratioObj).length > 0) {
    // 整体替换，触发 ratioMap 响应式
    ratioMap.value = ratioObj;
  }
};

/**
 * 从外部 props 中提取选中科目ID。
 * selectedSubjects 优先，兼容旧的 selectedSubIds。
 */
const getSelectedIdsFromProps = (): number[] => {
  if (props.selectedSubjects?.length) {
    const ids: number[] = [];
    const walk = (nodes: any[]) => {
      for (const node of nodes) {
        if (node?.id != null) ids.push(node.id);
        if (node.children?.length) walk(node.children);
      }
    };
    walk(props.selectedSubjects);
    return ids;
  }
  // 返回选中的 props.selectedSubIds 或 []
  return props.selectedSubIds || [];
};
/**
 * 自底向上重算：父节点 = 直接子节点之和
 * 叶子节点保留自身值（并 round 到 2 位）
 * 最终整体回写 ratioMap，触发 ratioSum / 表格刷新
 */
const recalcRatios = (nodes: TableTreeNode[]) => {
  const newMap: Record<number, number> = { ...ratioMap.value };

  const walk = (list: TableTreeNode[]) => {
    for (const node of list) {
      if (node.children && node.children.length > 0) {
        walk(node.children);
        // bigSum 内部用 BigNumber 累加，避免 0.1 + 0.2 问题
        const sumBN = bigSum(node.children.map((c) => c.allocRatio ?? 0));
        const sumVal = roundToTwo(sumBN);
        node.allocRatio = sumVal;
        newMap[node.id] = sumVal;
      } else {
        const v = roundToTwo(node.allocRatio ?? 0);
        node.allocRatio = v;
        newMap[node.id] = v;
      }
    }
  };

  walk(nodes);
  ratioMap.value = newMap;
};
// 分摊比例改变后，自动重算父节点
const handleRatioDataChange = (params: {
  row: TableTreeNode;
  field: string;
  newValue: any;
}) => {
  const { row, field, newValue } = params;
  if (field !== "allocRatio") return;

  // 1. BigNumber 归一化：非法 → 0；超范围 clamp；roundToTwo
  let bn = toBig(newValue);
  if (!bn.isFinite() || bn.isNaN()) bn = toBig(0);
  if (bn.lt(0)) bn = toBig(0);
  if (bn.gt(100)) bn = toBig(100);
  const val = roundToTwo(bn);

  // 2. 写回 row 和 ratioMap
  row.allocRatio = val;
  setRatio(row.id, val);

  // 3. 自底向上重算父节点（父节点 = 子节点之和）
  recalcRatios(selectedTreeTableData.value);

  // 4. 清缓存，防止下次勾选变化时读到旧树
  buildCache.clear();

  // 5. 通知 vxe 刷新（否则父节点单元格不重渲染）
  nextTick(() => {
    subVxeTableRef.value?.getGridRef()?.updateData?.();
  });
};


// 过滤条件：是否被选中
const filterNode = (value: string, data: TreeNode) => {
  if (!value) return true;
  return data.subName.includes(value) || (data.subCode && data.subCode.includes(value));
};
// 搜索方法（使用 el-tree 的 filter 方法）
const handleSearch = (value: string) => {
  treeRef.value?.filter(value);
};
// 右侧树形表格数据
const selectedTreeTableData = shallowRef<TableTreeNode[]>([]);

// 构建缓存
let buildCache = new Map<string, TableTreeNode[]>();

// ---------- 核心方法：从原始数据构建节点映射 ----------
const buildNodeMapFromData = (nodes: TreeNode[], parentId?: number) => {
  for (const node of nodes) {
    // 设置父节点ID
    if (parentId !== undefined) {
      node.parentId = parentId;
    }

    // 存入映射
    nodeMap.value.set(node.id, node);

    // 收集所有后代节点ID
    const collectDescendants = (n: TreeNode): number[] => {
      let ids = [n.id];
      if (n.children && n.children.length > 0) {
        for (const child of n.children) {
          ids = ids.concat(collectDescendants(child));
        }
      }
      return ids;
    };
    descendantsCache.value.set(node.id, collectDescendants(node));

    // 递归处理子节点
    if (node.children && node.children.length > 0) {
      buildNodeMapFromData(node.children, node.id);
    }
  }
};

// 清空映射
const clearNodeMap = () => {
  nodeMap.value.clear();
  descendantsCache.value.clear();
  buildCache.clear();
};

// ---------- 辅助方法 ----------
const getAllDescendantIds = (node: TreeNode): number[] => {
  return descendantsCache.value.get(node.id) || [node.id];
};

const isLeafNode = (node: TreeNode): boolean => {
  return !node.children || node.children.length === 0;
};

// 计算选中的叶子节点数量
const selectedLeafCount = computed(() => {
  return selectedLeafIds.value.size;
});

// ---------- 核心：构建右侧树形表格数据 ----------
const buildTableTree = (nodes: TreeNode[]): TableTreeNode[] => {
  if (selectedNodeIds.value.size === 0) {
    return [];
  }

  const cacheKey = Array.from(selectedNodeIds.value).sort().join(",");
  if (buildCache.has(cacheKey)) {
    return buildCache.get(cacheKey)!;
  }

  // 收集所有需要显示的节点ID（选中的节点 + 它们的父节点 + 它们的子节点）
  const displayNodeIds = new Set<number>();

  for (const id of selectedNodeIds.value) {
    const node = nodeMap.value.get(id);
    if (!node) continue;

    // 添加节点自身
    displayNodeIds.add(id);

    // 添加所有后代节点
    const descendants = getAllDescendantIds(node);
    for (const descId of descendants) {
      displayNodeIds.add(descId);
    }

    // 添加所有祖先节点
    let current = node.parentId ? nodeMap.value.get(node.parentId) : undefined;
    while (current) {
      displayNodeIds.add(current.id);
      current = current.parentId
        ? nodeMap.value.get(current.parentId)
        : undefined;
    }
  }

  // 递归构建树
  const buildTreeInternal = (nodesList: TreeNode[]): TableTreeNode[] => {
    const result: TableTreeNode[] = [];

    for (const node of nodesList) {
      if (!displayNodeIds.has(node.id)) {
        continue;
      }

      const isSelected = selectedNodeIds.value.has(node.id);
      const children = node.children ? buildTreeInternal(node.children) : [];

      // 判断是否部分选中（有子节点被选中但自身未被选中）
      let isPartialSelected = false;
      if (node.children && node.children.length > 0) {
        const descendants = getAllDescendantIds(node);
        const hasSelectedChild = descendants.some(
          (id) => selectedNodeIds.value.has(id) && id !== node.id,
        );
        if (hasSelectedChild && !isSelected) {
          isPartialSelected = true;
        }
      }

      const hasChildren = children.length > 0;

      const tableNode: TableTreeNode = {
        ...node,
        isSelected,
        isPartialSelected,
        hasChildren,
        // 从 ratioMap 回填，保证勾选变化重建时不丢失已输入值
        allocRatio: getRatio(node.id),
        children: hasChildren ? children : undefined,
      };

      // 如果没有被选中、没有部分选中、也没有子节点被保留，则跳过
      if (!isSelected && !isPartialSelected && children.length === 0) {
        continue;
      }

      result.push(tableNode);
    }

    return result;
  };

  const result = buildTreeInternal(nodes);

  // 缓存限制，防止内存溢出
  if (buildCache.size > 50) {
    const firstKey = buildCache.keys().next().value;
    buildCache.delete(firstKey);
  }
  buildCache.set(cacheKey, result);

  return result;
};

// ---------- Tree 事件处理 ----------
let isBatchUpdating = false;

const handleTreeCheck = () => {
  if (isBatchUpdating) return;

  const checkedNodes = treeRef.value?.getCheckedNodes() || [];

  // 更新选中的节点ID集合
  selectedNodeIds.value = new Set(
    checkedNodes.map((node: TreeNode) => node.id),
  );

  // 更新选中的叶子节点ID集合（用于统计）
  selectedLeafIds.value = new Set(
    checkedNodes
      .filter((node: TreeNode) => isLeafNode(node))
      .map((node: TreeNode) => node.id),
  );

  // 重新构建右侧表格数据
  selectedTreeTableData.value = buildTableTree(treeData.value);
  console.log("selectedTreeTableData", selectedTreeTableData.value);
  // 重新计算比例
  recalcRatios(selectedTreeTableData.value);
  // ===== 确保回显/重算后的比例能刷新到表格 =====
  nextTick(() => {
    subVxeTableRef.value?.getGridRef()?.updateData?.();
  });
  // 设置表格默认展开
  nextTick(() => {
    subVxeTableRef.value?.expandAll();
  });
};

// 批量更新选择状态
const batchUpdateSelection = (fn: () => void) => {
  isBatchUpdating = true;
  fn();
  isBatchUpdating = false;
  nextTick(() => {
    handleTreeCheck();
  });
};

// ---------- 树展开/收起 ----------
const handleExpandAll = () => {
  const nodes = treeRef.value?.store?.nodesMap;
  if (nodes) {
    Object.values(nodes).forEach((node: any) => {
      if (node.childNodes && node.childNodes.length > 0) {
        node.expanded = true;
      }
    });
  }
};

const handleCollapseAll = () => {
  const nodes = treeRef.value?.store?.nodesMap;
  if (nodes) {
    Object.values(nodes).forEach((node: any) => {
      if (node.childNodes && node.childNodes.length > 0) {
        node.expanded = false;
      }
    });
  }
};

// ---------- 表格操作 ----------
const handleRemoveRow = (row: TableTreeNode) => {
  batchUpdateSelection(() => {
    treeRef.value?.setChecked(row.id, false, true);
  });
};

// 获取生效的目标成本版本
const getEffectiveCostVersion = async (projId: number) => {
  try {
    const res = await costAllocationApi.getProjectCostMEnabled({ projId });
    if (res.code === 200) {
      return res.data;
    }
    return null;
  } catch (error) {
    console.error("获取目标成本版本失败：", error);
    return null;
  }
};

// ---------- 弹窗确认/关闭 ----------
const handleConfirm = () => {
  if (selectedLeafIds.value.size === 0) {
    ElMessage.warning("请先选择成本科目");
    return;
  }
  console.log("选择的列表数据", selectedTreeTableData.value);
  // 当编辑分摊比例时，进行分摊比例校验
  if (props.isShowAllocRatio) {
    // ===== 分摊比例校验（全部走 BigNumber） =====
    const leafRatios: number[] = [];
    for (const id of selectedLeafIds.value) {
      const ratio = getRatio(id);
      const bn = toBig(ratio);
      const name = nodeMap.value.get(id)?.subName || id;

      if (!bn.gt(0)) {
        ElMessage.warning(`科目「${name}」的分摊比例必须大于 0`);
        return;
      }
      if (bn.gt(100)) {
        ElMessage.warning(`科目「${name}」的分摊比例不能超过 100`);
        return;
      }
      leafRatios.push(ratio);
    }

    const totalBN = bigSum(leafRatios);
    // eq 直接接受 number，内部转 BigNumber 比较，无浮点误差
    if (!totalBN.eq(100)) {
      ElMessage.warning(
        `分摊比例总和必须等于 100%，当前为 ${formatThousandWithPlaces(totalBN.toNumber(), 2)}%`,
      );
      return;
    }
  }
  confirmLoading.value = true;

  emit("select", selectedTreeTableData.value, goalCostDetailList.value);
  handleClose();
  confirmLoading.value = false;
};

const handleClose = () => {
  dialogVisible.value = false;
};

// 重置状态
const resetState = () => {
  selectedNodeIds.value = new Set();
  selectedLeafIds.value = new Set();
  selectedTreeTableData.value = [];
  ratioMap.value = {};
  buildCache.clear();
  treeRef.value?.setCheckedKeys([]);
  defaultExpandedTableKeys.value = [];
};

// 新增方法：查找叶子节点ID
const findLeafIds = (subIds: number[]): number[] => {
  const leafIds: number[] = [];
  const subIdSet = new Set(subIds);

  function traverse(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (isLeafNode(node) && subIdSet.has(node.id)) {
        leafIds.push(node.id);
      }
      if (node.children && node.children.length > 0) {
        traverse(node.children);
      }
    }
  }

  traverse(treeData.value);
  return leafIds;
};
/**
 * 用项目科目副本的 业务归属/分摊规则 覆盖 base 树节点值。
 * 项目级口径以 h_md_cost_subject_proj 的 seg_id/alloc_rule 为权威，
 * base 仅在新建副本时作初始快照；副本未设置的节点保留 base 值兜底。
 */
const overlayCopySegToTree = (nodes: any[], copySegMap: Map<number, any>) => {
  if (!nodes?.length) return;
  nodes.forEach((node: any) => {
    // 基准科目字段名是 segId / busiSegName，先统一落到节点的 busiSegId / segName，
    // 作为项目副本未设置时的兜底显示值
    if (node.busiSegId == null && node.segId) {
      node.busiSegId = node.segId;
    }
    if (!node.segName && node.busiSegName) {
      node.segName = node.busiSegName;
    }
    const copy = copySegMap.size === 0 ? undefined : copySegMap.get(node.id);
    if (copy) {
      // 项目副本的字段是 segId / busiSegName（旧版 segName），覆盖到基准树节点
      // segId 为 0 表示项目未设置，保留基准科目兜底值
      if (copy.segId) {
        node.busiSegId = copy.segId;
        node.segName = copy.segName || copy.busiSegName || node.segName;
      }
      if (copy.allocRule != null) {
        node.allocRule = copy.allocRule;
        node.allocRuleName = copy.allocRuleName || node.allocRuleName;
      }
    }
    if (node.children?.length) {
      overlayCopySegToTree(node.children, copySegMap);
    }
  });
};

/**
 * 获取目标成本科目列表
 */
const getCostSubjectProjList = async (projectId: number) => {
  try {
    const res = await costCategoryApi.getCostSubjectProjList({
      projId: projectId,
      segId: props.segId,
      withDetail: true,
      buildTree: true,
    });
    console.log("目标成本科目列表：", res);
    if (res.code === 200) {
      // 带 buildTree 时返回的 id 即科目ID且不含 subId，统一归一化后再按 subId 使用
      const list = normalizeSubjectList(res.data || []);
      // 提取所有 subId，并按项目副本构建 业务归属/分摊规则 映射
      // （项目级口径以副本 seg_id/alloc_rule 为权威，base 仅作新建副本时的初始快照）
      const subIds: any = new Set(list.map((item: any) => item.subId));
      const copySegMap = new Map<number, any>();
      list.forEach((item: any) => {
        if (item.segId || item.allocRule != null) {
          copySegMap.set(item.subId, item);
        }
      });
      // 获取基础成本科目列表
      const costSubjectsRes = await costCategoryApi.getCostSubjectBase({
        isWithParent: true,
      });
      if (costSubjectsRes.code === 200) {
        // 构建树形数据
        const rawTreeData = costSubjectsRes.data || [];
        const subTreeData: any = buildTree(rawTreeData);
        // console.log("完整树形结构：", subTreeData);

        // 使用 filterTreeByIds 过滤出包含目标 ID 的树
        const filteredTreeData = filterTreeByIds(
          subTreeData,
          Array.from(subIds),
        );
        // 用副本的归属/分摊规则覆盖 base 树节点值（副本未设置的保留 base 兜底）
        overlayCopySegToTree(filteredTreeData, copySegMap);
        // 过滤掉 土地成本和费用类 以及建安类下的预留费用 得到树形数据
        treeData.value = filterReservedCost(filteredTreeData);

        // 构建节点映射
        clearNodeMap();
        buildNodeMapFromData(treeData.value);

        // 默认展开第一级节点
        defaultExpandedKeys.value = treeData.value.map((node) => node.id);
      }
    }
  } catch (error) {
    console.error("获取数据失败:", error);
  }
};
// 初始化页面
const initPage = async () => {
  resetState();
  if (!props.projectId) {
    // ElMessage.warning("项目ID不能为空");
    return;
  }
  // 获取目标成本科目列表
  await getCostSubjectProjList(props.projectId);

  // ===== 关键：先回填比例，再回显勾选 =====
  // 否则 handleTreeCheck -> buildTableTree 读取 ratioMap 时是空的，表格比例全为 0
  fillRatiosFromProps();

  // 回显外部已选中的数据
  const selectedIds = getSelectedIdsFromProps();
  if (selectedIds.length > 0) {
    await nextTick();
    const leafIds = findLeafIds(selectedIds);
    if (leafIds.length > 0) {
      // 先展开包含选中节点的父节点
      const parentIds = new Set<number>();
      for (const id of leafIds) {
        const node = nodeMap.value.get(id);
        if (node?.parentId) {
          parentIds.add(node.parentId);
        }
      }
      defaultExpandedKeys.value = Array.from(parentIds);

      // 设置选中（内部会在 nextTick 调 handleTreeCheck）
      batchUpdateSelection(() => {
        treeRef.value?.setCheckedKeys(leafIds);
      });
    }
  }
};

// ---------- 监听 ----------
watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      initPage();
    } else {
      resetState();
    }
  },
);

watch(dialogVisible, (val) => {
  emit("update:modelValue", val);
});

// ---------- 暴露方法 ----------
defineExpose({
  open: () => {
    dialogVisible.value = true;
  },
  close: handleClose,
  reset: resetState,
  batchUpdate: batchUpdateSelection,
});
</script>

<style lang="scss" scoped>
.subject-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 500px;

  .content-area {
    display: flex;
    gap: 20px;
    height: 500px;

    .tree-area {
      flex: 0 0 380px;
      display: flex;
      flex-direction: column;
      border: 1px solid #e4e7ed;
      border-radius: 6px;
      overflow: hidden;

      .tree-header {
        height: 50px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: #f5f7fa;
        border-bottom: 1px solid #e4e7ed;

        .tree-title {
          font-weight: 600;
          font-size: 14px;
          color: #303133;
        }

        .tree-actions {
          display: flex;
          gap: 8px;
        }
      }

      .tree-wrapper {
        flex: 1;
        padding: 12px 8px;
        overflow-y: auto;

        :deep(.el-tree) {
          .el-tree-node__content {
            height: 32px;
            padding-right: 8px;

            &:hover {
              background: #f0f2f5;
            }
          }

          .el-checkbox {
            .el-checkbox__input {
              .el-checkbox__inner {
                width: 14px;
                height: 14px;
              }
            }
          }

          .tree-node {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            width: 100%;

            .node-label {
              color: #303133;
            }

            .node-code {
              color: #909399;
              font-size: 12px;
            }
          }
        }
      }

      .tree-footer {
        padding: 8px 16px;
        background: #f5f7fa;
        border-top: 1px solid #e4e7ed;
        font-size: 13px;
        color: #606266;

        span {
          font-weight: 600;
          color: #409eff;
        }
      }
    }

    .table-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      border: 1px solid #e4e7ed;
      border-radius: 6px;
      overflow: hidden;
      position: relative;

      .table-header {
        height: 50px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: #f5f7fa;
        border-bottom: 1px solid #e4e7ed;

        .table-title {
          font-weight: 600;
          font-size: 14px;
          color: #303133;
        }

        .ratio-sum {
          font-size: 14px;
          font-weight: 500;

          &.is-ok {
            color: #67c23a;
          }

          &.is-warn {
            color: #e6a23c;
          }
        }
      }

      .table-wrapper {
        flex: 1;
        overflow: hidden;

        :deep(.base-table) {
          height: 100%;

          .el-table {
            height: 100%;
          }
        }
      }
    }
  }
}
</style>

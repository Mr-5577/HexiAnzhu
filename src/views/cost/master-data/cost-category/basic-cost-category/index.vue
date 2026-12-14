<!--基础成本科目 列表 -->
<template>
  <div class="basic-cost-category-table">
    <el-form :model="queryParams" inline>
      <el-form-item label="科目名称">
        <el-input v-model="queryParams.subName" placeholder="请输入科目名称" clearable style="width: 200px" />
      </el-form-item>
      <el-form-item label="科目编号">
        <el-input v-model="queryParams.subCode" placeholder="请输入科目编号" clearable style="width: 200px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="primary" @click="handleAdd">新增顶级</el-button>
      </el-form-item>
    </el-form>

    <div class="content">
      <div class="left">
        <!-- 科目层级 -->
        <LevelControls :model-value="expandLevel" :max-depth="maxDepth" @change="handleExpandLevel" />
        <div class="table-wrap">
          <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="tableColumns" :rowKey="'id'"
            :loading="tableLoading" :treeConfig="treeConfig" :readonly="true" :pagination="false">
            <!-- 管控方式 -->
            <template #ctrlMode="{ row }">
              <el-tag :type="getCtrlModeType(row.ctrlMode)" size="small" effect="light">
                {{ getCtrlModeLabel(row.ctrlMode) }}
              </el-tag>
            </template>
            <!-- 是否启用 -->
            <template #status="{ row }">
              <el-switch v-model="row.isEnabled" :active-value="true" :inactive-value="false" size="small"
                :loading="enabledLoading" @change="handleEnabledChange(row)" />
            </template>
            <!-- 操作列 -->
            <template #action="{ row }">
              <el-button type="primary" link @click="handleAddSub(row)">
                新增下级
              </el-button>
              <el-button link type="primary" @click="handleEdit(row)">
                编辑
              </el-button>
              <el-button link type="danger" @click="handleDelete(row)">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
        </div>
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <add-edit-basic-category-dialog v-model="dialogVisible" :edit-data="currentRow" :parent-id="parentId"
      :tree-data="tableData" @success="getBasicCostSubjectBaseList" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { costCategoryApi } from "@/api/cost/master-data/cost-category-api.ts";
import type {
  CostCategoryBase,
  CostCategoryBaseNode,
} from "@/types/cost/master-data/cost-category-type.ts";
import AddEditBasicCategoryDialog from "./add-edit-basic-category-dialog.vue";
import LevelControls from "@/components/business/level-controls.vue";
import { buildTree } from "@/utils/tree";
import { ctrlModeEnum } from "@/constants/master-data/enums.ts";
import { confirmAction } from "@/utils/confirm-action.ts";
import { useTreeExpand } from "@/composables/use-tree-expand";

defineOptions({ name: "basic-cost-category" });

// Emits
const emit = defineEmits<{
  (e: "data-changed", hasData: boolean): void;
}>();

// ---------- 树形配置 ----------
const treeConfig = {
  childrenField: 'children',
  hasChildrenField: 'hasChildren',
  expandAll: false,
  accordion: false,
}

// 查询参数
const queryParams = ref({
  subName: "",
  subCode: "",
});

const tableData = ref<CostCategoryBase[]>([]);
const tableLoading = ref(false);
const enabledLoading = ref(false);
const vxeTableRef = ref();

// 层级展开控制（999-全部展开，0-全部收起，1~N-展开到对应层级）
const { expandLevel, maxDepth, handleExpandLevel, resetExpand } = useTreeExpand(vxeTableRef, tableData);

// 弹窗相关
const dialogVisible = ref(false);
const currentRow = ref<CostCategoryBase | null>(null);
const parentId = ref<number>(0);

// 表格列配置
const tableColumns = [
  { prop: "subName", label: "科目名称", minWidth: 180, align: "left", fixed: "left", treeNode: true },
  { prop: "subCode", label: "科目编号", width: 100 },
  { prop: "allocRuleName", label: "分摊规则", width: 150 },
  { prop: "busiSegName", label: "业务归属", width: 100 },
  { prop: "finaSubName", label: "财务科目", width: 150 },
  { prop: "remark", label: "说明", minWidth: 160 },
  { label: "管控方式", width: 100, slots: { default: "ctrlMode" } },
  { label: "是否启用", width: 100, slots: { default: "status" } },
  { label: "操作", width: 200, slots: { default: "action" }, fixed: "right" },
];

// 获取标签文字
const getCtrlModeLabel = (value: number | string | null) => {
  return ctrlModeEnum.find((item) => item.value === value)?.label || "-";
};

// 获取标签颜色（直接从枚举里取 type，不用额外定义映射）
const getCtrlModeType = (value: number | string | null) => {
  return ctrlModeEnum.find((item) => item.value === value)?.type || "info";
};

// 获取数据
const getBasicCostSubjectBaseList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    const res = await costCategoryApi.getCostSubjectBaseList(queryParams.value);
    if (res.code === 200) {
      tableData.value = buildTree(res.data || []);
      // 数据刷新后重算层级并默认收起
      await resetExpand();
      if (tableData.value.length > 0) {
        emit("data-changed", true); // 通知父组件有数据
      } else {
        emit("data-changed", false); // 通知父组件没有数据
      }
    }
  } catch (error) {
    console.error("获取基础产品类型数据失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

// 搜索
const handleSearch = () => {
  getBasicCostSubjectBaseList();
};

// 重置
const handleReset = () => {
  queryParams.value = {
    subCode: "",
    subName: "",
  };
  getBasicCostSubjectBaseList();
};

// 新增
const handleAdd = () => {
  currentRow.value = null;
  parentId.value = 0;
  dialogVisible.value = true;
};
// 添加下级
const handleAddSub = (row: CostCategoryBase) => {
  currentRow.value = null;
  parentId.value = row.id;
  dialogVisible.value = true;
};

// 编辑
const handleEdit = (row: CostCategoryBase) => {
  currentRow.value = row;
  parentId.value = row.pid;
  dialogVisible.value = true;
};

// 删除
const handleDelete = async (row: CostCategoryBaseNode) => {
  if (row.children && row.children.length > 0) {
    ElMessage.warning("请先删除子级科目");
    return;
  }
  await confirmAction({
    message: `确定删除科目"${row.subName}"吗？`,
    action: () => costCategoryApi.delCostSubjectBase({ id: row.id }),
    successMessage: "删除成功",
    errorMessage: (res: any) => res.msg || "删除失败",
    onSuccess: () => {
      getBasicCostSubjectBaseList();
    },
  });
};
// 启用/禁用
const handleEnabledChange = async (row: CostCategoryBaseNode) => {
  try {
    enabledLoading.value = true;
    const res = await costCategoryApi.editCostSubjectBase({
      id: row.id,
      pid: row.pid,
      subCode: row.subCode,
      subName: row.subName,
      subLevel: row.subLevel,
      ctrlMode: row.ctrlMode,
      remark: row.remark,
      isEnabled: row.isEnabled,
      allocRule: row.allocRule,
      segId: row.segId,
    });
    if (res.code === 200) {
      ElMessage.success(`已${row.isEnabled ? "启用" : "禁用"}成功`);
      // row.isEnabled 已经通过 v-model 更新了，所以这里不需要再更新一次
      // await getBasicCostSubjectBaseList();
      // updateRowInTree(tableData.value, row.id, { isEnabled: row.isEnabled });
    } else {
      // 失败时回滚状态
      row.isEnabled = !row.isEnabled;
      ElMessage.error(res.message || "操作失败");
    }
  } catch (error) {
    // 出错时回滚状态
    row.isEnabled = !row.isEnabled;
    ElMessage.error("操作失败");
  } finally {
    enabledLoading.value = false;
  }
};
// 在树中更新指定行
const updateRowInTree = (
  treeData: any[],
  id: number,
  updates: any,
): boolean => {
  for (let i = 0; i < treeData.length; i++) {
    const item = treeData[i];
    if (item.id === id) {
      Object.assign(item, updates);
      return true;
    }
    if (item.children && item.children.length > 0) {
      const found = updateRowInTree(item.children, id, updates);
      if (found) return true;
    }
  }
  return false;
};
onMounted(() => {
  getBasicCostSubjectBaseList();
});

// 暴露刷新方法
defineExpose({
  refresh: getBasicCostSubjectBaseList,
});
</script>

<style lang="scss" scoped>
.basic-cost-category-table {
  width: 100%;
  height: 100%;
  background: #fff;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 15px 15px;
  box-sizing: border-box;

  .el-form {
    flex-shrink: 0;
  }

  .content {
    flex: 1;
    display: flex;
    min-height: 0;
    gap: 12px;
  }

  .left {
    flex: 1 1 55%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 6px;
    overflow: hidden;

    // 表格区：占满剩余高度，避免与层级条一起撑破父容器
    .table-wrap {
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
  }
}
</style>
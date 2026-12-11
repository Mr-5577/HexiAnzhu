<!-- 项目成本科目列表 -->
<template>
  <div class="project-cost-category-page">
    <el-form :model="queryParams" inline>
      <el-form-item label="项目名称">
        <BaseEnumCascader v-model="queryParams.projId" :options="projectTreeData" value-key="orgId" label-key="orgName"
          expand-trigger="hover" placeholder="请选择项目" :width="240" @change="handleChange" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="primary" @click="handleAdd"> 新增 </el-button>
      </el-form-item>
    </el-form>

    <div class="content">
      <div class="left">
        <!-- 科目层级 -->
        <!-- <div class="level-controls">
          <span class="control-label">科目层级</span>
          <div class="level-btn-group">
            <el-button size="small" :type="expandLevel === 999 ? 'primary' : ''"
              @click="handleExpandLevel(999)">全部展开</el-button>
            <el-button size="small" :type="expandLevel === 0 ? 'primary' : ''"
              @click="handleExpandLevel(0)">全部收起</el-button>
            <el-button v-for="level in maxDepth" :key="level" size="small"
              :type="expandLevel === level ? 'primary' : ''" @click="handleExpandLevel(level)">
              {{ levelMap[level] || level + '级' }}
            </el-button>
          </div>
        </div> -->
        <div class="table-wrap">
          <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="tableColumns" :rowKey="'id'"
            :loading="tableLoading" :treeConfig="treeConfig" :readonly="true" :pagination="false">
            <!-- 管控方式 -->
            <template #ctrlMode="{ row }">
              <el-tag :type="getCtrlModeType(row.ctrlMode)" size="small" effect="light">
                {{ getCtrlModeLabel(row.ctrlMode) }}
              </el-tag>
            </template>
            <template #status="{ row }">
              <el-tag :type="row.isEnabled ? 'success' : 'danger'" size="small">
                {{ row.isEnabled ? "启用" : "禁用" }}
              </el-tag>
            </template>
            <!-- 操作列 -->
            <template #action="{ row }">
              <el-button link type="primary" @click="handleEdit(row)" v-if="!(row.children && row.children.length > 0)">
                编辑
              </el-button>
              <el-button link type="danger" @click="handleDelete(row)"
                v-if="!(row.children && row.children.length > 0)">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
        </div>
      </div>
    </div>

    <!-- 新增 -->
    <AddProjectCategoryDialog v-model="dialogVisible" :project-tree-data="projectTreeData"
      :project-id="queryParams.projId" @success="handleDialogSuccess" />
    <!-- 编辑 -->
    <EditProjectCategoryDialog v-model="editDialogVisible" :editData="currentRow" :projectId="queryParams.projId"
      @success="handleDialogSuccess" />
  </div>
</template>

<script setup lang="ts">
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { ref, onMounted, nextTick } from "vue";
import { ElMessage } from "element-plus";
import { costCategoryApi } from "@/api/cost/master-data/cost-category-api.ts";
import AddProjectCategoryDialog from "./add-project-category-dialog.vue";
import EditProjectCategoryDialog from "./edit-project-category-dialog.vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api.ts";
import { ctrlModeEnum } from "@/constants/master-data/enums.ts";
import { buildSubjectTreeByPath } from "@/utils/tree.ts";
import { confirmAction } from "@/utils/confirm-action.ts";
import { calcMaxDepth, levelMap } from "@/utils/common.ts";

defineOptions({ name: "project-cost-category" });

// ---------- 树形配置 ----------
const treeConfig = {
  childrenField: 'children',
  hasChildrenField: 'hasChildren',
  expandAll: false,
  accordion: false,
}

// 查询参数
const queryParams = ref({
  projId: undefined as number | undefined,
});

const tableData = ref([]);
const tableLoading = ref(false);
const projectTreeData = ref([]);
const vxeTableRef = ref();

// 层级展开：999-全部展开，0-全部收起，1~N-展开到对应层级
const expandLevel = ref(0);
const maxDepth = ref(0);

// 切换层级
const handleExpandLevel = (level: number) => {
  if (!vxeTableRef.value) return;
  expandLevel.value = level;
  if (level === 999) {
    vxeTableRef.value.expandAll();
  } else if (level === 0) {
    vxeTableRef.value.collapseAll();
  } else {
    vxeTableRef.value.expandToLevel(level);
  }
};

// 根据当前数据重新计算最大层级，并修正当前选中层级
const updateMaxDepth = () => {
  const depth = calcMaxDepth(tableData.value);
  maxDepth.value = Math.max(0, depth);
  if (expandLevel.value > maxDepth.value && maxDepth.value > 0) {
    expandLevel.value = 1;
  } else if (maxDepth.value === 0) {
    expandLevel.value = 0;
  }
};

// 弹窗相关
const dialogVisible = ref(false);
const currentRow = ref(null);
const editDialogVisible = ref(false);

// 表格列配置
const tableColumns = [
  { prop: "subName", label: "科目名称", minWidth: 180, align: "left", fixed: "left", treeNode: true },
  { prop: "subCode", label: "科目编码", width: 100 },
  { prop: "allocRuleName", label: "分摊规则", width: 150 },
  { prop: "segName", label: "所属业务", width: 100 },
  { prop: "finaSubName", label: "财务科目", width: 150 },
  { prop: "remark", label: "说明", minWidth: 160 },
  { label: "管控方式", width: 100, slots: { default: "ctrlMode" } },
  { label: "是否启用", width: 100, slots: { default: "status" } },
  { label: "操作", width: 120, slots: { default: "action" }, fixed: "right" },
];

// 获取标签文字
const getCtrlModeLabel = (value: number | string | null) => {
  return ctrlModeEnum.find((item) => item.value === value)?.label || "-";
};

// 获取标签颜色（直接从枚举里取 type，不用额外定义映射）
const getCtrlModeType = (value: number | string | null) => {
  return ctrlModeEnum.find((item) => item.value === value)?.type || "info";
};

/**
 * 递归获取树形数据中的第一个项目ID
 * @param treeData 树形数据
 * @returns 第一个项目的orgId，如果没有则返回undefined
 */
const getFirstProjectId = (treeData: any[]): number | undefined => {
  for (const node of treeData) {
    // 如果当前节点是项目（dataType === 1），返回其orgId
    if (node.dataType === 1) {
      return node.orgId;
    }
    // 如果有子节点，递归查找
    if (node.children && node.children.length > 0) {
      const childId = getFirstProjectId(node.children);
      if (childId) {
        return childId;
      }
    }
  }
  return undefined;
};
/**
 * 获取项目树数据
 */
const getProjectTree = async () => {
  try {
    const res = await projectAreaApi.getMguProjList();
    if (res.code === 200) {
      projectTreeData.value = res.data || [];
      // 获取第一个项目ID并设置默认值
      const firstProjectId = getFirstProjectId(projectTreeData.value);
      if (firstProjectId) {
        queryParams.value.projId = firstProjectId;
        // 有默认项目ID后，自动查询列表
        await getProjectProductList();
      }
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};

/**
 * 获取列表
 */
const getProjectProductList = async () => {
  if (!queryParams.value.projId) {
    tableData.value = [];
    updateMaxDepth();
    ElMessage.warning("请先选择项目");
    return;
  }

  try {
    tableLoading.value = true;
    const res = await costCategoryApi.getCostSubjectProjList({
      projId: queryParams.value.projId,
      withDetail: true,
      buildTree: true,
    });
    if (res.code === 200) {
      // 接口 id 为主键ID、且只返回已关联科目（父级常缺失），按 idPath 建树并补占位父节点
      tableData.value = buildSubjectTreeByPath(res.data || []);
      console.log(tableData.value);
      // 数据刷新后重算层级并默认收起
      await nextTick();
      updateMaxDepth();
      if (maxDepth.value > 0) {
        expandLevel.value = 0;
        await nextTick();
        handleExpandLevel(0);
      }
    } else {
      ElMessage.error(res.msg || "获取数据失败");
    }
  } catch (error) {
    console.error("获取数据失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

const handleChange = (value: number) => {
  queryParams.value.projId = value;
  getProjectProductList();
};
/**
 * 搜索
 */
const handleSearch = () => {
  getProjectProductList();
};

/**
 * 重置
 */
const handleReset = async () => {
  queryParams.value.projId = undefined;
  tableData.value = [];
  // 重置为第一个项目ID
  const firstProjectId = getFirstProjectId(projectTreeData.value);
  if (firstProjectId) {
    queryParams.value.projId = firstProjectId;
    // 查询列表
    await getProjectProductList();
  }
};

/**
 * 新增
 */
const handleAdd = () => {
  dialogVisible.value = true;
};

/**
 * 删除
 */
const handleDelete = async (row) => {
  const projId = queryParams.value.projId;
  if (!projId) {
    ElMessage.error("请先选择项目");
    return;
  }
  await confirmAction({
    message: `确定删除"${row.subName}"吗？`,
    // 接口 id 已改为主键ID，删除需传科目ID
    action: () => costCategoryApi.delCostSubjectProj({ projId, subId: row.subId }),
    successMessage: "删除成功",
    errorMessage: (res: any) => res.msg || "删除失败",
    onSuccess: () => {
      getProjectProductList();
    },
  });
};

// 编辑
const handleEdit = (row) => {
  if (!queryParams.value.projId) return;
  currentRow.value = row;
  editDialogVisible.value = true;
}

/**
 * 弹窗提交成功回调
 */
const handleDialogSuccess = () => {
  getProjectProductList();
};

// 暴露刷新方法
defineExpose({
  refresh: getProjectProductList,
});

// 初始化
onMounted(() => {
  getProjectTree();
});
</script>

<style lang="scss" scoped>
.project-cost-category-page {
  width: 100%;
  height: 100%;
  background: #fff;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 15px;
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
    overflow: hidden;

    // 科目层级控制条
    .level-controls {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 12px;
      background: #fafbfc;

      .control-label {
        font-size: 14px;
        font-weight: 500;
        color: #4a5568;
        white-space: nowrap;
        user-select: none;
      }

      .level-btn-group {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
    }

    // 表格区：占满剩余高度，避免与层级条一起撑破父容器
    .table-wrap {
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
  }
}
</style>
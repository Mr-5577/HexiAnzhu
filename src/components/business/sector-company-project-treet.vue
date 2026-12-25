<!-- 板块-公司-项目列表  树形结构  组件 -->
<template>
  <div class="sector-company-project-component">
    <div class="search-box">
      <el-input v-model="searchKeyword" placeholder="搜索项目名称" clearable size="default">
        <template #append>
          <el-icon @click="handleSearchTree">
            <Search />
          </el-icon>
        </template>
      </el-input>
    </div>
    <div class="tree-wrapper">
      <el-tree ref="projectTreeRef" :data="treeData" :props="treeProps" :filter-node-method="filterNode"
        :current-node-key="selectedId" node-key="treeId" :highlight-current="false" :default-expand-all="false"
        :accordion="false" :expand-on-click-node="false" @node-click="handleNodeClick">
        <template #default="{ node, data }">
          <span class="tree-node" :class="{
            'project-active': selectedId === data.treeId,
          }">
            <el-icon v-if="data.dataType === 4">
              <HomeFilled />
            </el-icon>
            <el-icon v-if="data.dataType === 3">
              <OfficeBuilding />
            </el-icon>
            <el-icon v-if="data.dataType === 1">
              <FolderOpened />
            </el-icon>
            <span>{{ node.label }}</span>
            <span v-if="data.dataType === 3" class="node-count">
              ({{ data.children?.length || 0 }}个项目)
            </span>
          </span>
        </template>
      </el-tree>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElTree } from "element-plus";
import type { ProjectTreeNode } from "@/types/cost/master-data/project-area-type";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";

defineOptions({ name: "sector-company-project-treet" });

// 定义事件
const emit = defineEmits<{
  (e: "select", data: ProjectTreeNode): void;
  (e: "gainOrgId", data: number[]): void;
  (e: "update:selectedId", value: number | string | null): void;
}>();

const treeProps = {
  children: "children",
  label: "orgName",
  // isLeaf: (data: ProjectTreeNode) => data.dataType === 1,
};

const projectTreeRef = ref<InstanceType<typeof ElTree>>();
const searchKeyword = ref("");
const treeData = ref<ProjectTreeNode[]>([]);
const selectedId = ref<number | string | null>(null);

const filterNode = (value: string, data: ProjectTreeNode) => {
  if (!value) return true;
  return data.orgName.includes(value);
};

const handleSearchTree = () => {
  // 先清除选中的节点和项目ID，再进行过滤
  selectedId.value = null;
  // 清空选中时也触发事件
  emit("select", null as any);
  emit("update:selectedId", null);
  projectTreeRef.value?.filter(searchKeyword.value);
};

const handleNodeClick = (data: ProjectTreeNode) => {
  // console.log("handleNodeClick:", data);
  // if (data.dataType === 1) {
  selectedId.value = data.treeId;
  // 触发事件，抛出选中的数据
  emit("select", data);
  // 支持 v-model 绑定
  emit("update:selectedId", data.treeId);
  // }
};
// 递归处理后端返回的数据，过滤掉没有项目的节点
const processTreeData = (
  nodes: any[],
  parentCompanyName?: string,
  parentSectorOrgId?: number,
): ProjectTreeNode[] => {
  return nodes
    .map((node) => {
      // 确定当前节点的公司名称
      let currentCompanyName = parentCompanyName;
      if (node.dataType === 3) {
        // 公司节点，更新公司名称
        currentCompanyName = node.orgName;
      }

      // 确定当前节点所属业务板块ID：顶层板块节点取自身orgId，其余继承父级
      const currentSectorOrgId = node.dataType === 4 ? node.orgId : parentSectorOrgId;

      // 处理子节点，传递当前公司名称与所属板块ID
      let processedChildren: ProjectTreeNode[] = [];
      if (node.children && node.children.length > 0) {
        processedChildren = processTreeData(
          node.children,
          currentCompanyName,
          currentSectorOrgId,
        );
      }

      // 创建处理后的节点
      const processedNode: ProjectTreeNode = {
        treeId: node.treeId,
        treePid: node.treePid,
        orgName: node.orgName,
        orgId: node.orgId,
        orgPid: node.orgPid,
        sort: node.sort,
        dataTypeName: node.dataTypeName,
        dataType: node.dataType,
        dataId: node.dataId,
        children: processedChildren,
        // 如果是项目节点，直接存储公司名称
        companyName: node.dataType === 1 ? currentCompanyName : undefined,
        // 所属业务板块ID，供右侧列表判断是否地产类项目
        sectorOrgId: currentSectorOrgId,
      };
      return processedNode;
    })
    .filter((node) => {
      // 如果是项目节点（dataType === 1），保留
      if (node.dataType === 1) {
        return true;
      }
      // 如果是公司节点（dataType === 3），只有当它有子项目时才保留
      if (node.dataType === 3) {
        return node.children && node.children.length > 0;
      }
      // 其他类型节点（如果有），保留
      return true;
    });
};
// 获取建筑类型下面的所有orgId
const getAllOrgIds = (treeData) => {
  const result = [];
  function traverse(node) {
    if (node.orgId !== undefined && node.orgId !== null) {
      result.push(node.orgId);
    }
    if (node.children && node.children.length > 0) {
      node.children.forEach(child => traverse(child));
    }
  }

  traverse(treeData);
  return result;
}
const loadProjectData = async () => {
  try {
    const res = await projectAreaApi.getSegMguProjList();
    if (res.code === 200 && res.data) {
      treeData.value = processTreeData(res.data || []);

      // 得到建筑类型下的全部orgId
      const targetData = treeData.value.find((item) => item.orgId === 7);
      const orgIds = getAllOrgIds(targetData);
      emit("gainOrgId", orgIds);
      // 默认返回第一个节点数据
      if (treeData.value.length > 0) {
        handleNodeClick(treeData.value[0]);
      }
    }
  } catch (error) {
    console.error("加载项目数据失败:", error);
  }
};

onMounted(async () => {
  await loadProjectData();
});

// 暴露方法供父组件调用
defineExpose({
  selectedId,
  clearSelection: () => {
    selectedId.value = null;
    projectTreeRef.value?.setCurrentKey(null);
  },
});
</script>

<style lang="scss" scoped>
.sector-company-project-component {
  width: 248px;
  height: 100%; // 明确撑满父容器
  min-height: 0; // 关键：让内部 flex 能收缩
  flex-shrink: 0;
  background: #fff;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .search-box {
    padding: 16px 10px;
    box-sizing: border-box;
    border-bottom: 1px solid #e4e7ed;

    :deep(.el-input-group__append) {
      padding: 0;
      background: linear-gradient(135deg,
          var(--harmony-primary-dark) 0%,
          var(--harmony-primary-light));
      border-color: var(--harmony-primary-light);

      .el-icon {
        width: 50px;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        color: #fff;
        cursor: pointer;
        font-size: 16px;
      }
    }
  }

  .tree-wrapper {
    flex: 1;
    overflow: auto;
    min-height: 0; // 关键：overflow 才真正生效
    padding: 10px;
    box-sizing: border-box;

    :deep(.el-tree) {
      .tree-node {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;

        .el-icon {
          color: #909399;
        }

        .node-count {
          margin-left: auto;
          font-size: 12px;
          color: #909399;
        }

        &.project-active {
          color: #409eff;
          font-weight: 500;

          .el-icon {
            color: #409eff;
          }
        }
      }

      .el-tree-node__content {
        height: 40px;

        &:hover {
          background-color: #ecf5ff;
        }
      }

      .el-tree-node.is-current>.el-tree-node__content {
        background-color: #ecf5ff;
        color: #606266;
      }
    }
  }
}
</style>

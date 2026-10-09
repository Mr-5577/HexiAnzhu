<template>
  <div class="goal-cost-page">
    <!-- 板块-公司-项目 -->
    <sector-company-project-treet ref="sectorCompanyProjectTreetRef" @select="handleProjectSelect"
      @gain-org-id="getOrgId" />

    <div class="right-content" v-if="selectedData">
      <div class="detail-tab">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="目标成本版本" name="version" style="height: 100%">
            <cost-version v-if="activeTab === 'version'" :selectedData="selectedData" :buildOrgIds="buildOrgIds" />
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <div class="right-content empty" v-else>
      <el-empty description="请从左侧选择项目" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import CostVersion from "./components/cost-version/index.vue";
import { ProjectTreeNode } from "@/types/cost/master-data/project-area-type.ts";
import SectorCompanyProjectTreet from "@/components/business/sector-company-project-treet.vue";

defineOptions({ name: "goal-cost" });

// ref
const activeTab = ref("version");
const selectedData = ref(null);
const buildOrgIds = ref([]); // 建筑类型下全部的orgId集合

// 处理选中
const handleProjectSelect = (data: ProjectTreeNode) => {
  // console.log("选中的板块-公司、项目数据:", data);
  if (data) {
    selectedData.value = data;
  } else {
    // console.log("已清空选中");
    selectedData.value = null;
  }
};
const getOrgId = (data: any) => {
  buildOrgIds.value = data || [];
}

onMounted(() => { });
</script>

<style lang="scss" scoped>
.goal-cost-page {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  gap: 10px;
  padding: 10px;
  box-sizing: border-box;
  background: #f0f2f6;

  .right-content {
    width: 100%;
    height: 100%;
    flex: 1;
    background: #fff;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    &.empty {
      justify-content: center;
      align-items: center;
    }

    .detail-tab {
      flex: 1;
      padding: 0 15px 15px;
      box-sizing: border-box;
      overflow: hidden;

      :deep(.el-tabs) {
        height: 100%;
        display: flex;
        flex-direction: column;

        .el-tabs__header {
          margin: 0 0 16px 0;

          .el-tabs__active-bar {
            background-color: #409eff;
          }

          .el-tabs__item {
            font-size: 14px;

            &:hover {
              color: #409eff;
            }

            &.is-active {
              color: #409eff;
            }
          }
        }

        .el-tabs__content {
          flex: 1;
          overflow: hidden;
        }
      }

      .tab-placeholder {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 200px;
        color: #909399;
        background: #fafafa;
        border-radius: 8px;
        border: 1px dashed #dcdfe6;
      }
    }
  }
}
</style>

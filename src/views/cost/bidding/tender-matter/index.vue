<!-- 招标事项 -->
<template>
  <div class="bidding-management-page">
    <!-- 城市-项目 -->
    <sector-company-project-treet
      ref="sectorCompanyProjectTreetRef"
      @select="handleProjectSelect"
    />

    <div class="right-content" v-if="selectedData">
      <tender-table :selectedData="selectedData" />
    </div>

    <div class="right-content empty" v-else>
      <el-empty description="请从左侧选择项目" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import SectorCompanyProjectTreet from "@/components/business/sector-company-project-treet.vue";
import TenderTable from "./tender-table.vue";
import type { ProjectTreeNode } from "@/types/cost/master-data/project-area-type.ts";

defineOptions({ name: "tender-matter" });

const selectedData = ref(null);

// 处理选中
const handleProjectSelect = (data: ProjectTreeNode) => {
  console.log("选中的板块-公司、项目数据:", data);
  if (data) {
    selectedData.value = data;
  } else {
    // console.log("已清空选中");
    selectedData.value = null;
  }
};

onMounted(async () => {});
</script>

<style lang="scss" scoped>
.bidding-management-page {
  width: 100%;
  height: 100%;
  display: flex;
  gap: 10px;
  padding: 10px;
  box-sizing: border-box;
  background: #f0f2f6;
  min-height: 0; // 关键：允许被 flex 父级压缩
  overflow: hidden; // 关键：内容溢出不再撑高容器

  .right-content {
    flex: 1;
    padding: 15px;
    box-sizing: border-box;
    background: #fff;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    &.empty {
      justify-content: center;
      align-items: center;
    }
  }
}
</style>

<!-- 签证管理 列表 -->
<!-- 补充合同 列表（样式优化版 · 合并真实逻辑） -->
<template>
  <div class="supplement-contract-table">
    <!-- 顶部工具栏：标题 + 数量 + 刷新 -->
    <div class="pa-toolbar">
      <div class="pa-toolbar__title">
        <span class="pa-toolbar__name">签证审批</span>
        <el-tag size="small" type="info" effect="plain" round>
          {{ tableData.length }} 个
        </el-tag>
      </div>
    </div>

    <!-- 筛选区域 -->
    <div class="pa-filter">
      <BaseSearchCard>
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true">
            <el-form-item label="审批状态" prop="statusList">
              <BaseEnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable multiple
                placeholder="请选择审批状态" :width="'220px'" />
            </el-form-item>
            <el-form-item label="合同分类" prop="conTypeIdList">
              <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                :multiple="true" clearable filterable />
            </el-form-item>
            <el-form-item label="创建日期" prop="createDate">
              <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、签证单号、合同编号、合同名称、创建人" width="576px" />
          <el-button type="primary" class="refresh-btn" :class="{ 'is-refreshing': refreshing }" :disabled="refreshing"
            @click="handleRefresh">
            <el-icon class="refresh-icon">
              <Refresh />
            </el-icon>
            <span>{{ refreshing ? "搜索中" : "搜索" }}</span>
          </el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" class="add-btn" @click="handleAdd">
            <el-icon>
              <Plus />
            </el-icon>
            <span>新增</span>
          </el-button>
        </template>
      </BaseSearchCard>
    </div>
    <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="tableColumns" :rowKey="'id'"
      :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
      :current-page="currentPage" @pagination-change="handlePaginationChange">

      <template #visaType="{ row }">
        {{ getEnumLabel(VisaTypeEnum, row?.visaType || null) }}
      </template>
      <template #status="{ row }">
        <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
          {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
        </el-tag>
      </template>

      <template #action="{ row }">
        <el-button type="primary" link class="row-link" @click="handleEdit(row)"
          :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
          编辑
        </el-button>
        <el-button type="primary" link class="row-link" @click="handleDetail(row)">
          详情
        </el-button>
        <el-button type="danger" link class="row-link" @click="handleDelete(row)"
          :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
          删除
        </el-button>
      </template>
    </vxe-editable-table>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { ContractVisa } from "@/types/cost/contract-manage/visa-management-type.ts";
import { visaManagementApi } from "@/api/cost/contract-manage/visa-management-api.ts";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { AddTypeEnum, VisaTypeEnum } from "@/constants/contract-manage/enums";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "visa-management" });

const props = defineProps<{
  conId: number | null;
  projId: number | null;
}>();

const queryParams = ref({
  statusList: [],
  createDate: [],
  conTypeIdList: [],
  keyWord: undefined,
});

const router = useRouter();
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画
const tableData = ref<ContractVisa[]>([]);
const userStore = useUserStore();

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "projName", label: "项目名称", width: 140 },
  { prop: "bizTitle", label: "标题", minWidth: 150 },
  { prop: "bizNo", label: "签证单号", width: 200 },
  { prop: "conSysNo", label: "合同编号", width: 200 },
  { prop: "conName", label: "合同名称", width: 180 },
  { prop: "supName", label: "供应商名称", width: 180 },
  // { prop: "conTypeName", label: "合同分类", width: 120 },
  { slots: { default: "visaType" }, label: "签证类型", width: 90 },
  { prop: "visaApplyAmt", label: "申报金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "costingReviewAmt", label: "成本审核金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "costingCutAmt", label: "成本审减金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "auditReviewAmt", label: "审计审核金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "auditCutAmt", label: "审计审减金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "wasteCostAmt", label: "无效成本金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "visaApplyDesc", label: "签证说明", minWidth: 150 },
  { prop: "status", label: "审批状态", width: 90, slots: { default: "status" } },
  { prop: "createName", label: "创建人", width: 90 },
  { prop: "createDate", label: "创建时间", width: 150 },
  { prop: "action", label: "操作", width: 140, fixed: "right", slots: { default: "action" } },
];
// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end)
});

// 构建查询参数
const buildQueryParams = () => {
  const { createDate, ...rest } = queryParams.value;
  return {
    ...rest,
    createDateStart: createDate?.[0],
    createDateEnd: createDate?.[1],
  }
}
// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      ...buildQueryParams(),
      conId: props.conId
    };
    const res = await visaManagementApi.getVisaList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = res.data?.length || 0;
    }
  } catch (error) {
    console.error("获取列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
const handleDelete = (row) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await visaManagementApi.delVisa({ id: row.id });
        if (res.code === 200) {
          ElMessage.success("删除成功");
          resetPagination();
          getDataList();
        }
      } catch (error) {
        console.error("删除失败:", error);
      }
    })
    .catch(() => { });
};
// 刷新按钮
const handleRefresh = async () => {
  refreshing.value = true;
  try {
    resetPagination();
    await getDataList();
  } finally {
    refreshing.value = false;
  }
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
const handleReset = () => {
  Object.keys(queryParams.value).forEach((key) => {
    if (Array.isArray(queryParams.value[key])) {
      queryParams.value[key] = [];
    } else {
      queryParams.value[key] = undefined;
    }
  });
  resetPagination();
  getDataList();
};

// 新增
const handleAdd = () => {
  router.push({
    path: "/con/visa-manage/add",
    query: {
      conId: props.conId,
      projId: props.projId,
      t: Date.now(),
    },
  });
};

// 编辑
const handleEdit = async (row: ContractVisa) => {
  router.push({
    path: "/con/visa-manage/edit",
    query: {
      conId: props.conId,
      projId: props.projId,
      visaId: row.id,
    },
  });
};

// 详情
const handleDetail = (row: ContractVisa) => {
  router.push({
    path: "/con/visa-manage/detail",
    query: {
      conId: props.conId,
      projId: props.projId,
      visaId: row.id,
    },
  });
};

// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(() => {
  getDataList();
});
</script>


<style lang="scss" scoped>
.supplement-contract-table {
  border-radius: 12px;
  width: 100%;
  height: 100%;
  padding: 12px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
}

/* 卡片容器 */
.pa-card {
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  // overflow: hidden;
  transition: box-shadow 0.25s ease;

  &:hover {
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.09);
  }

  // 表格样式
  table {
    width: 100%;
    min-width: 800px; // 设置最小宽度，确保内容不会挤在一起
    border-collapse: collapse;
  }
}

/* 工具栏：左标题 / 右操作 */
.pa-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fafcff 0%, #ffffff 100%);
}

.pa-toolbar__title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pa-toolbar__name {
  position: relative;
  padding-left: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 16px;
    border-radius: 2px;
    background: #409eff;
  }
}

.pa-toolbar__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 筛选区域 */
.pa-filter {
  padding-top: 10px;

  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

/* —— 刷新按钮：重点优化 —— */
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;

  .refresh-icon {
    transition: transform 0.3s ease;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.35);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
  }

  &.is-refreshing .refresh-icon {
    animation: pa-spin 0.8s linear infinite;
  }
}

@keyframes pa-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

/* 新增按钮：与刷新按钮一致的悬浮反馈 */
.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.25);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
}

/* 行内操作链接：悬浮微提示 */
.row-link {
  font-weight: 500;
  transition: opacity 0.15s ease;

  &:hover {
    opacity: 0.85;
  }
}
</style>

<!-- 变更指令 列表 -->
<template>
  <div class="change-order-wrapper">
    <!-- 顶部工具栏：标题 + 数量 + 刷新 -->
    <div class="pa-toolbar">
      <div class="pa-toolbar__title">
        <span class="pa-toolbar__name">变更申请</span>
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
            <el-form-item label="变更类型" prop="changeType">
              <BaseEnumSelect v-model="queryParams.changeType" :options="ChangeTypeEnum" clearable placeholder="请选择变更类型"
                :width="'220px'" />
            </el-form-item>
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
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、变更单号、合同编号、合同名称、变更名称、创建人" width="576px" />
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

      <template #changeType="{ row }">
        {{ getEnumLabel(ChangeTypeEnum, row?.changeType || 0) }}
      </template>

      <template #status="{ row }">
        <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
          {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
        </el-tag>
      </template>

      <template #action="{ row }">
        <el-button type="primary" link @click="handleEdit(row)"
          :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
          编辑
        </el-button>
        <el-button type="primary" link @click="handleDetail(row)">
          详情
        </el-button>
        <el-button type="danger" link @click="handleDelete(row)"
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
import { changeOrderApi } from "@/api/cost/contract-manage/change-order-api.ts";
import { useRouter } from "vue-router";
import { ChangeTypeEnum } from "@/constants/contract-manage/enums.ts";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { useUserStore } from "@/stores/user-store";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "change-order" });

const props = defineProps<{
  conId: number | null;
  projId: number | null;
  conName: string | "";
}>();

const router = useRouter();

const queryParams = ref({
  conId: props.conId,
  changeType: undefined,
  statusList: [],
  createDate: [],
  conTypeIdList: [],
  keyWord: undefined,
});

const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);

const refreshing = ref(false); // 驱动刷新按钮旋转动画
const userStore = useUserStore();

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "projName", label: "项目名称", width: 150 },
  { prop: "bizTitle", label: "标题", minWidth: 150 },
  { prop: "changeNo", label: "变更单号", minWidth: 150 },
  { prop: "conSysNo", label: "合同编号", width: 180 },
  { prop: "conName", label: "合同名称", width: 180 },
  { prop: "conTypeName", label: "合同分类", width: 120 },
  { prop: "supName", label: "供应商名称", width: 180 },
  { slots: { default: "changeType" }, label: "变更类型", width: 90 },
  { prop: "changeName", label: "变更名称", width: 300 },
  { prop: "changeAmt", label: "变更金额", width: 100, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "estChangeAmt", label: "预估变更金额", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "changeReasonDesc", label: "变更原因", width: 150 },
  { prop: "needVisaName", label: "是否需签证", width: 90 },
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
// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const { createDate, ...rest } = queryParams.value;
    const params = {
      ...rest,
      conId: props.conId,
      createDateStart: createDate?.[0],
      createDateEnd: createDate?.[1],
    }
    const res = await changeOrderApi.getChangeConList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = res.data?.length || 0;
    }
  } catch (error) {
    console.error("获取变更合同列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
// 刷新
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
  queryParams.value.changeType = undefined;
  queryParams.value.statusList = [];
  queryParams.value.createDate = [];
  queryParams.value.conTypeIdList = [];
  queryParams.value.keyWord = undefined;
  resetPagination();
  getDataList();
};

// 发起流程
const handleAdd = () => {
  router.push({
    path: "/con/change-order/add",
    query: {
      projId: props.projId,
      conId: props.conId,
      conName: props.conName,
      t: Date.now(),
    },
  });
};
// 编辑
const handleEdit = async (row) => {
  router.push({
    path: "/con/change-order/edit",
    query: {
      projId: props.projId,
      conId: props.conId,
      conName: props.conName,
      changeId: row.id,
    },
  });
};

// 详情
const handleDetail = async (row) => {
  router.push({
    path: "/con/change-order/detail",
    query: {
      projId: props.projId,
      conId: props.conId,
      conName: props.conName,
      changeId: row.id,
    },
  });
};

// 删除
const handleDelete = (row) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await changeOrderApi.delChangeCon({ id: row.id });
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
// 初始化数据字典数据
const initDictData = async () => {
  queryParams.value.conId = props.conId;
};

// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       await initDictData();
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(async () => {
  await initDictData();
  getDataList();
});
</script>


<style lang="scss" scoped>
.change-order-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  // flex: 1;
  /* column 方向下自动撑满剩余空间 */
  // min-height: 0;
  /* 防止内部内容溢出 */
  background: #fff;
  border-radius: 12px;
  padding: 12px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  // overflow: hidden;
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

.pa-filter {
  padding-top: 10px;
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

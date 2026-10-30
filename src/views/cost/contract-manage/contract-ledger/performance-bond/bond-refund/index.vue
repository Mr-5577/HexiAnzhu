<!-- 履约保证金 退还列表 -->
<template>
  <div class="bond-refund-wrapper">
    <!-- 顶部查询区 -->
    <div class="table-header">
      <BaseSearchCard>
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
            <el-form-item label="审批状态" prop="statusList">
              <EnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable multiple
                placeholder="请选择审批状态" :width="'220px'" />
            </el-form-item>
            <el-form-item label="业务类型" prop="refundTypeId">
              <el-select v-model="queryParams.refundTypeId" placeholder="请选择业务类型" clearable style="width: 220px">
                <el-option v-for="item in refundTypeEnum" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="发生日期" prop="refundDate">
              <el-date-picker v-model="queryParams.refundDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <el-input v-model="queryParams.keyWord" placeholder="请输入金额或附件关键字" clearable style="width: 300px" />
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

    <!-- 表格区 -->
    <div class="table-wrapper">
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="tableColumns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #status="{ row }">
          <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
            {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
          </el-tag>
        </template>
        <template #refundTypeId="{ row }">
          {{ getRefundTypeName(row.refundTypeId) }}
        </template>
        <template #refundAmt="{ row }">
          {{ formatMoney(row.refundAmt) }}
        </template>
        <template #action="{ row }">
          <el-button type="primary" link class="row-link" @click="handleEdit(row)">编辑</el-button>
          <el-button type="danger" link class="row-link" @click="handleDelete(row)">删除</el-button>
        </template>
      </vxe-editable-table>
    </div>

    <!-- 新增/编辑 退还弹窗 -->
    <AddEditRefundDialog v-model="dialogVisible" :refundTypeEnum="refundTypeEnum" :conId="props.conId"
      :editData="editData" @success="handleRefresh" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Refresh, Plus } from "@element-plus/icons-vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { perfBondApi } from "@/api/cost/contract-manage/performance-bond-api";
import AddEditRefundDialog from "./add-edit-refund-dialog.vue";
import { PerformanceBondReturnList } from "@/types/cost/contract-manage/performance-bond-type.ts";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";

defineOptions({ name: "bond-refund" });

const props = defineProps<{
  conId: number | null;
}>();

// 退还方式枚举
const refundTypeEnum = [
  { value: 1, label: "银行转账" },
  { value: 2, label: "现金" },
];

const vxeTableRef = ref();
const queryRef = ref();

const queryParams = ref({
  statusList: [] as number[],
  refundTypeId: undefined as number | undefined,
  refundDate: [] as string[],
  keyWord: undefined as string | undefined,
});

const dialogVisible = ref(false);
const editData = ref(null);
const tableLoading = ref(false);
const tableData = ref<PerformanceBondReturnList[]>([]);
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const refreshing = ref(false);

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { slots: { default: "status" }, label: "审批状态", width: 120 },
  { slots: { default: "refundTypeId" }, label: "业务类型", width: 150 },
  { slots: { default: "refundAmt" }, label: "金额", width: 150, align: "right" },
  { prop: "refundDate", label: "发生日期", width: 180 },
  { prop: "annexId", label: "相关附件", minWidth: 200 },
  { label: "操作", width: 150, slots: { default: "action" }, fixed: "right" },
];

const getRefundTypeName = (refundTypeId: number) => {
  const item = refundTypeEnum.find((item) => item.value === refundTypeId);
  return item ? item.label : "";
};

const formatMoney = (val: any) => {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (isNaN(n)) return String(val);
  return n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return tableData.value.slice(start, start + pageSize.value);
});

// 获取列表数据
const getDataList = async () => {
  if (!props.conId) return;
  try {
    tableLoading.value = true;
    tableData.value = [];
    const res = await perfBondApi.getLvRefuvList({ conId: props.conId });
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = res.data.length;
    }
  } catch (error) {
    console.error("获取列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
};

const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};

// 刷新 / 搜索
const handleRefresh = async () => {
  refreshing.value = true;
  try {
    resetPagination();
    await getDataList();
    await new Promise((resolve) => setTimeout(resolve, 200));
  } finally {
    refreshing.value = false;
  }
};

// 重置
const handleReset = () => {
  queryParams.value.statusList = [];
  queryParams.value.refundTypeId = undefined;
  queryParams.value.refundDate = [];
  queryParams.value.keyWord = undefined;
  resetPagination();
};

// 新增
const handleAdd = () => {
  editData.value = null;
  dialogVisible.value = true;
};

// 编辑
const handleEdit = (row: any) => {
  editData.value = row;
  dialogVisible.value = true;
};

// 删除
const handleDelete = (row: any) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        ElMessage.success("删除成功");
        resetPagination();
        getDataList();
      } catch (error) {
        console.error("删除失败:", error);
      }
    })
    .catch(() => {});
};

onMounted(() => {
  getDataList();
});
</script>

<style lang="scss" scoped>
.bond-refund-wrapper {
  width: 100%;
  height: 100%;
  background-color: #fff;
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  min-height: 0;
  border-radius: 8px;
  padding: 0 15px 15px;

  .table-header {
    flex-shrink: 0;
  }

  .table-wrapper {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}
</style>
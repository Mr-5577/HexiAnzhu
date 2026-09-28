<!-- 款项调整/合同奖罚 列表 -->
<template>
  <div class="payment-adjust-wrapper">
    <div class="table-header">
      <el-form :model="queryParams" ref="queryRef" :inline="true">
        <el-form-item label="事项名称" prop="dedName">
          <el-input v-model="queryParams.dedName" placeholder="请输入名称" clearable style="width: 300px" />
        </el-form-item>
        <el-form-item label="审批状态" prop="status">
          <el-select v-model="queryParams.conStatus" placeholder="请选择审批状态" style="width: 150px" clearable>
            <el-option v-for="item in approvalStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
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
        </el-form-item>
      </el-form>
    </div>
    <div class="table-wrapper">
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="tableColumns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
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
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { paymentAdjustApi } from "@/api/cost/contract-manage/payment-adjust-api.ts";
import { ContractDed } from "@/types/cost/contract-manage/payment-adjust-type.ts";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";

defineOptions({ name: "payment-adjust" });

const props = defineProps<{
  conId: number | null;
}>();

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
  conId: props.conId,
  dedName: "",
  conStatus: null,
});
const tableLoading = ref(false);
const tableData = ref([]);
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "dedTypeId", label: "调整类型", minWidth: 150 },
  { prop: "dedName", label: "事项名称", minWidth: 200 },
  { prop: "dedAmt", label: "调整金额", minWidth: 100 },
  { prop: "isCash", label: "是否兑现", minWidth: 90 },
  { prop: "cashAmount", label: "兑现金额", minWidth: 100 },
  { slots: { default: "status" }, label: "审批状态", minWidth: 100 },
  { prop: "createName", label: "创建人", minWidth: 90 },
  { prop: "createDate", label: "创建日期", minWidth: 150 },
  { label: "操作", slots: { default: "action" }, fixed: "right", minWidth: 200 },
];

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const res = await paymentAdjustApi.getDedList({ conId: props.conId });
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = tableData.value.length;
    }
  } catch (error) {
    console.error("获取工程核价列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};

const handleDelete = (row: ContractDed) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await paymentAdjustApi.delDed(row.id);
        if (res.code === 200) {
          ElMessage.success("删除成功");
          getDataList();
        }
      } catch (error) {
        console.error("删除失败:", error);
      }
    })
    .catch(() => { });
};

const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
};

// 刷新按钮
const handleRefresh = () => {
  getDataList();
};

const handleReset = () => {
  queryParams.value.dedName = "";
  queryParams.value.conStatus = null;
  resetPagination();
  getDataList();
};

// 新增
const handleAdd = () => {
  router.push({
    path: "/con/payment-adjust/add",
    query: {
      conId: props.conId, // 合同ID
      t: Date.now(),
    },
  });
};

// 编辑
const handleEdit = ({ id }) => {
  router.push({
    path: "/con/payment-adjust/edit",
    query: {
      conId: props.conId, // 合同ID
      dedId: id, // 奖罚/款项调整ID
    },
  });
};

// 详情
const handleDetail = ({ id }) => {
  router.push({
    path: "/con/payment-adjust/detail",
    query: {
      conId: props.conId, // 合同ID
      dedId: id, // 奖罚/款项调整ID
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
.payment-adjust-wrapper {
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
  padding: 15px 15px;
  box-sizing: border-box;

  .table-header {}

  .table-wrapper {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}
</style>
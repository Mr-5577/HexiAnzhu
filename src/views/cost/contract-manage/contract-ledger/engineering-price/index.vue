<!-- 工程核价 列表 -->
<template>
  <div class="engineering-price-wrapper">
    <!-- 使用建设占位组件 -->
    <BuildingPlaceholder v-if="!userStore.isSuperAdmin" />
    <template v-else>
      <div class="table-header">
        <BaseSearchCard>
          <template #form>
            <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
              <el-form-item label="审批状态" prop="statusList">
                <EnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable multiple
                  placeholder="请选择审批状态" :width="'220px'" />
              </el-form-item>
              <el-form-item label="创建日期" prop="createDate">
                <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                  value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
              </el-form-item>
            </el-form>
          </template>
          <template #actions>
            <el-input v-model="queryParams.keyWord" placeholder="请输入标题、单号、合同编号、创建人" clearable style="width:636px" />
            <el-button type="primary" class="refresh-btn" :class="{ 'is-refreshing': refreshing }"
              :disabled="refreshing" @click="handleRefresh">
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
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { engineeringPriceApi } from "@/api/cost/contract-manage/engineering-price-api.ts";
import { EngineeringPrice } from "@/types/cost/contract-manage/engineering-price-type.ts";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";

defineOptions({ name: "engineering-price" });

const props = defineProps<{
  conId: number | null;
}>();

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
  conId: props.conId,
  statusList: [],
  keyWord: undefined,
  createDate: []
});
const tableLoading = ref(false);
const tableData = ref([]);
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
  { prop: "projName", label: "项目名称", width: 150, fixed: "left" },
  { prop: "bizTitle", label: "标题", minWidth: 150, fixed: "left" },
  { prop: "bizNo", label: "单号", minWidth: 150, fixed: "left" },
  { prop: "conSysNo", label: "合同编号", width: 150, fixed: "left" },

  { prop: "applyAmt", label: "申报金额", minWidth: 100, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "applyDesc", label: "申报说明", minWidth: 150 },
  { prop: "costingReviewAmt", label: "成本审核金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "costingCutAmt", label: "成本审减金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "costingOpinion", label: "成本审核意见", minWidth: 150 },
  { prop: "auditReviewAmt", label: "审计审核金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "auditCutAmt", label: "审计审减金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "auditOpinion", label: "审计审核意见", minWidth: 150 },
  { slots: { default: "status" }, label: "审批状态", minWidth: 90 },
  { prop: "createName", label: "创建人", minWidth: 90 },
  { prop: "createDate", label: "创建日期", minWidth: 150 },
  { label: "操作", slots: { default: "action" }, width: 200, fixed: "right" },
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
    const { createDate, ...rest } = queryParams.value;
    const params = {
      ...rest,
      conId: props.conId,
      createDateStart: createDate && createDate.length ? createDate[0] : undefined,
      createDateEnd: createDate && createDate.length ? createDate[1] : undefined,
    }
    const res = await engineeringPriceApi.getAuditPriceList(params);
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

const handleDelete = (row: EngineeringPrice) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await engineeringPriceApi.delAuditPrice(row.id);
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
  queryParams.value.createDate = [];
  queryParams.value.statusList = [];
  queryParams.value.keyWord = undefined;
  resetPagination();
  getDataList();
};

// 新增
const handleAdd = () => {
  router.push({
    path: "/con/engineering-price/add",
    query: {
      conId: props.conId,
      t: Date.now(),
    },
  });
};

// 编辑
const handleEdit = ({ id }) => {
  router.push({
    path: "/con/engineering-price/edit",
    query: {
      conId: props.conId,
      auditPriceId: id, // 工程核价ID
    },
  });
};

// 详情
const handleDetail = ({ id }) => {
  router.push({
    path: "/con/engineering-price/detail",
    query: {
      conId: props.conId,
      auditPriceId: id, // 工程核价ID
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
.engineering-price-wrapper {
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

  .table-wrapper {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}
</style>
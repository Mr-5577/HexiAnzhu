<!-- 合同结算 列表 -->
<template>
  <div class="contract-settle-wrapper">
    <!-- 使用建设占位组件 -->
    <BuildingPlaceholder v-if="false" />
    <template v-else>
      <div class="table-header">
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
            <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、结算单号、结算标题、供应商名称、创建人" width="636px" />
            <el-button type="primary" class="refresh-btn" @click="handleRefresh">
              <el-icon class="refresh-icon">
                <Refresh />
              </el-icon>
              <span>搜索</span>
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
        <template #status="{ row }">
          <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
            {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
          </el-tag>
        </template>
        <template #action="{ row }">
          <el-button type="primary" link @click="handleEdit(row)"
            :disabled="row.status !== 0 || row.createId !== userStore?.userInfo.mdUserId">
            编辑
          </el-button>
          <el-button type="primary" link @click="handleDetail(row)"> 详情 </el-button>
          <el-button type="danger" link @click="handleDelete(row)"
            :disabled="row.status !== 0 || row.createId !== userStore?.userInfo.mdUserId">
            删除
          </el-button>
        </template>
      </vxe-editable-table>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRouter } from "vue-router";
import { contractSettleApi } from "@/api/cost/contract-manage/contract-settlement-api";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { useUserStore } from "@/stores/user-store";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "contract-settle" });

const props = defineProps<{
  conId: number | null;
}>();
const router = useRouter();

const queryParams = ref({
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
const userStore = useUserStore();

const tableColumns = [
  { type: "index", label: "序号", width: 60 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "projName", label: "项目", minWidth: 120 },
  { prop: "bizTitle", label: "标题", minWidth: 180 },
  { prop: "bizNo", label: "结算单号", minWidth: 200 },
  { prop: "conName", label: "合同名称", minWidth: 180 },
  { prop: "conSysNo", label: "合同编号", minWidth: 200 },
  { prop: "supName", label: "供应商名称", minWidth: 180 },
  // { prop: "companyName", label: "甲方签约公司", minWidth: 180 },
  { prop: "majorName", label: "生产专业", width: 100 },
  { prop: "conTypeName", label: "合同分类", minWidth: 120 },
  { prop: "settleTypeName", label: "结算状态", width: 100 },
  { prop: "applySettleAmt", label: "申报金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
  { prop: "costSecondAmt", label: "成本审核金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
  {
    prop: "costSecondDecAmt",
    label: "成本审减金额",
    minWidth: 130,
    headerTip: {
      content: "成本审减金额 = 成本审核金额 - 申报金额",
      icon: "QuestionFilled",
      placement: "top",
    },
    formatter: (v) => formatThousandWithPlaces(v),
  },
  {
    prop: "auditAmt",
    label: "审计审核金额",
    minWidth: 130,
    formatter: (v) => formatThousandWithPlaces(v),
  },
  {
    prop: "auditDecAmt",
    label: "审计审减金额",
    minWidth: 130,
    headerTip: {
      content: "审计审减金额 = 审计审核金额 - 成本审核金额",
      icon: "QuestionFilled",
      placement: "top",
    },
    formatter: (v) => formatThousandWithPlaces(v),
  },
  {
    prop: "finalSettleAmt",
    label: "最终结算金额",
    minWidth: 130,
    formatter: (v) => formatThousandWithPlaces(v),
  },
  { prop: "finalSettleSignDate", label: "结算最终签字日期", width: 140 },
  { label: "审批状态", width: 90, slots: { default: "status" } },
  { prop: "createName", label: "创建人", width: 100 },
  { prop: "createDate", label: "创建时间", width: 150 },
  { label: "操作", width: 140, slots: { default: "action" }, fixed: "right" },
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
    const res = await contractSettleApi.getSettleList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = tableData.value.length;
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
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
// 刷新
const handleRefresh = () => {
  resetPagination();
  getDataList();
};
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
// 发起流程
const handleAdd = () => {
  router.push({
    path: "/con/contract-settle/add",
    query: {
      conId: props.conId, // 合同ID
    },
  });
};
// 编辑
const handleEdit = async ({ id }) => {
  router.push({
    path: "/con/contract-settle/edit",
    query: {
      conId: props.conId, // 合同ID
      settleId: id, // 结算ID
    },
  });
};
// 编辑
const handleDetail = async ({ id }) => {
  router.push({
    path: "/con/contract-settle/detail",
    query: {
      conId: props.conId, // 合同ID
      settleId: id, // 结算ID
    },
  });
};
// 删除
const handleDelete = ({ id }) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await contractSettleApi.delSettle(id);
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
.contract-settle-wrapper {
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

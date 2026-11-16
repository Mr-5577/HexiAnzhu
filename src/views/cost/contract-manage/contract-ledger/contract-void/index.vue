<!-- 合同解除 列表 -->
<template>
  <div class="contract-void-wrapper">
    <!-- 使用建设占位组件 -->
    <BuildingPlaceholder v-if="true" />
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
          <el-button type="danger" link @click="handleDelete(row)">
            删除
          </el-button>
          <el-button type="primary" link @click="handleDetail(row)"
            :disabled="row.status !== 0 || row.createId !== userStore?.userInfo.mdUserId"> 详情 </el-button>
        </template>
      </vxe-editable-table>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRouter } from "vue-router";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { useUserStore } from "@/stores/user-store";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { contractVoidApi } from "@/api/cost/contract-manage/contract-void-api";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "contract-void" });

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
  { prop: "bizNo", label: "结算单号", minWidth: 160 },
  { prop: "conName", label: "合同名称", minWidth: 180 },
  { prop: "conSysNo", label: "合同编号", minWidth: 160 },
  { prop: "supName", label: "供应商名称", minWidth: 180 },
  { prop: "conTypeName", label: "合同分类", minWidth: 120 },
  { prop: "finalSettleSignDate", label: "解约日期", width: 140 },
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
    const res = await contractVoidApi.getVoidist(params);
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
// 新增
const handleAdd = () => {
  router.push({
    path: "/con/contract-void/add",
    query: {
      conId: props.conId, // 合同ID
      t: Date.now(),
    },
  });
};
// 编辑
const handleEdit = ({ id }) => {
  router.push({
    path: "/con/contract-void/edit",
    query: {
      conId: props.conId, // 合同ID
      voidId: id, // 合同解除ID
    },
  });
};
// 详情
const handleDetail = async ({ id }) => {
  router.push({
    path: "/con/contract-void/detail",
    query: {
      conId: props.conId, // 合同ID
      voidId: id, // 合同解除ID
    },
  });
};
// 删除
const handleDelete = ({ id }) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await contractVoidApi.delVoid(id);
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
.contract-void-wrapper {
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

<!-- 非合同请款 列表 -->
<template>
  <div class="cst-payment-wrapper">
    <BaseSearchCard>
      <template #form>
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
          <el-form-item label="业务板块" prop="segId">
            <SegSelector v-model="queryParams.segId" :width="220" :isAuth="true" @change="changeSeg" />
          </el-form-item>

          <el-form-item label="项目名称" prop="projId">
            <ProjectSelector v-model="queryParams.projId" :width="220" />
          </el-form-item>

          <el-form-item label="费用类型" prop="finaTypeIds">
            <BaseEnumCascader v-model="queryParams.finaTypeIds" :options="feeTypeOptions" value-key="id"
              label-key="finaTypeName" children-key="children" :multiple="true" placeholder="请选择费用类型" width="220px" />
          </el-form-item>

          <el-form-item label="审批状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 220px">
              <el-option v-for="item in conBillStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <el-form-item label="创建日期" prop="time">
            <el-date-picker v-model="queryParams.time" type="daterange" range-separator="至" value-format="YYYY-MM-DD"
              start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
        </el-form>
      </template>
      <template #actions>
        <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、付款单号、创建人" width="636px" />
        <el-button type="primary" @click="handleSearch">
          <el-icon>
            <Search />
          </el-icon>搜索
        </el-button>
        <el-button @click="handleReset">
          <el-icon>
            <Refresh />
          </el-icon> 重置
        </el-button>
        <el-button type="primary" @click="handleAdd">
          <el-icon>
            <Plus />
          </el-icon>新增
        </el-button>
      </template>
    </BaseSearchCard>

    <div class="table-wrapper">
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #status="{ row }">
          <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.status || 0)">
            {{ getEnumLabel(conBillStatusEnum, row?.status || 0) }}
          </el-tag>
        </template>
        <template #action="{ row }">
          <el-button type="primary" link @click="handleEdit(row)"
            :disabled="row.status != 0 || row.createId !== userStore.userInfo.mdUserId">
            编辑
          </el-button>
          <el-button type="danger" link @click="handleDelete(row)"
            :disabled="row.status != 0 || row.createId !== userStore.userInfo.mdUserId">
            删除
          </el-button>
          <el-button type="primary" link @click="handleDetail(row)">
            详情
          </el-button>
        </template>
      </vxe-editable-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { roleApi } from "@/api/system/role-api";
import { useUserStore } from "@/stores/user-store";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { buildTree } from "@/utils/tree";

defineOptions({ name: "cst-payment" });

const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
  segId: undefined,
  projId: undefined,
  finaTypeIds: [],
  status: undefined,
  time: [],
  keyWord: undefined,
});
const feeTypeOptions = ref([]);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);
// 人员树形结构数据
const empTreeData = ref([]);

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "bizTitle", label: "标题", width: 200 },
  { prop: "bizNo", label: "付款单号", width: 200 },
  { prop: "projName", label: "项目名称", width: 150 },
  { prop: "finaTypeName", label: "费用类型", width: 140 },
  { prop: "processAmt", label: "事项计划金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "sumAppyAmt", label: "累计已请款", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "sumOwedAmt", label: "剩余可请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "reqAmt", label: "本次请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "factReqAmt", label: "实际请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "reqDesc", label: "请款说明", width: 200 },
  { slots: { default: "status" }, label: "审批状态", width: 100 },
  { prop: "createName", label: "创建人", width: 100 },
  { prop: "createDate", label: "创建日期", width: 120 },
  { label: "操作", width: 160, slots: { default: "action" }, fixed: "right" },
];
// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end)
});
// 获取列表数据
const getDataList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      projId: queryParams.value.projId,
      segId: queryParams.value.segId,
      finaTypeIds: queryParams.value.finaTypeIds.join(","),
      status: queryParams.value.status,
      createDateStart: queryParams.value.time?.[0] || "",
      createDateEnd: queryParams.value.time?.[1] || "",
      keyWord: queryParams.value.keyWord,
    };
    const res = await cstPaymentApi.getCstPaymentList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = res.data?.length || 0;
    }
  } catch (error) {
    console.error("获取非合同建安支付列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
const handleSearch = () => {
  resetPagination();
  getDataList();
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
const handleReset = () => {
  resetPagination();
  queryParams.value = {
    segId: undefined,
    projId: undefined,
    finaTypeIds: [],
    status: undefined,
    time: [],
    keyWord: undefined,
  };
  getDataList();
};
// 新增
const handleAdd = () => {
  router.push({
    path: "/ncon/cst-payment/add",
    query: {
      t: Date.now(),
    },
  });
};
// 编辑
const handleEdit = ({ id }) => {
  router.push({
    path: "/ncon/cst-payment/edit",
    query: {
      cstPaymentId: id, // 建安支付ID
    },
  });
};
// 详情
const handleDetail = ({ id }) => {
  router.push({
    path: "/ncon/cst-payment/detail",
    query: {
      cstPaymentId: id, // 建安支付ID
    },
  });
};
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除这条数据吗？`, "提示", {
    type: "warning",
  })
    .then(async () => {
      const res = await cstPaymentApi.delCstPayment({ id: row.id });
      if (res.code === 200) {
        ElMessage.success("删除成功");
        resetPagination();
        getDataList();
      }
    })
    .catch(() => { });
};

// 获取人员树形数据
const getEmpTreeData = async () => {
  const res = await roleApi.getEmpTree({ empName: "", isIncludeLeave: true });
  if (res.code === 200) {
    empTreeData.value = res.data || [];
  }
};
// 查询费用类型
const getpayTypeOptions = async (segIds: number[]) => {
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: segIds });
    if (res.code === 200) {
      feeTypeOptions.value = buildTree(res.data || []);
    }
  } catch (error) { }
};
const changeSeg = (val) => {
  queryParams.value.finaTypeIds = [];
  feeTypeOptions.value = [];
  if (val) {
    getpayTypeOptions([val]);
  }
}

onMounted(async () => {
  // await Promise.all([getEmpTreeData()]);
  getDataList();
});
</script>

<style lang="scss" scoped>
.cst-payment-wrapper {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 15px;
  box-sizing: border-box;
  // background: #fff;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    overflow: hidden;
    padding: 12px 12px;
    box-sizing: border-box;
  }
}
</style>

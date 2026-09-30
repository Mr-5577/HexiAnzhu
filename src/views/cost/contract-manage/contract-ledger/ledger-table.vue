<!-- 合同台账列表 -->
<template>
  <div class="ledger-table-wrapper">
    <BaseSearchCard>
      <template #form>
        <el-form :model="queryParams" ref="queryRef" label-width="90px" :inline="true">
          <el-form-item label="合同分类" prop="conTypeId">
            <ConTypeSelector v-model="queryParams.conTypeId" placeholder="请选择合同分类" :width="'220px'" :multiple="true"
              clearable filterable />
          </el-form-item>
          <el-form-item label="合同状态" prop="conStatus">
            <el-select v-model="queryParams.conStatus" placeholder="请选择合同状态" clearable multiple collapse-tags
              style="width: 220px">
              <el-option v-for="item in ConStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="产值确认方式" prop="payMethod">
            <EnumSelect v-model="queryParams.payMethod" :options="PayTypeEnum" clearable placeholder="请选择产值确认方式"
              :width="'220px'" />
          </el-form-item>
          <el-form-item label="合同类型" prop="conProperty">
            <EnumSelect v-model="queryParams.conProperty" :options="ConPropertyEnum" clearable placeholder="请选择合同类型"
              :width="'220px'" />
          </el-form-item>
          <el-form-item label="签署状态" prop="signStatus">
            <EnumSelect v-model="queryParams.signStatus" :options="SignStatusEnum" clearable placeholder="请选择签署状态"
              :width="'220px'" />
          </el-form-item>
          <el-form-item label="创建日期" prop="time">
            <el-date-picker v-model="queryParams.time" type="daterange" range-separator="-" start-placeholder="开始日期"
              end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 220px" clearable />
          </el-form-item>
          <el-form-item label="签约日期" prop="signingTime">
            <el-date-picker v-model="queryParams.signingTime" type="daterange" range-separator="-"
              start-placeholder="开始日期" end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD"
              style="width: 220px" clearable />
          </el-form-item>

          <!-- <el-form-item label="合同名称" prop="conName">
            <el-input v-model="queryParams.conName" placeholder="请输入合同名称" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="供应商名称" prop="supName">
            <el-input v-model="queryParams.supName" placeholder="请输入供应商名称" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="合同编号" prop="conSysNo">
            <el-input v-model="queryParams.conSysNo" placeholder="请输入合同编号" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="关联编号" prop="bizNo">
            <el-input v-model="queryParams.bizNo" placeholder="请输入关联编号" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="经办人" prop="agentId">
            <ChooseEmployee v-model="queryParams.agentId" :show-all-levels="false" placeholder="请选择"
              style="width: 180px" clearable filterable />
          </el-form-item>
          <el-form-item label="创建人" prop="createId">
            <ChooseEmployee v-model="queryParams.createId" :show-all-levels="false" placeholder="请选择"
              style="width: 180px" clearable filterable />
          </el-form-item> -->
        </el-form>
      </template>
      <template #actions>
        <el-input v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、供应商名称、关联编号、经办人、创建人" clearable
          style="width:636px" />
        <el-button type="primary" @click="handleSearch"> 搜索 </el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="primary" @click="handleAdd">新增</el-button>
      </template>
    </BaseSearchCard>

    <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'id'" :loading="tableLoading"
      :readonly="true" :pagination="true" :total="total" :page-size="pageSize" :current-page="currentPage"
      @pagination-change="handlePaginationChange">
      <template #conProperty="{ row }">
        <span>{{ getEnumLabel(ConPropertyEnum, row?.conProperty || 0) }}</span>
      </template>
      <template #priceType="{ row }">
        <span>{{ getEnumLabel(PriceTypeEnum, row?.priceType) }}</span>
      </template>
      <template #conStatus="{ row }">
        <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.conStatus || 0)">
          {{ getEnumLabel(conBillStatusEnum, row?.conStatus || 0) }}
        </el-tag>
      </template>
      <template #signStatus="{ row }">
        <el-tag size="small" :type="getEnumType(SignStatusEnum, row?.signStatus || 0)">
          {{ getEnumLabel(SignStatusEnum, row?.signStatus || 0) }}
        </el-tag>
      </template>

      <template #action="{ row }">
        <!-- 外部常驻按钮 -->
        <el-button type="primary" link @click="handleEdit(row)"
          :disabled="row.conStatus !== 0 || row.createId !== userStore.userInfo.mdUserId">
          编辑
        </el-button>
        <el-button type="primary" link @click="handleDetail(row)">
          合同详情
        </el-button>
        <el-button type="primary" link @click="handleBookDetail(row)"
          :disabled="row.conStatus === 0 || row.conStatus === 10 || row.conStatus === null">
          台账详情
        </el-button>
        <el-button type="danger" link @click="handleDelete(row)"
          :disabled="row.conStatus !== 0 || row.createId !== userStore.userInfo.mdUserId">
          删除
        </el-button>
      </template>
    </vxe-editable-table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRouter } from "vue-router";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { largeScreenApi } from "@/api/sales/large-screen-api";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import {
  ConPropertyEnum,
  PriceTypeEnum,
  ConStatusEnum,
  PayTypeEnum,
  SignStatusEnum,
} from "@/constants/contract-manage/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums.ts"
import { HConMain } from "@/types/cost/contract-manage/contract-ledger-type";
import { useUserStore } from "@/stores/user-store";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import { formatPercent, formatThousandWithPlaces, roundToTwo } from "@/utils/big-number";

defineOptions({ name: "contract-ledger-table" });

const props = defineProps<{
  selectedData: any | null;
}>();

const emit = defineEmits<{
  (e: "select-project"): void;
}>();

const router = useRouter();

const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);
const userStore = useUserStore();

const queryParams = ref({
  projSegId: undefined,
  projMguId: undefined,
  projId: undefined,
  conStatus: [],
  conName: undefined,
  supName: undefined,
  conTypeId: [],
  agentId: undefined,
  createId: undefined,
  conSysNo: undefined,
  bizNo: undefined,
  payMethod: undefined,
  conProperty: undefined,
  signStatus: undefined,
  time: [],
  signingTime: [],
  keyWord: undefined,
});
// 项目列表
const projectOptions = ref([]);

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "projName", label: "项目名称", width: 150 },
  { prop: "conTypeName", label: "合同分类", width: 150 },
  { prop: "conSysNo", label: "合同编号", minWidth: 150 },
  { prop: "conName", label: "合同名称", width: 250 },
  { slots: { default: "conProperty" }, label: "合同类型", width: 90 },
  { prop: "companyName", label: "签约公司", minWidth: 200 },
  { prop: "supName", label: "供应商名称", minWidth: 200 },
  { prop: "signAmt", label: "签约金额(含税)", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "signExclAmt", label: "签约金额(不含税)", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "taxAmt", label: "税额", minWidth: 100, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "taxRate", label: "税率", minWidth: 90, formatter: (value) => `${roundToTwo(value)}%`, },
  { prop: "bldNames", label: "楼栋范围", minWidth: 90 },
  { slots: { default: "priceType" }, label: "计价方式", minWidth: 100 },
  { prop: "signDate", label: "签订日期", minWidth: 100 },
  { prop: "effectiveDate", label: "生效日期", minWidth: 100 },
  { prop: "expiryDate", label: "到期日期", minWidth: 100 },
  { slots: { default: "conStatus" }, label: "合同状态", minWidth: 90 },
  { slots: { default: "signStatus" }, label: "签署状态", minWidth: 90 },
  { prop: "agentName", label: "经办人", minWidth: 100 },
  { prop: "createName", label: "创建人", minWidth: 100 },
  { prop: "createDate", label: "创建时间", minWidth: 120 },
  { label: "操作", width: 240, slots: { default: "action" }, fixed: "right" },
];

// 获取列表数据
const getDataList = async () => {
  if (!props.selectedData) {
    return;
  }
  const { orgId, dataType } = props.selectedData;
  const params = {
    projSegId: dataType === 4 ? orgId : undefined, // 板块
    projMguId: dataType === 3 ? orgId : undefined, // 公司
    projId: dataType === 1 ? orgId : undefined, // 项目
  };
  try {
    tableLoading.value = true;
    tableData.value = [];
    const { time, signingTime, ...rest } = queryParams.value
    const query = {
      ...rest,
      ...params,
      createDateStart: time[0],
      createDateEnd: time[1],
      signDateStart: signingTime[0],
      signDateEnd: signingTime[1],
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    };

    const res = await contractLedgerApi.getContractLedgerList(query);

    if (res.code === 200 && res.data) {
      const { records } = res.data;
      tableData.value = records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    console.error("查询合同信息失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getDataList();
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
// 新增合同台账
const handleAdd = () => {
  router.push({
    path: "/con/contract-ledger/add",
    query: {
      t: Date.now(),
    },
  });
};
// 编辑合同
const handleEdit = (row: HConMain) => {
  router.push({
    path: "/con/contract-ledger/edit",
    query: {
      conId: row.id,
    },
  });
};

// 查看合同
const handleDetail = (row: HConMain) => {
  router.push({
    path: "/con/contract-ledger/detail",
    query: {
      conId: row.id,
      mode: "detail"
    },
  });
};


// 台账详情
const handleBookDetail = (row: HConMain) => {
  router.push({
    path: "/con/contract-ledger/main",
    query: {
      conId: row.id,
      projId: row.projId,
      conName: row.conName,
      tab: "basic",
    },
  });
};

const handleDelete = (row: HConMain) => {
  ElMessageBox.confirm(`确定删除“${row.conName}”合同吗？`, "提示", {
    type: "warning",
  })
    .then(async () => {
      const res = await contractLedgerApi.delContractLedger({ id: row.id });
      if (res.code === 200) {
        ElMessage.success("删除成功");
        getDataList();
      }
    })
    .catch(() => { });
};

// 获取项目列表
const getProjectOptions = async () => {
  try {
    // const res = await largeScreenApi.getProjList(); // 扁平结构数据
    const res = await projectAreaApi.getMguProjList(); // 公司-项目树形结构数据
    if (res.code === 200) {
      projectOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};

watch(
  () => props.selectedData,
  (val) => {
    if (val) {
      currentPage.value = 1;
      pageSize.value = 20;
      total.value = 0;
      getProjectOptions();
      getDataList();
    }
  },
  { immediate: true },
);
</script>

<style lang="scss" scoped>
.ledger-table-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>

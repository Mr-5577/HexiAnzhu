<!-- 发票台账 列表 -->
<template>
  <div class="invoice-ledger-wrapper">
    <BaseSearchCard :showExpandButton="true">
      <template #form>
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
          <el-form-item label="业务板块" prop="segId">
            <el-select v-model="queryParams.segId" placeholder="请选择业务板块" style="width: 220px" @change="changeSeg">
              <el-option v-for="item in segOptions" :key="item.id" :label="item.segName" :value="item.id" />
            </el-select>
          </el-form-item>

          <el-form-item label="项目名称" prop="projIds">
            <BaseEnumCascader v-model="queryParams.projIds" :options="projectData" value-key="orgId" label-key="orgName"
              multiple placeholder="请选择项目" :width="220" />
          </el-form-item>
          <!-- <el-form-item label="归属月份" prop="belongMonth">
            <el-date-picker v-model="queryParams.belongMonth" type="monthrange" range-separator="至"
              value-format="YYYY-MM" start-placeholder="开始月份" end-placeholder="结束月份" style="width: 220px" />
          </el-form-item> -->
          <el-form-item label="申请日期" prop="applyDate">
            <el-date-picker v-model="queryParams.applyDate" type="daterange" range-separator="至"
              value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
          <el-form-item label="审批状态" prop="wfStatus">
            <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" multiple clearable
              placeholder="请选择状态" :width="'220px'" />
          </el-form-item>
          <!-- <el-form-item label="入账状态" prop="isLocked">
            <el-select v-model="queryParams.isLocked" placeholder="请选择入账状态" style="width: 220px" clearable>
              <el-option label="已入账" :value="true" />
              <el-option label="未入账" :value="false" />
            </el-select>
          </el-form-item> -->
          <el-form-item label="支付状态" prop="payStatus">
            <el-select v-model="queryParams.payStatus" placeholder="请选择支付状态" style="width: 220px" multiple clearable>
              <el-option label="未支付" value="未支付" />
              <el-option label="部分支付" value="部分支付" />
              <el-option label="全部支付" value="全部支付" />
            </el-select>
          </el-form-item>
          <el-form-item label="合同分类" prop="conTypeIdList">
            <!-- <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'" :multiple="true"
              clearable filterable /> -->
            <BaseEnumCascader v-model="queryParams.conTypeIdList" :options="conTypeOptions" value-key="id"
              label-key="conTypeName" multiple placeholder="请选择合同分类" :width="220" />
          </el-form-item>
          <el-form-item label="费用类型" prop="finaTypeIds">
            <EnumCascader v-model="queryParams.finaTypeIds" :options="feeTypeOptions" value-key="id"
              label-key="finaTypeName" children-key="children" :multiple="true" placeholder="请选择费用类型" width="220px" />
          </el-form-item>
          <el-form-item label="是否产值欠票" prop="isProdInvOwe">
            <el-select v-model="queryParams.isProdInvOwe" placeholder="请选择" style="width: 220px" clearable>
              <el-option label="是" :value="true" />
              <el-option label="否" :value="false" />
            </el-select>
          </el-form-item>
          <!-- <el-form-item label="归档日期" prop="archDate">
            <el-date-picker v-model="queryParams.archDate" type="daterange" range-separator="至"
              value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item> -->
        </el-form>
      </template>
      <template #actions>
        <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同/事项名称、合同/事项编号、供应商名称、甲方公司" width="636px" />
        <el-button type="primary" :loading="submitLoading" @click="handleSearch">
          <el-icon>
            <Search />
          </el-icon> 搜索
        </el-button>
        <el-button :loading="submitLoading" @click="handleReset">
          <el-icon>
            <Refresh />
          </el-icon> 重置
        </el-button>
        <el-button type="primary" plain :loading="exportLoading" @click="handleExport">
          <el-icon>
            <Download />
          </el-icon> 导出
        </el-button>
      </template>
    </BaseSearchCard>

    <div class="table-wrapper">
      <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
      </vxe-editable-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { invoiceManageApi } from "@/api/cost/payment-manage/invoice-manage-api";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import EnumCascader from "@/components/base/base-enum-cascader.vue";
import { reportStatusEnum } from "@/views/cost/report-manage/utils/common.ts";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { buildTree } from "@/utils/tree.ts";
import { ElMessage } from "element-plus";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";

defineOptions({ name: "invoice-ledger" });

const emit = defineEmits<{
  (e: "view-invoice", row: any): void;
}>();

const queryParams = ref({
  segId: undefined,
  projIds: [],
  payCompId: undefined,
  belongMonth: [],
  applyDate: [],
  wfStatus: [],
  isLocked: undefined,
  isProdInvOwe: undefined, // 是否产值欠票，true是，false否，undefined不限制
  payStatus: [],
  conTypeIdList: [],
  finaTypeIds: [],
  archDate: [],
  keyWord: undefined,
});
const segOptions = ref([]);
const projectOptions = ref([]);
const feeTypeOptions = ref([]);
const conTypeOptions = ref([]);
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);
const projectData = computed(() => {
  const segId = queryParams.value.segId;
  if (segId) {
    if (segId == 9999) {
      // 选择全部，返回地产项目
      return projectOptions.value.filter((item) => item.orgId == 2) || [];
    } else {
      return projectOptions.value.filter((item) => item.orgId == segId) || [];
    }
  } else {
    return [];
  }
});

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
  { prop: "projName", label: "项目名称", width: 120, fixed: "left" },
  { prop: "compName", label: "甲方公司", width: 180, fixed: "left" },
  { prop: "itemName", label: "合同/事项名称", minWidth: 150, fixed: "left" },
  { prop: "itemNo", label: "合同/事项编号", width: 180, fixed: "left" },
  {
    prop: "itemAmt", label: "合同/事项金额", width: 120, formatter: (val) => formatThousandWithPlaces(val)
  },
  { prop: "supName", label: "供应商名称", minWidth: 150 },
  { prop: "settleStatus", label: "结算状态", width: 90 },
  { prop: "settleAmt", label: "预结算/结算金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "reqAmt", label: "累计请款", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "factReqAmt", label: "实际请款", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "dedAmt", label: "款项调整", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "prodAmt", label: "产值金额", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "payAmt", label: "应付金额", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  {
    prop: "invcAmt", label: "收票金额", width: 110, formatter: (val) => formatThousandWithPlaces(val)
  },
  {
    prop: "reqInvOweAmt",
    label: "请款欠票",
    width: 110,
    formatter: (val) => formatThousandWithPlaces(val),
    headerTip: {
      icon: "QuestionFilled",
      content: "欠票金额=累计请款-发票金额",
      placement: "top",
    },
  },
  {
    prop: "prodInvOweAmt",
    label: "产值欠票",
    width: 110,
    formatter: (val) => formatThousandWithPlaces(val),
    headerTip: {
      icon: "QuestionFilled",
      content: "产值欠票=合同产值-发票金额",
      placement: "top",
    },
  },
  { prop: "payInvOweAmt", label: "应付欠票", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  {
    prop: "invcCount", label: "发票数量", width: 90,
    clickable: true, // 点击单元格触发 onClick 事件
    onClick: (row) => {
      viewInvoice(row);
    },
  },
];

const buildParams = () => {
  let segIds = []
  const { belongMonth, applyDate, archDate, segId, ...rest } = queryParams.value;
  if (segId) {
    if (segId == 9999) {
      // 全部传空数组
      segIds = [];
    } else {
      segIds = [segId];
    }
  }
  const params = {
    ...rest,
    segIds: segIds,
    belongMonthStart: belongMonth?.[0],
    belongMonthEnd: belongMonth?.[1],
    reqDateStart: applyDate?.[0],
    reqDateEnd: applyDate?.[1],
    archDateStart: archDate?.[0],
    archDateEnd: archDate?.[1],
  };
  return params;
}
// 获取列表数据
const getDataList = async () => {
  try {
    submitLoading.value = true;
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      ...buildParams(),
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    };
    const res = await invoiceManageApi.getInvoiceLedger(params);
    if (res.code === 200 && res.data) {
      tableData.value = res.data?.records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    console.error("获取发票台账列表失败:", error);
  } finally {
    submitLoading.value = false;
    tableLoading.value = false;
  }
};

const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getDataList();
};

const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
};

const handleSearch = () => {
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
  feeTypeOptions.value = [];
  resetPagination();
  selectedDefaultSeg();
  getDataList();
};
// 导出
const handleExport = async () => {
  try {
    exportLoading.value = true
    const params = buildParams()
    const fileBlob = await invoiceManageApi.exportInvoiceLedger({ ...params, isExport: true })
    if (!fileBlob || fileBlob.size === 0) {
      ElMessage.warning('导出文件为空，请检查数据')
    } else {
      ElMessage.success('导出成功！')
    }
  } catch (error) {
    console.error('导出失败:', error)
  } finally {
    exportLoading.value = false
  }
}
// 发票
const viewInvoice = (row: any) => {
  if (row.invcCount == 0) {
    ElMessage.warning('该合同/事项暂无发票！')
    return
  }
  emit("view-invoice", row);
};
// 获取业务板块
const getSegOptions = async () => {
  try {
    const res = await dictionaryApi.getsegmentList({ isAuth: true });
    if (res.code === 200 && res.data) {
      const list = res.data || [];
      // 判断是否同时存在“地产”和“建筑”
      const hasDiChan = list.some((item) => item.id === 2); // 地产
      const hasJianZhu = list.some((item) => item.id === 7); // 建筑

      if (hasDiChan && hasJianZhu) {
        const allOption = { id: 9999, segName: "全部" };
        segOptions.value = [allOption, ...list];
      } else {
        segOptions.value = list;
      }
    }
  } catch (error) {
    console.error("获取业务板块列表失败:", error);
  }
};
// 获取项目
const getProjectOptions = async () => {
  try {
    const res = await projectAreaApi.getSegMguProjList();
    if (res.code === 200) {
      projectOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};
// 获取合同分类
const getConTypeList = async (segId) => {
  if (!segId) return
  try {
    const res = await conTypeApi.getConTypeList({ segId: segId });
    if (res.code === 200) {
      conTypeOptions.value = buildTree(res.data || []);
    }
  } catch (error) {
    console.error("获取合同分类失败:", error);
  }
};
// 设置默认选中第一个业务板块
const selectedDefaultSeg = () => {
  if (segOptions.value && segOptions.value.length > 0) {
    const firstSeg = segOptions.value[0];
    if (firstSeg) {
      queryParams.value.segId = firstSeg.id;
      changeSeg(firstSeg.id);
    }
  }
};
// 板块切换
const changeSeg = (val: number) => {
  queryParams.value.projIds = [];
  queryParams.value.finaTypeIds = [];
  feeTypeOptions.value = [];
  queryParams.value.conTypeIdList = undefined;
  conTypeOptions.value = [];
  // 选择“全部”时按地产 2 查询
  if (val) {
    const querySegId = val === 9999 ? 2 : val;
    getpayTypeOptions(querySegId);
    getConTypeList(querySegId);
  }
};
// 查询费用类型
const getpayTypeOptions = async (segId: number | undefined) => {
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segId: segId });
    if (res.code === 200) {
      feeTypeOptions.value = buildTree(res.data || []);
    }
  } catch (error) { }
};

onMounted(async () => {
  await Promise.all([getProjectOptions(), getSegOptions()]);
  // 先设置默认板块
  selectedDefaultSeg();
  // 再加载表格数据
  getDataList();
});
</script>

<style lang="scss" scoped>
.invoice-ledger-wrapper {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 10px 14px;
  box-sizing: border-box;
  background: #f8f6f6;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    overflow: hidden;
    padding: 12px 12px;
  }
}
</style>
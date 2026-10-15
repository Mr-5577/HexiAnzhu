<!-- 发票核验 列表 -->
<template>
  <div class="invoice-verification-wrapper">
    <BaseSearchCard>
      <template #form>
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
          <el-form-item label="业务板块" prop="segId">
            <SegSelector v-model="queryParams.segId" :width="220" :isAuth="true" />
          </el-form-item>

          <el-form-item label="项目名称" prop="projId">
            <ProjectSelector v-model="queryParams.projId" :width="220" />
          </el-form-item>
          <el-form-item label="发票状态" prop="status">
            <EnumSelect v-model="queryParams.status" :options="[]" clearable placeholder="请选择状态" :width="'220px'" />
          </el-form-item>
        </el-form>
      </template>
      <template #actions>
        <el-input v-model="queryParams.keyWord" placeholder="请输入合同/事项名称、合同/事项编号、供应商名称" clearable style="width:636px" />
        <el-button type="primary" @click="handleSearch">
          <el-icon>
            <Search />
          </el-icon> 搜索
        </el-button>
        <el-button @click="handleReset">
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
      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #action="{ row }">
          <el-button type="primary" link @click="verifyDetail(row)">
            核查详情
          </el-button>
          <el-button type="primary" link>
            人工通过
          </el-button>
          <el-button type="primary" link>
            人工驳回
          </el-button>
          <el-button type="primary" link @click="invoiceDetail(row)">
            发票明细
          </el-button>
        </template>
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
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";

defineOptions({ name: "invoice-verification" });

const queryParams = ref({
  segId: undefined,
  projId: undefined,
  status: undefined,
  keyWord: undefined,
});

const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);

// 详情弹窗
const detailVisible = ref(false);
const detailRow = ref<any>(null);

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "ww1", label: "发票号", width: 100 },
  { prop: "ww2", label: "发票类型", width: 120 },
  { prop: "ppd", label: "请款单号", width: 150 },
  { prop: "psp", label: "含税金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "pddp", label: "不含税金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "ppx", label: "税额", width: 100, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "pdfp", label: "开票日期", width: 140 },
  { prop: "pcxp", label: "请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "pxvxp", label: "供应商名称", width: 180 },
  { prop: "pewrp", label: "请款日期", width: 120 },
  { prop: "pvdsp", label: "查验状态", width: 120 },
  { prop: "psadp", label: "结果描述", width: 180 },
  { label: "操作", width: 200, slots: { default: "action" }, fixed: "right" },
];

// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

// 获取列表数据
const getDataList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      segId: queryParams.value.segId,
      projId: queryParams.value.projId,
      status: queryParams.value.status,
      keyWord: queryParams.value.keyWord,
    };
    const res = await invoiceManageApi.getInvoiceLedger(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = res.data?.length || 0;
    }
  } catch (error) {
    console.error("获取发票台账列表失败:", error);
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
};

const handleSearch = () => {
  resetPagination();
  getDataList();
};

const handleReset = () => {
  resetPagination();
  queryParams.value = {
    segId: undefined,
    projId: undefined,
    status: undefined,
    keyWord: undefined,
  };
  getDataList();
};
// 导出
const handleExport = async () => { }
// 核查详情
const verifyDetail = (row: any) => {
  console.log("row", row);
};
// 发票详情
const invoiceDetail = (row: any) => {
  console.log("row", row);
  detailRow.value = row;
  detailVisible.value = true;
};

onMounted(() => {
  getDataList();
});
</script>

<style lang="scss" scoped>
.invoice-verification-wrapper {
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
<!-- 请款冲销 选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择请款单" width="1300px" :confirm-loading="confirmLoading" confirm-text="确定"
    @confirm="handleConfirm" @close="handleClose">
    <div class="payOffset-select-wrapper">
      <BaseSearchCard>
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="80px">
            <el-form-item label="业务板块" prop="segId">
              <SegSelector v-model="queryParams.segId" :width="200" :isAuth="true" disabled />
            </el-form-item>
            <el-form-item label="项目名称" prop="projId">
              <ProjectSelector v-model="queryParams.projId" :width="200" disabled />
            </el-form-item>
            <el-form-item label="冲销类型">
              <el-input :model-value="currentOffsetTypeName" disabled style="width: 200px" />
            </el-form-item>
            <el-form-item label="创建日期" prop="createDate">
              <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、付款单号、供应商、合同/立项单号、创建人" width="578px" />
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </template>
      </BaseSearchCard>

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="tableData" :columns="columns" row-key="id" :height="'450px'"
          :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
          :current-page="currentPage" @pagination-change="handlePaginationChange"
          @selection-change="handleSelectionChange">
          <template #conProcNo="{ row }">
            {{ getNoByType(row) }}
          </template>
          <template #status="{ row }">
            <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.status || 0)">
              {{ getEnumLabel(conBillStatusEnum, row?.status || 0) }}
            </el-tag>
          </template>
        </vxe-editable-table>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum, payOffsetTypeEnum } from "@/constants/contract-manage/enums";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseInput from "@/components/base/base-input.vue";
import { paymentOffsetApi } from "@/api/cost/payment-manage/payment-offset-api";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  srcBizType: string | undefined; // 请款冲销类型（来源单据类型）
  projId: number | undefined; // 项目ID
  segId: number | undefined; // 板块ID
  conId?: number | undefined; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  srcBizType: undefined,
  projId: undefined,
  segId: undefined,
  conId: undefined,
});

// 当前冲销类型名称（只读展示）
const currentOffsetTypeName = computed(
  () => payOffsetTypeEnum.find((item) => item.value === props.srcBizType)?.label || "",
);

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [row: any[]];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据
const tableData = ref<any[]>([]);
// 选中行数据
const selectedRows = ref<any[]>([]);
// 表格ref
const tableRef = ref();

// 分页
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

// 查询参数
const queryParams = ref({
  srcTypes: props.srcBizType ? [props.srcBizType] : undefined,
  conId: props.conId ?? undefined,
  segId: props.segId ?? undefined,
  projId: props.projId ?? undefined,
  keyWord: "" as string,
  createDate: [] as string[],
});

// 表格列
const columns: any = computed(() => {
  let baseColumns: any = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "bizTitle", label: "标题", minWidth: 200 },
    { prop: "bizNo", label: "付款单号", width: 200 },
    { label: "合同/立项单号", minWidth: 220, slots: { default: "conProcNo" } },
    { prop: "reqAmt", label: "请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "paidAmt", label: "支付金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "accountName", label: "收款方", minWidth: 180 },
    { prop: "srcTypeName", label: "单据类型", width: 120 },
    { prop: "finaTypeName", label: "费用类型", width: 140 },
    { label: "审批状态", width: 90, slots: { default: "status" } },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建日期", width: 160 },
  ]
  if (props.selectionMode === "single") {
    baseColumns.unshift({ type: "radio", width: 50, fixed: "left" })
  }
  if (props.selectionMode === "multiple") {
    baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" })
  }
  return baseColumns
})

// 获取列表数据
const getDataList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      srcTypes: queryParams.value.srcTypes,
      conId: queryParams.value.conId,
      projId: queryParams.value.projId,
      segId: queryParams.value.segId,
      createDateStart: queryParams.value.createDate?.[0] || undefined,
      createDateEnd: queryParams.value.createDate?.[1] || undefined,
      keyWord: queryParams.value.keyWord,
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    };
    const res = await paymentOffsetApi.getPayableList(params);
    if (res.code === 200 && res.data) {
      tableData.value = res.data?.records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    console.error("获取列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

// 分页变化（后端分页，需重新请求）
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getDataList();
};

// 查询
const handleQuery = () => {
  currentPage.value = 1;
  getDataList();
};

// 重置
const handleReset = () => {
  queryParams.value = {
    srcTypes: props.srcBizType ? [props.srcBizType] : undefined,
    conId: props.conId ?? undefined,
    segId: props.segId ?? undefined,
    projId: props.projId ?? undefined,
    createDate: [],
    keyWord: "",
  };
  currentPage.value = 1;
  pageSize.value = 20;
  getDataList();
};

// 表格勾选变化（兼容 vxe 与 element 的事件参数）
const handleSelectionChange = (params: any) => {
  if (Array.isArray(params)) {
    selectedRows.value = params;
  } else if (params && Array.isArray(params.records)) {
    selectedRows.value = params.records;
  }
};

// 确认选择
const handleConfirm = () => {
  if (!selectedRows.value || selectedRows.value.length === 0) {
    ElMessage.warning("请先选择一条数据");
    return;
  }
  if (props.selectionMode === "single" && selectedRows.value.length > 1) {
    ElMessage.warning("只能选择一条数据");
    return;
  }
  confirmLoading.value = true;
  emit("select", [...selectedRows.value]);
  confirmLoading.value = false;
  handleClose();
};
const getNoByType = (row: any) => {
  if (!row) return "";
  switch (row.srcType) {
    case "NCON_CST":
      return row.processNo || "";
    case "CON_PAY":
      return row.conSysNo || "";
    default:
      return "";
  }
};
// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
  selectedRows.value = [];
  tableRef.value?.clearCheckboxRow?.();
};

// 监听 modelValue
watch(
  () => props.modelValue,
  async (val) => {
    dialogVisible.value = val;
    if (val) {
      handleReset();
    } else {
      selectedRows.value = [];
    }
  },
);

watch(dialogVisible, (val) => {
  emit("update:modelValue", val);
});

// 暴露方法供父组件调用
defineExpose({
  open: () => {
    dialogVisible.value = true;
  },
  close: () => {
    handleClose();
  },
});
</script>

<style lang="scss" scoped>
.payOffset-select-wrapper {
  display: flex;
  flex-direction: column;
  min-height: 500px;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
}
</style>
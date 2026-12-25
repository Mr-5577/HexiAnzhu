<!-- 产值申报 选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择产值申报单" width="1300px" :confirm-loading="confirmLoading" confirm-text="确定"
    @confirm="handleConfirm" @close="handleClose">
    <div class="choose-outputVal-wrapper">
      <BaseSearchCard>
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="80px">
            <el-form-item label="业务板块" prop="segId">
              <SegSelector v-model="queryParams.segId" :width="200" :isAuth="true" disabled />
            </el-form-item>
            <el-form-item label="项目名称" prop="projId">
              <ProjectSelector v-model="queryParams.projId" :width="200" disabled />
            </el-form-item>
            <el-form-item label="归档日期" prop="archDate">
              <el-date-picker v-model="queryParams.archDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
            <el-form-item label="产值期间" prop="prodValDate">
              <el-date-picker v-model="queryParams.prodValDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入产值单号、创建人" width="578px" />
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </template>
      </BaseSearchCard>

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="paginatedData" :columns="columns" row-key="id" :height="'450px'"
          :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
          :current-page="currentPage" @pagination-change="handlePaginationChange"
          @selection-change="handleSelectionChange">
        </vxe-editable-table>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { outputDeclarationApi } from "@/api/cost/contract-manage/output-declaration-api";
import { safeFormatDate } from "@/utils/date-util";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  conId: number | undefined; // 合同ID
  projId: number | undefined; // 项目ID
  segId: number | undefined; // 板块ID
  billId: number | undefined; // 单据ID
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  conId: undefined,
  projId: undefined,
  segId: undefined,
  billId: undefined,
});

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
  statusList: [40],
  conId: props.conId ?? undefined,
  segId: props.segId ?? undefined,
  projId: props.projId ?? undefined,
  keyWord: "" as string,
  archDate: [] as string[],
  prodValDate: [] as string[],
});

// 表格列
const columns: any = computed(() => {
  let baseColumns: any = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "prodBillNo", label: "产值单号", minWidth: 200 },
    { prop: "payTypeName", label: "款项类型", width: 100 },
    {
      prop: "prodValPeriod", label: "产值期间", width: 100,// 显示 年-月
      formatter: (val) => safeFormatDate(val),
    },
    { prop: "costProdVal", label: "成本确认产值", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "costPayAmt", label: "成本确认应付", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "usedProdVal", label: "已核销产值", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "usedPayAmt", label: "已核销应付", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "canUseProdVal", label: "可用产值金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "canUsePayAmt", label: "可用应付金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "archDate", label: "归档日期", width: 120 },
    { prop: "createName", label: "创建人", width: 120 },
  ]
  if (props.selectionMode === "single") {
    baseColumns.unshift({ type: "radio", width: 50, fixed: "left" })
  }
  if (props.selectionMode === "multiple") {
    baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" })
  }
  return baseColumns
})
// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end)
});
// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    ElMessage.warning("请先选择合同！");
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const { archDate, prodValDate, ...rest } = queryParams.value;
    const params = {
      ...rest,
      archDateStart: archDate?.[0] || undefined,
      archDateEnd: archDate?.[1] || undefined,
      prodValPeriodStart: prodValDate[0] || undefined,
      prodValPeriodEnd: prodValDate[1] || undefined,
      excludePayBillId: props.billId ? [props.billId] : [], // 编辑时排除自身单据
    };
    const res = await outputDeclarationApi.getProdValCanUseList(params);
    if (res.code === 200 && res.data) {
      tableData.value = res.data || [];
      total.value = res.data?.length || 0;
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
}
// 分页变化（后端分页，需重新请求）
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};

// 查询
const handleQuery = () => {
  resetPagination();
  getDataList();
};

// 重置
const handleReset = () => {
  resetPagination();
  queryParams.value = {
    statusList: [40],
    conId: props.conId ?? undefined,
    segId: props.segId ?? undefined,
    projId: props.projId ?? undefined,
    archDate: [],
    prodValDate: [],
    keyWord: "",
  };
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
.choose-outputVal-wrapper {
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
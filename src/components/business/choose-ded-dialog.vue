<!-- 款项调整/合同奖罚 选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="款项调整" width="1400px" :confirm-loading="confirmLoading"
    @confirm="handleConfirm" @close="handleClose">
    <div class="payment-adjust-select-wrapper">
      <!-- 筛选区域 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="85px">
        <!-- <el-form-item label="审批状态" prop="statusList">
          <BaseEnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable multiple
            placeholder="请选择审批状态" :width="'220px'" />
        </el-form-item> -->

        <el-form-item label="创建日期" prop="createDate">
          <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
        </el-form-item>

        <el-form-item label="关键字" prop="keyWord">
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、单号、合同编号、创建人" width="300px" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="paginatedData" :columns="columns" row-key="id" :height="'450px'"
          :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
          :current-page="currentPage" @pagination-change="handlePaginationChange"
          @selection-change="handleSelectionChange">
          <template #status="{ row }">
            <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
              {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
            </el-tag>
          </template>

          <template #dedUsedStatus="{ row }">
            <el-tag size="small" :type="getEnumType(DedUsedStatusEnum, row?.dedUsedStatus || 0)">
              {{ getEnumLabel(DedUsedStatusEnum, row?.dedUsedStatus || 0) }}
            </el-tag>
          </template>
        </vxe-editable-table>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { paymentAdjustApi } from "@/api/cost/contract-manage/payment-adjust-api.ts";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { DedUsedStatusEnum } from "@/constants/contract-manage/enums";
import { useUserStore } from "@/stores/user-store";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "payment-adjust-select" });

// Props
interface Props {
  modelValue: boolean;
  conId: number | null; // 合同ID（外部传入）
  selectionMode?: "single" | "multiple"; // 选择模式：单选 / 多选
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  conId: null,
  selectionMode: "single",
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [rows: any[]];
  refresh: [];
}>();

const router = useRouter();
const userStore = useUserStore();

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
const queryRef = ref();

// 分页
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

// 查询参数
const queryParams = ref({
  statusList: [40] as number[], // 审批状态：已审批
  keyWord: undefined as string | undefined,
  createDate: [] as string[],
});

// 表格基础列
const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "projName", label: "项目名称", width: 150 },
  { prop: "bizTitle", label: "标题", minWidth: 150 },
  { prop: "bizNo", label: "单号", minWidth: 150 },
  { prop: "conSysNo", label: "合同编号", width: 150 },

  { prop: "dedName", label: "事项名称", minWidth: 200 },
  { prop: "dedTypeName", label: "调整类型", minWidth: 150 },
  { prop: "dedAmt", label: "调整金额", minWidth: 100 },
  { slots: { default: "dedUsedStatus" }, label: "兑现状态", minWidth: 90 },
  { prop: "dedUsedAmt", label: "兑现金额", minWidth: 100 },
  { prop: "dedLeaveAmt", label: "未兑现金额", minWidth: 100 },
  { slots: { default: "status" }, label: "审批状态", minWidth: 100 },
  { prop: "createName", label: "创建人", minWidth: 90 },
  { prop: "createDate", label: "创建日期", minWidth: 150 },
];

// 表格列（按选择模式追加选择列）
const columns = computed(() => {
  const baseColumns: any[] = [...tableColumns];
  if (props.selectionMode === "single") {
    baseColumns.unshift({ type: "radio", width: 50, fixed: "left" });
  }
  if (props.selectionMode === "multiple") {
    baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" });
  }
  return baseColumns;
});

// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    tableData.value = [];
    total.value = 0;
    return;
  }
  try {
    tableLoading.value = true;
    tableData.value = [];
    const { createDate, statusList, keyWord } = queryParams.value;
    const params = {
      conId: props.conId,
      statusList,
      keyWord,
      createDateStart: createDate && createDate.length ? createDate[0] : undefined,
      createDateEnd: createDate && createDate.length ? createDate[1] : undefined,
    };
    const res = await paymentAdjustApi.getDedList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = tableData.value.length;
    }
  } catch (error) {
    console.error("获取款项调整列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

// 分页变化
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};

// 查询
const handleQuery = () => {
  currentPage.value = 1;
  getDataList();
};

// 重置
const handleReset = () => {
  queryParams.value.statusList = [40]; // 审批状态：已审批
  queryParams.value.createDate = [];
  queryParams.value.keyWord = undefined;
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

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
  selectedRows.value = [];
  tableRef.value?.clearCheckboxRow?.();
  tableRef.value?.clearRadioRow?.();
};

// 监听 modelValue
watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      handleReset();
    } else {
      selectedRows.value = [];
    }
  },
);

// 监听 dialogVisible 同步给父组件
watch(dialogVisible, (val) => {
  emit("update:modelValue", val);
});

// 监听合同ID变化，弹窗打开时自动刷新
watch(
  () => props.conId,
  (val) => {
    if (dialogVisible.value && val) {
      handleQuery();
    }
  },
);

// 暴露方法供父组件调用
defineExpose({
  open: () => {
    dialogVisible.value = true;
  },
  close: () => {
    handleClose();
  },
  refresh: () => {
    getDataList();
  },
});
</script>

<style lang="scss" scoped>
.payment-adjust-select-wrapper {
  display: flex;
  flex-direction: column;
  min-height: 500px;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
}
</style>
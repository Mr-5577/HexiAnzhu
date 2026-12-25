<!-- 选择目标成本版本 弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择目标成本版本" width="1100px" :confirm-loading="confirmLoading"
    :confirm-text="'确定'" @confirm="handleConfirm" @close="handleClose">
    <div class="costM-select-wrapper">
      <!-- 筛选区域 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" size="default">
        <el-form-item label="版本号" prop="versionNo">
          <el-input v-model="queryParams.versionNo" placeholder="请输入版本号" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="paginatedData" :columns="columns" row-key="id" :height="'400px'"
          :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
          :current-page="currentPage" @pagination-change="handlePaginationChange"
          @selection-change="handleSelectionChange">
          <template #isEnabled="{ row }">
            <el-tag size="small" :type="row.isEnabled ? 'success' : 'info'">
              {{ row.isEnabled ? "是" : "否" }}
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
import { goalCostApi } from "@/api/cost/cost-setting/goal-cost-api";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  projId: number | null;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  projId: null,
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [rows: any[]];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据（全量）
const tableData = ref<any[]>([]);
// 总条数
const total = ref(0);
// 当前页码
const currentPage = ref(1);
// 每页条数
const pageSize = ref(20);
// 选中行数据
const selectedRows = ref<any[]>([]);
// 表格ref
const tableRef = ref();
const queryRef = ref();

// 查询参数
const queryParams = ref({
  versionNo: "", // 版本号
});

// 表格基础列
const tableColumns: any[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "remark", label: "版本说明", minWidth: 150 },
  { prop: "projName", label: "项目名称", width: 150 },
  { prop: "versionNo", label: "版本号", width: 170 },
  { prop: "versionTypeName", label: "版本类型", width: 120 },
  { prop: "areaVerMTitle", label: "面积版本", width: 180 },
  { prop: "segName", label: "业务板块", width: 90 },
  { slots: { default: "isEnabled" }, label: "当前使用", width: 90 },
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

// 前端分页：对已加载的全量数据做切片
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

// 重置状态
const resetState = () => {
  selectedRows.value = [];
  currentPage.value = 1;
  pageSize.value = 20;
  queryParams.value.versionNo = "";
  // 清除表格选中/高亮
  setTimeout(() => {
    tableRef.value?.clearCheckboxRow?.();
    tableRef.value?.clearRadioRow?.();
  }, 0);
};

// 查询数据列表（一次性拉全量，前端分页）
const getDataList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    total.value = 0;
    const query = { ...queryParams.value, projId: props.projId };
    const res = await goalCostApi.getProjectCostMList(query);
    if (res.code === 200) {
      const list = res.data || [];
      // 只取已审批的数据
      tableData.value = list.filter((item: any) => item.status === 40);
      total.value = tableData.value.length;
    }
  } catch (error) {
    console.error("加载列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

// 查询
const handleQuery = () => {
  currentPage.value = 1;
  getDataList();
};

// 重置
const handleReset = () => {
  queryParams.value.versionNo = "";
  currentPage.value = 1;
  pageSize.value = 20;
  selectedRows.value = [];
  tableRef.value?.clearCheckboxRow?.();
  tableRef.value?.clearRadioRow?.();
  handleQuery();
};

// 分页变化（前端分页，无需重新请求）
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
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
      // 打开弹窗时重置状态并加载数据
      resetState();
      handleQuery();
    } else {
      selectedRows.value = [];
    }
  },
);

// 监听 dialogVisible 同步给父组件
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
  refresh: () => {
    getDataList();
  },
});
</script>

<style lang="scss" scoped>
.costM-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 16px;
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
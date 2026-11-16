<!-- 当前用户历史收款账号 选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择账号" width="850px" :confirm-loading="confirmLoading" confirm-text="确定"
    @confirm="handleConfirm" @close="handleClose">
    <div class="bank-select-wrapper">
      <!-- 筛选区域 -->
      <!-- <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="85px">
        <el-form-item label="关键字" prop="keyWord">
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、付款单号、创建人" width="300px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form> -->

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="tableData" :columns="columns" row-key="id" :height="'500px'"
          :loading="tableLoading" :readonly="true" :pagination="false" @selection-change="handleSelectionChange">
        </vxe-editable-table>
      </div>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { payRegisterApi } from "@/api/cost/payment-manage/payment-register-api";
import BaseInput from "@/components/base/base-input.vue";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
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

// 查询参数
const queryParams = ref({
  keyWord: undefined,
});

// 表格列
const columns: any = computed(() => {
  let baseColumns: any = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "bankName", label: "收款开户行" },
    { prop: "accountName", label: "收款账户名" },
    { prop: "bankAccount", label: "收款账号" },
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

    const res = await payRegisterApi.getBankHistory();
    if (res.code === 200) {
      tableData.value = res.data || [];
    }
  } catch (error) {
    console.error("获取列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};

// 查询
const handleQuery = () => {
  getDataList();
};

// 重置
const handleReset = () => {
  queryParams.value = {
    keyWord: undefined,
  };
  getDataList();
};

// 表格勾选变化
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
      getDataList();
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
.bank-select-wrapper {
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
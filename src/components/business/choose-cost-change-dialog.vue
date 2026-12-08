<!-- 选择合同变更 弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择合同变更" width="1400px" :confirm-loading="confirmLoading"
    :confirm-text="'确定'" @confirm="handleConfirm" @close="handleClose">
    <div class="supplier-select-wrapper">
      <!-- 筛选区域 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" size="default">
        <el-form-item label="变更类型" prop="changeType">
          <BaseEnumSelect v-model="queryParams.changeType" :options="ChangeTypeEnum" clearable placeholder="请选择变更类型"
            :width="'220px'" />
        </el-form-item>
        <el-form-item label="关键字" prop="keyWord">
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、变更单号、合同编号、合同名称、变更名称、创建人" width="636px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <vxe-editable-table ref="tableRef" v-model="tableData" :columns="tableColumns" :rowKey="'detailId'"
        :height="'400px'" :loading="tableLoading" :readonly="true" :pagination="true" :total="total"
        :page-size="pageSize" :current-page="currentPage" @pagination-change="handlePaginationChange"
        @selection-change="handleSelectionChange">
        <template #changeType="{ row }">
          {{ getEnumLabel(ChangeTypeEnum, row?.changeType) }}
        </template>
      </vxe-editable-table>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { ChangeTypeEnum } from "@/constants/contract-manage/enums";
import { changeOrderApi } from "@/api/cost/contract-manage/change-order-api";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseInput from "@/components/base/base-input.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  conId: number | null, //合同ID;
  isToAdd?: boolean,//是否已转补充合同
  isToVisa?: boolean,//是否已转签证
  needVisa?: boolean,//是否需签证
  status?: number, //审批状态
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  conId: null, //合同ID
  isToAdd: null,//是否已转补充合同
  isToVisa: null,//是否已转签证
  needVisa: null,//是否需签证
  status: null, //审批状态
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [row: any];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据
const tableData = ref([]);
// 总条数
const total = ref(0);
// 当前页码
const currentPage = ref(1);
// 每页条数
const pageSize = ref(20);
// 选中行数据
const selectedRows = ref([]);
// 表格ref
const tableRef = ref();

// 查询参数
const queryParams = ref({
  changeType: undefined,
  conId: props.conId, //合同ID
  isToAdd: props.isToAdd,//是否已转补充合同
  isToVisa: props.isToVisa,//是否已转签证
  needVisa: props.needVisa,//是否需签证
  status: props.status, //审批状态
  keyWord: undefined, //关键字
});

// 表格列配置
const tableColumns: any = computed(() => {
  let baseColumns: any = [
    { type: "index", label: "序号", width: 60 },
    { prop: "bizTitle", label: "标题", minWidth: 150 },
    { prop: "changeNo", label: "变更单号", width: 200 },
    { prop: "conSysNo", label: "合同编号", width: 200 },
    { prop: "conName", label: "合同名称", width: 200 },
    { slots: { default: "changeType" }, label: "变更类型", width: 90 },
    { prop: "changeName", label: "变更名称", width: 250 },
    { prop: "estChangeAmt", label: "预估变更金额", width: 150, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "changeConent", label: "变更内容", width: 260 },
    { prop: "createName", label: "创建人", width: 150 },
    { prop: "createDate", label: "创建日期", width: 120 },
  ]
  if (props.selectionMode === "single") {
    baseColumns.unshift({ type: "radio", width: 50, fixed: "left" })
  }
  if (props.selectionMode === "multiple") {
    baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" })
  }
  return baseColumns
})

// 监听modelValue
watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      // 打开弹窗时重置状态并加载数据
      resetState();
      queryParams.value.conId = props.conId;
      handleQuery();
    }
  },
);

watch(dialogVisible, (val) => {
  emit("update:modelValue", val);
});

// 重置状态
const resetState = () => {
  selectedRows.value = [];
  currentPage.value = 1;
  pageSize.value = 20;
  queryParams.value = {
    changeType: undefined,
    conId: props.conId, //合同ID
    isToAdd: props.isToAdd,//是否已转补充合同
    isToVisa: props.isToVisa,//是否已转签证
    needVisa: props.needVisa,//是否需签证
    status: props.status, //审批状态
    keyWord: undefined,
  };
  // 清除表格高亮
  setTimeout(() => {
    if (tableRef.value) {
      tableRef.value.clearCurrentRow();
    }
  }, 0);
};

// 查询数据列表
const getDataList = async () => {
  try {
    tableLoading.value = true;
    const { status, ...rest } = queryParams.value;
    const params = {
      ...rest,
      statusList: status ? [status] : undefined,
    }
    const res = await changeOrderApi.getChangeConList(params);
    if (res.code === 200) {
      tableData.value = res.data || [];
      total.value = tableData.value.length;
    } else {
      ElMessage.error(res.message || "加载定标明细列表失败");
    }
  } catch (error) {
    console.error("加载定标明细列表失败:", error);
    ElMessage.error("加载定标明细列表失败");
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
  queryParams.value = {
    changeType: undefined,
    conId: props.conId, //合同ID
    isToAdd: props.isToAdd,//是否已转补充合同
    isToVisa: props.isToVisa,//是否已转签证
    needVisa: props.needVisa,//是否需签证
    status: props.status, //审批状态
    keyWord: undefined,
  };
  handleQuery();
};

// 分页改变
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getDataList();
};

const handleSelectionChange = (row: any) => {
  selectedRows.value = row;
};

// 确认选择
const handleConfirm = () => {
  if (!selectedRows.value || selectedRows.value.length === 0) {
    ElMessage.warning("请先选择一条定标明细数据");
    return;
  }
  confirmLoading.value = true;
  emit("select", selectedRows.value);
  handleClose();
  confirmLoading.value = false;
};

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
  selectedRows.value = [];
};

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
.supplier-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 500px;

  :deep(.base-table) {
    .el-table__row {
      cursor: pointer;
    }

    .current-row {
      background-color: #ecf5ff;
    }
  }
}
</style>

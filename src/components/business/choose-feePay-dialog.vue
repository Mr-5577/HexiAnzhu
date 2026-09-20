<!-- 费用支付（已审批且费用类型为请款的数据） 选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择费用支付" width="1400px" :confirm-loading="confirmLoading" confirm-text="确定"
    @confirm="handleConfirm" @close="handleClose">
    <div class="fee-payment-select-wrapper">
      <!-- 筛选区域 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="85px">
        <el-form-item label="业务板块" prop="segId">
          <el-select v-model="queryParams.segId" placeholder="请选择业务板块" style="width: 200px" clearable>
            <el-option v-for="item in segOptions" :key="item.id" :label="item.segName" :value="item.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="项目名称" prop="projId">
          <el-cascader v-model="queryParams.projId" :options="projectOptions" :show-all-levels="false"
            :props="cascaderProps" placeholder="请选择项目" style="width: 200px" clearable />
        </el-form-item>

        <!-- <el-form-item label="审批状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 200px">
            <el-option v-for="item in conBillStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item> -->

        <!-- <el-form-item label="创建日期" prop="time">
          <el-date-picker v-model="queryParams.time" type="daterange" range-separator="至" value-format="YYYY-MM-DD"
            start-placeholder="开始日期" end-placeholder="结束日期" style="width: 200px" />
        </el-form-item> -->

        <el-form-item label="关键字" prop="keyWord">
          <el-input v-model="queryParams.keyWord" placeholder="请输入标题、付款单号、创建人" clearable style="width: 300px" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <!-- <el-button @click="handleReset">重置</el-button> -->
        </el-form-item>
      </el-form>

      <!-- 表格区域 -->
      <div class="table-wrapper">
        <vxe-editable-table ref="tableRef" v-model="paginatedData" :columns="columns" row-key="id" :height="'450px'"
          :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
          :current-page="currentPage" @pagination-change="handlePaginationChange"
          @selection-change="handleSelectionChange">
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
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { formatThousandWithPlaces } from "@/utils/big-number";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  projId?: number; // 外部指定的项目ID
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  projId: null,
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
// 查询表单ref
const queryRef = ref();

// 下拉数据源
const projectOptions = ref<any[]>([]);
const segOptions = ref<any[]>([]);
// 选项是否已加载（避免每次打开都重复请求）
let optionsLoaded = false;

// 分页
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

// 级联选择器配置
const cascaderProps = {
  expandTrigger: "hover",
  emitPath: false,
  checkStrictly: false,
  value: "orgId",
  label: "orgName",
  children: "children",
};

// 查询参数
const queryParams = ref({
  segId: undefined,
  projId: props.projId ?? undefined,
  status: 40,
  time: [] as string[],
  keyWord: undefined,
});

// 表格列（无操作列）
const columns: any = computed(() => {
  let baseColumns: any = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90 },
    { prop: "bizTitle", label: "标题", minWidth: 200 },
    { prop: "bizNo", label: "付款单号", width: 200 },
    { prop: "projName", label: "项目名称", width: 130 },
    {
      prop: "reqAmt",
      label: "实际请款金额",
      width: 120,
      formatter: (val) => formatThousandWithPlaces(val),
    },
    { prop: "reqDesc", label: "请款说明", minWidth: 180 },
    { slot: "status", label: "审批状态", width: 90, slots: { default: "status" } },
    { prop: "createName", label: "创建人", width: 90 },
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
      projId: queryParams.value.projId,
      segId: queryParams.value.segId,
      status: queryParams.value.status,
      createDateStart: queryParams.value.time?.[0] || "",
      createDateEnd: queryParams.value.time?.[1] || "",
      keyWord: queryParams.value.keyWord,
    };
    const res = await feePaymentApi.getFeePaymentList(params);
    if (res.code === 200) {
      const list = res.data || [];
      // 过滤出请款类型为[请款]的数据
      tableData.value = list.filter((item) => item.reqType === 0);
      total.value = tableData.value?.length || 0;
    }
  } catch (error) {
    console.error("获取费用支付列表失败:", error);
    ElMessage.error("加载列表失败");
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
  queryParams.value = {
    segId: undefined,
    projId: props.projId ?? undefined,
    status: undefined,
    time: [],
    keyWord: undefined,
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

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
  selectedRows.value = [];
  tableRef.value?.clearCheckboxRow?.();
};

// 获取项目列表（板块-公司-项目树形结构）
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

// 获取业务板块列表
const getSegOptions = async () => {
  try {
    const res = await dictionaryApi.getsegmentList({ isAuth: true });
    if (res.code === 200) {
      segOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取业务板块列表失败:", error);
  }
};

// 监听 modelValue
watch(
  () => props.modelValue,
  async (val) => {
    dialogVisible.value = val;
    if (val) {
      // 打开弹窗时同步外部传入的项目ID
      if (props.projId) {
        queryParams.value.projId = props.projId;
      }
      // 首次打开才加载下拉选项
      if (!optionsLoaded) {
        await Promise.all([getProjectOptions(), getSegOptions()]);
        optionsLoaded = true;
      }
      currentPage.value = 1;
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
.fee-payment-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 500px;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;

    :deep(.base-table) {
      .el-table__row {
        cursor: pointer;
      }

      .current-row {
        background-color: #ecf5ff;
      }
    }
  }
}
</style>
<!-- 合同选择弹窗组件 -->
<template>
  <base-modal v-model="dialogVisible" title="选择合同" width="1400px" :confirm-loading="confirmLoading" :confirm-text="'确定'"
    @confirm="handleConfirm" @close="handleClose">
    <div class="contract-select-wrapper">
      <!-- 筛选区域 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" size="default" label-width="100px">
        <el-form-item label="所属项目" prop="projName">
          <projectSelector v-model="queryParams.projId" :show-all-levels="false" placeholder="请选择项目" width="210px"
            filterable :disabled="onlyProj" @change="handleProjChange" />
        </el-form-item>
        <el-form-item label="项目所属公司" prop="compId">
          <el-select v-model="queryParams.compId" placeholder="请选择公司" clearable filterable :disabled="onlyProj"
            style="width: 210px">
            <el-option v-for="item in companyList" :key="item.id" :label="item.compName" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="合同分类" prop="conTypeId">
          <ConTypeSelector v-model="queryParams.conTypeId" placeholder="请选择合同分类" :width="'210px'" :multiple="true"
            clearable filterable />
        </el-form-item>
        <el-form-item label="合同状态" prop="conStatus">
          <el-select v-model="queryParams.conStatus" placeholder="请选择合同状态" clearable multiple collapse-tags
            style="width: 210px">
            <el-option v-for="item in ConStatusEnum" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="产值确认方式" prop="payMethod">
          <EnumSelect v-model="queryParams.payMethod" :options="PayTypeEnum" clearable placeholder="请选择产值确认方式"
            :width="'210px'" />
        </el-form-item>
        <el-form-item label="合同类型" prop="conProperty">
          <EnumSelect v-model="queryParams.conProperty" :options="ConPropertyEnum" clearable placeholder="请选择合同类型"
            :width="'210px'" />
        </el-form-item>
        <el-form-item label="签署状态" prop="signStatus">
          <EnumSelect v-model="queryParams.signStatus" :options="SignStatusEnum" clearable placeholder="请选择签署状态"
            :width="'210px'" />
        </el-form-item>
        <el-form-item label="创建日期" prop="time">
          <el-date-picker v-model="queryParams.time" type="daterange" range-separator="-" start-placeholder="开始日期"
            end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 210px" clearable />
        </el-form-item>
        <el-form-item label="签约日期" prop="signingTime">
          <el-date-picker v-model="queryParams.signingTime" type="daterange" range-separator="-"
            start-placeholder="开始日期" end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD"
            style="width: 210px" clearable />
        </el-form-item>
        <!-- 关键字查询 -->
        <el-form-item>
          <el-input v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、供应商名称、关联编号、经办人、创建人" clearable
            style="width: 652px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'id'" :height="'400px'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" :selectionMode="props.selectionMode" @pagination-change="handlePaginationChange"
        @selection-change="handleSelectionChange">
        <template #conProperty="{ row }">
          {{ getLabel(ConPropertyEnum, row.conProperty) }}
        </template>
        <template #priceType="{ row }">
          {{ getLabel(PriceTypeEnum, row.priceType) }}
        </template>
        <template #conStatus="{ row }">
          {{ getLabel(ConStatusEnum, row.conStatus) }}
        </template>
      </vxe-editable-table>
    </div>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import projectSelector from "@/components/business/project-selector.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import {
  ConPropertyEnum,
  PriceTypeEnum,
  ConStatusEnum,
  PayTypeEnum,
  SignStatusEnum,
  getLabel,
} from "@/constants/contract-manage/enums";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import { formatThousandWithPlaces, roundToTwo } from "@/utils/big-number";
import mdApi from "@/api/system/md-api";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";

// Props
interface Props {
  modelValue: boolean;
  selectionMode?: "single" | "multiple"; // 选择模式，单选或多选
  projId?: number, // 项目ID
  compId?: number, // 项目所属公司ID
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  selectionMode: "single",
  projId: undefined,
  compId: undefined,
});

// Emits
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  select: [row: any[]];
}>();

const onlyProj = computed(() => !!props.projId);

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据
const tableData = ref([]);
// 选中行数据
const selectedRows = ref([]);
// 表格ref
const vxeTableRef = ref();
// 项目所属公司列表
const companyList = ref([]);

// 分页
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

// 查询参数
const queryParams = ref({
  projSegId: undefined,
  projMguId: undefined,
  projId: props.projId,
  compId: props.compId,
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

// 表格列配置
const columns: any = computed(() => {
  let baseColumns: any = [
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
    { prop: "taxRate", label: "税率", minWidth: 90, formatter: (value) => `${roundToTwo(value)}%` },
    { prop: "bldNames", label: "楼栋范围", minWidth: 90 },
    { slots: { default: "priceType" }, label: "计价方式", minWidth: 100 },
    { prop: "signDate", label: "签订日期", minWidth: 120 },
    { prop: "effectiveDate", label: "生效日期", minWidth: 120 },
    { prop: "expiryDate", label: "到期日期", minWidth: 120 },
    { slots: { default: "conStatus" }, label: "合同状态", minWidth: 100 },
    { prop: "agentName", label: "经办人", minWidth: 100 },
    { prop: "createName", label: "创建人", minWidth: 100 },
    { prop: "createDate", label: "创建时间", minWidth: 120 },
  ]
  if (props.selectionMode === "single") {
    baseColumns.unshift({ type: "radio", width: 50, fixed: "left" })
  }
  if (props.selectionMode === "multiple") {
    baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" })
  }
  return baseColumns
})

// 重置状态
const resetState = () => {
  selectedRows.value = [];
  queryParams.value = {
    projSegId: undefined,
    projMguId: undefined,
    projId: props.projId,
    compId: props.compId,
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
  };
  // 清除表格高亮/选中
  setTimeout(() => {
    if (vxeTableRef.value) {
      vxeTableRef.value.clearCurrentRow?.();
      vxeTableRef.value.clearCheckboxRow?.();
    }
  }, 0);
};

// 查询列表
const getSupplierList = async () => {
  try {
    tableLoading.value = true;
    tableData.value = [];
    const { time, signingTime, ...rest } = queryParams.value;
    const params = {
      ...rest,
      createDateStart: time[0],
      createDateEnd: time[1],
      signDateStart: signingTime[0],
      signDateEnd: signingTime[1],
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    };
    const res = await contractLedgerApi.getContractLedgerList(params);
    if (res.code === 200 && res.data) {
      const { records } = res.data;
      tableData.value = records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    ElMessage.error("加载列表失败");
  } finally {
    tableLoading.value = false;
  }
};

// 分页变化
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getSupplierList();
};

// 查询
const handleQuery = () => {
  currentPage.value = 1;
  pageSize.value = 20;
  getSupplierList();
};

// 重置
const handleReset = () => {
  resetState();
  currentPage.value = 1;
  pageSize.value = 20;
  handleQuery();
};

const handleSelectionChange = (row: any[]) => {
  console.log("选择的行数据:", row);
  selectedRows.value = row;
};

// 确认选择
const handleConfirm = () => {
  if (!selectedRows.value || selectedRows.value.length === 0) {
    ElMessage.warning("请先选择一条合同数据");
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
const handleProjChange = async (projId: number) => {
  queryParams.value.compId = undefined;
  companyList.value = [];
  if (projId) {
    await getProjInfo(projId);
  }
};
// 查询公司列表
const getCompanyList = async (projId: number | undefined, segId: number | undefined) => {
  if (!projId || !segId) {
    companyList.value = [];
    return;
  }
  try {
    const params = {
      projId: projId,
      segId: segId,
      expandAcct: true,
    }
    const res = await mdApi.getProjCompanyList(params);
    if (res.code === 200) {
      companyList.value = res.data || [];
    }
  } catch (error) {
    console.error("获取公司列表失败:", error);
  }
}
const getProjInfo = async (projId: number | undefined) => {
  if (!projId) {
    companyList.value = [];
    return;
  }
  try {
    const res = await projectAreaApi.getInfoByProjId({ id: projId });
    if (res.code === 200 && res.data) {
      const { segId } = res.data;
      await getCompanyList(projId, segId);
    }
  } catch (error) {
    console.error("获取项目信息失败:", error);
  }
}
const initData = async () => {
  resetState();
  currentPage.value = 1;
  pageSize.value = 20;
  total.value = 0;
  if (props.projId) {
    queryParams.value.projId = props.projId
    await getProjInfo(props.projId);
  }
  if (props.compId) {
    queryParams.value.compId = props.compId
  }
  handleQuery();
}
// 监听modelValue
watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      // 打开弹窗时重置状态并加载数据
      initData();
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
.contract-select-wrapper {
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
<!-- 建安立项数据 -->
<template>
  <base-modal v-model="dialogVisible" :title="'关联立项'" width="1200px" @close="handleClose" @confirm="handleConfirm">
    <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
      <el-form-item label="项目名称" prop="projId">
        <el-cascader v-model="queryParams.projId" :options="projectOptions" :show-all-levels="false" :props="{
          expandTrigger: 'hover',
          emitPath: false,
          checkStrictly: false,
          value: 'orgId',
          label: 'orgName',
          children: 'children',
        }" placeholder="请选择项目" style="width: 220px" clearable disabled />
      </el-form-item>
      <el-form-item label="创建日期" prop="time">
        <el-date-picker v-model="queryParams.time" type="daterange" range-separator="至" value-format="YYYY-MM-DD"
          start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
      </el-form-item>

      <el-form-item label="是否有余额" prop="isAvailable">
        <el-select v-model="queryParams.isAvailable" placeholder="请选择" style="width: 220px">
          <el-option label="是" :value="true" />
          <el-option label="否" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item label="关键字" prop="keyWord">
        <el-input v-model="queryParams.keyWord" placeholder="请输入标题、事项名称、事项编号、创建人" clearable style="width:564px" />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSearch"> 搜索 </el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <base-table ref="tableRef" :columns="tableColumns" :table-data="tableData" :row-key="'id'" :pagination="false"
      :show-toolbar="false" :show-action-bar="false" :selectionMode="'single'" :height="'500px'"
      @selection-change="handleSelectionChange">
      <template #status="{ row }">
        <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.status || 0)">
          {{ getEnumLabel(conBillStatusEnum, row?.status || 0) }}
        </el-tag>
      </template>
    </base-table>
  </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { TableColumnItem } from "@/components/base/base-table.vue";
import { cstProcessApi } from "@/api/cost/non-contract-manage/cst-process-api";
import { ElMessage } from "element-plus";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";

const props = defineProps<{
  modelValue: boolean;
  projId: number | undefined;
  segId: number | undefined;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  success: [selectedRows: any[]];
}>();

const dialogVisible = ref(props.modelValue);

const queryParams = ref({
  projId: props.projId,
  segId: props.segId,
  time: [],
  keyWord: undefined,
  isAvailable: true, // 可请款的数据
});
// 项目列表
const projectOptions = ref([]);
const selectedRows = ref([]);
const tableData = ref([]);
const tableColumns: TableColumnItem[] = [
  { type: "selection", width: 50, fixed: "left" },
  { type: "index", label: "序号", width: 60 },
  { prop: "bizTitle", label: "标题", width: 200 },
  { prop: "projName", label: "项目名称", width: 140 },
  { prop: "processNo", label: "事项编号", width: 140 },
  { prop: "processName", label: "事项名称", width: 150 },
  { prop: "processAmt", label: "事项计划金额", width: 120 },
  { prop: "sumOwedAmt", label: "剩余金额", width: 120 },
  { prop: "createName", label: "创建人", width: 100 },
  { prop: "createDate", label: "创建日期", width: 120 },
  {
    slot: "status",
    label: "状态",
    width: 100,
  },
];
// 获取建安立项数据
const getCstProcessList = async () => {
  try {
    const params = {
      projId: queryParams.value.projId,
      segId: queryParams.value.segId,
      // status: 40, // 查询已审批的数据
      createDateStart: queryParams.value.time?.[0] || "",
      createDateEnd: queryParams.value.time?.[1] || "",
      keyWord: queryParams.value.keyWord,
      isAvailable: queryParams.value.isAvailable, // 可请款的数据
    };
    const res = await cstProcessApi.getCstProcessList(params);
    if (res.code === 200) {
      const list = res.data || [];
      // 获取已审批、已结算数据
      tableData.value = list.filter((item) => item.status === 40 || item.status === 60);
    }
  } catch (error) { }
};
const handleSearch = () => {
  getCstProcessList();
};

const handleReset = () => {
  queryParams.value = {
    projId: props.projId,
    segId: props.segId,
    time: [],
    keyWord: undefined,
    isAvailable: true, // 可请款的数据
  };
  getCstProcessList();
};
/**
 * 表格选择变化
 */
const handleSelectionChange = (rows) => {
  selectedRows.value = rows;
};
/**
 * 确认选择
 */
const handleConfirm = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning("请选择一条数据");
    return;
  }
  emit("success", selectedRows.value);
  handleClose();
};
const handleClose = () => {
  selectedRows.value = [];
  dialogVisible.value = false;
};
// 获取项目列表
const getProjectOptions = async () => {
  try {
    // const res = await largeScreenApi.getProjList(); // 扁平结构数据
    const res = await projectAreaApi.getMguProjList(); // 公司-项目树形结构数据
    if (res.code === 200) {
      projectOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取项目列表失败:", error);
  }
};
watch(
  () => props.modelValue,
  async (val) => {
    dialogVisible.value = val;
    queryParams.value.projId = props.projId;
    queryParams.value.segId = props.segId;
    if (val) {
      await Promise.all([getProjectOptions()]);
      handleReset();
    }
  },
);

watch(dialogVisible, (val) => emit("update:modelValue", val));
</script>
<style lang="scss" scoped></style>

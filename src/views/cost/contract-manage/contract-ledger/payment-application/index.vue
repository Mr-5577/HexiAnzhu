<!-- 付款申请 列表 -->
<template>
  <div class="payment-application-wrapper">
    <!-- <div class="pa-card">  -->
    <!-- 顶部工具栏：标题 + 数量 + 刷新 -->
    <div class="pa-toolbar">
      <div class="pa-toolbar__title">
        <span class="pa-toolbar__name">付款申请</span>
        <el-tag size="small" type="info" effect="plain" round>
          {{ tableData.length }} 个
        </el-tag>
      </div>
    </div>

    <!-- 筛选区域 -->
    <div class="pa-filter">
      <BaseSearchCard>
        <template #form>
          <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
            <!-- <el-form-item label="付款单号" prop="bizNo">
              <el-input v-model="queryParams.bizNo" placeholder="请输入付款单号" clearable style="width: 200px" />
            </el-form-item> -->
            <el-form-item label="审批状态" prop="status">
              <BaseEnumSelect v-model="queryParams.status" :options="approvalStatusEnum" clearable placeholder="请选择审批状态"
                :width="'220px'" />
            </el-form-item>
            <el-form-item label="合同分类" prop="conTypeIdList">
              <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                :multiple="true" clearable filterable />
            </el-form-item>

            <el-form-item label="请款类型" prop="reqType">
              <BaseEnumSelect v-model="queryParams.reqType" :options="ReqTypeEnum" clearable placeholder="请选择请款类型"
                :width="'220px'" />
            </el-form-item>
            <el-form-item label="创建日期" prop="createDate">
              <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
            </el-form-item>
            <el-form-item label="归属月份" prop="belongMonth">
              <el-date-picker v-model="queryParams.belongMonth" type="monthrange" range-separator="至"
                value-format="YYYY-MM" start-placeholder="开始月份" end-placeholder="结束月份" style="width: 220px" />
            </el-form-item>
          </el-form>
        </template>
        <template #actions>
          <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、请款说明、付款单号、合同编号、合同名称、供应商名称" width="636px" />
          <el-button type="primary" class="refresh-btn" :class="{ 'is-refreshing': refreshing }" :disabled="refreshing"
            @click="handleRefresh">
            <el-icon class="refresh-icon">
              <Refresh />
            </el-icon>
            <span>{{ refreshing ? "搜索中" : "搜索" }}</span>
          </el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" class="add-btn" @click="handleAdd" :loading="addLoading">
            <el-icon>
              <Plus />
            </el-icon>
            <span>新增</span>
          </el-button>
        </template>
      </BaseSearchCard>
    </div>

    <div class="table-container">
      <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="tableColumns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #status="{ row }">
          <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
            {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
          </el-tag>
        </template>
        <template #payTypeId="{ row }">
          <el-tag size="small" :type="getOptionsTypeById(paymentTypeOptions, row?.payTypeId || 0)">
            {{ getOptionsLabelById(paymentTypeOptions, row?.payTypeId || 0) }}
          </el-tag>
        </template>
        <template #action="{ row }">
          <el-button type="primary" link class="row-link" @click="handleEdit(row)"
            :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
            编辑
          </el-button>
          <el-button type="primary" link class="row-link" @click="handleDetail(row)">
            详情
          </el-button>
          <el-button type="danger" link class="row-link" @click="handleDelete(row)"
            :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
            删除
          </el-button>
        </template>
      </vxe-editable-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRouter } from "vue-router";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType, getOptionsTypeById, getOptionsLabelById } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";
import { ReqTypeEnum } from "@/constants/contract-manage/enums";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { attachmentApi } from "@/api/cost/contract-manage/attachment-api";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { formatDateRange } from "@/utils/date-util";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "payment-application" });

const props = defineProps<{
  projId: number | null;
  conId: number | null;
}>();

const router = useRouter();
const tableLoading = ref(false);
const addLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画
const tableData = ref([]);
const userStore = useUserStore();
const paymentTypeOptions = ref<any[]>([]);


const queryParams = ref({
  conId: props.conId,
  status: undefined,
  conTypeIdList: [],
  reqType: undefined,
  createDate: [],
  belongMonth: [],
  keyWord: undefined,
});

const handleReset = () => {
  queryParams.value.status = undefined;
  queryParams.value.conTypeIdList = [];
  queryParams.value.reqType = undefined;
  queryParams.value.createDate = [];
  queryParams.value.belongMonth = []
  queryParams.value.keyWord = undefined;
  resetPagination();
  getDataList();
};

const tableColumns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
  { prop: "projName", label: "项目名称", width: 150, fixed: "left" },
  { prop: "bizTitle", label: "标题", minWidth: 150, fixed: "left" },
  { prop: "bizNo", label: "付款单号", minWidth: 150, fixed: "left" },
  { prop: "conSysNo", label: "合同编号", minWidth: 150, fixed: "left" },
  { prop: "supName", label: "供应商名称", minWidth: 150 },
  { prop: "conTypeName", label: "合同分类", minWidth: 150 },
  { prop: 'reqTypeName', label: "请款类型", width: 90 },
  { prop: "belongMonth", label: "归属月份", width: 90 },
  { prop: "reqAmt", label: "申请请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "changeAmt", label: "扣款总金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "factReqAmt", label: "实际请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "paidAmt", label: "实付金额", minWidth: 100, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "unpaidAmt", label: "未付金额", minWidth: 100, formatter: (val) => formatThousandWithPlaces(val) },
  // { slots: { default: "payTypeId" }, label: "款项类型", width: 90 },
  { slots: { default: "status" }, label: "审批状态", minWidth: 90 },
  { prop: "createName", label: "创建人", minWidth: 90 },
  { prop: "createDate", label: "创建时间", minWidth: 150 },
  { prop: "action", label: "操作", width: 150, fixed: "right", slots: { default: "action" } },
];

// 初始化数据字典
const { getDictList, loadDicts } = useDict(
  [dictMapping.paymentType],
  {
    treeDictCodes: [],
  });

const initDictData = async () => {
  await loadDicts();
  paymentTypeOptions.value = getDictList(dictMapping.paymentType);//款项类型
};

// 获取列表数据
const getDataList = async () => {
  if (!props.conId) {
    return;
  }
  try {
    tableLoading.value = true;
    const { belongMonth, createDate, ...rest } = queryParams.value;
    const params = {
      ...rest,
      conId: props.conId,
      createDateStart: createDate && createDate.length ? createDate[0] : undefined,
      createDateEnd: createDate && createDate.length ? createDate[1] : undefined,
      belongMonthStart: formatDateRange(belongMonth, 'start'),
      belongMonthEnd: formatDateRange(belongMonth, 'end'),
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    }
    const res = await paymentRequestApi.getPayList(params);
    if (res.code === 200) {
      tableData.value = res.data?.records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    console.error("获取列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
  getDataList();
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
// 刷新
const handleRefresh = () => {
  resetPagination();
  getDataList();
};

// 新增
const handleAdd = async () => {
  // 校验是否有签署文件，如果没有签署文件，则先上传签署文件
  if (addLoading.value) return;
  try {
    addLoading.value = true;
    const res = await attachmentApi.getAnnexList({ conId: props.conId });
    if (res.code === 200) {
      const list = res.data || [];
      const hasSignFile = list.some((item: any) => item.annexType == 1);
      if (!hasSignFile) {
        ElMessage.warning("签署文件缺失，请联系合同管理员上传!");
        return;
      }
      router.push({
        path: "/con/payment-application/add",
        query: {
          projId: props.projId, // 项目ID
          conId: props.conId, // 合同ID
        },
      });
    }
  } catch (error) {
    console.error("获取附件失败:", error);
  } finally {
    addLoading.value = false;
  }
};
// 编辑
const handleEdit = async ({ id }) => {
  try {
    const res = await attachmentApi.getAnnexList({ conId: props.conId });
    if (res.code === 200) {
      const list = res.data || [];
      const hasSignFile = list.some((item: any) => item.annexType == 1);
      if (!hasSignFile) {
        ElMessage.warning("签署文件缺失，请联系合同管理员上传!");
        return;
      }
      router.push({
        path: "/con/payment-application/edit",
        query: {
          projId: props.projId, // 项目ID
          conId: props.conId, // 合同ID
          paymentId: id, // 付款申请ID
        },
      });
    }
  } catch (error) {
    console.error("获取附件失败:", error);
  }
};

// 详情
const handleDetail = ({ id }) => {
  router.push({
    path: "/con/payment-application/detail",
    query: {
      paymentId: id, // 付款ID
      conId: props.conId, // 合同台账ID（合同单据ID）
      projId: props.projId,
    },
  });
};

// 删除
const handleDelete = ({ id }) => {
  ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
    .then(async () => {
      try {
        const res = await paymentRequestApi.delPay({ id });
        if (res.code === 200) {
          ElMessage.success("删除成功");
          resetPagination();
          getDataList();
        }
      } catch (error) {
        console.error("删除失败:", error);
      }
    })
    .catch(() => { });
};

// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(() => {
  initDictData();
  getDataList();
});
</script>

<style lang="scss" scoped>
.payment-application-wrapper {
  border-radius: 12px;
  width: 100%;
  height: 100%;
  padding: 3px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
}

/* 卡片容器 */
.pa-card {
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  // overflow: hidden;
  transition: box-shadow 0.25s ease;

  &:hover {
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.09);
  }

  // 表格样式
  table {
    width: 100%;
    min-width: 800px; // 设置最小宽度，确保内容不会挤在一起
    border-collapse: collapse;
  }
}

/* 工具栏：左标题 / 右操作 */
.pa-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fafcff 0%, #ffffff 100%);
}

.pa-toolbar__title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pa-toolbar__name {
  position: relative;
  padding-left: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 16px;
    border-radius: 2px;
    background: #409eff;
  }
}

.pa-toolbar__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 筛选区域 */
.pa-filter {
  padding: 12px 14px 0;

  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

.table-container {
  flex: 1;
  padding: 0 12px 12px;
  box-sizing: border-box;
}

/* —— 刷新按钮：重点优化 —— */
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;

  .refresh-icon {
    transition: transform 0.3s ease;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.35);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
  }

  &.is-refreshing .refresh-icon {
    animation: pa-spin 0.8s linear infinite;
  }
}

@keyframes pa-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

/* 新增按钮：与刷新按钮一致的悬浮反馈 */
.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.25);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
}

/* 行内操作链接：悬浮微提示 */
.row-link {
  font-weight: 500;
  transition: opacity 0.15s ease;

  &:hover {
    opacity: 0.85;
  }
}
</style>

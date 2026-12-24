<!-- 实付登记 列表 -->
<template>
  <div class="payment-register-wrapper">
    <BaseSearchCard>
      <template #form>
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
          <el-form-item label="业务板块" prop="segId">
            <SegSelector v-model="queryParams.segId" :width="220" @change="changeSeg" isAuth />
          </el-form-item>
          <el-form-item label="项目名称" prop="projIds">
            <ProjectSelector v-model="queryParams.projIds" :width="220" :link-seg="true" :seg-ids="queryParams.segId"
              multiple />
          </el-form-item>
          <el-form-item label="费用归属期间" prop="belongMonth">
            <el-date-picker v-model="queryParams.belongMonth" type="month" value-format="YYYY-MM" placeholder="费用归属期间"
              style="width: 220px" />
          </el-form-item>
          <el-form-item label="入账状态" prop="isLocked">
            <el-select v-model="queryParams.isLocked" placeholder="请选择" style="width: 220px" clearable>
              <el-option label="已入账" :value="true" />
              <el-option label="未入账" :value="false" />
            </el-select>
          </el-form-item>
          <el-form-item label="流程状态" prop="wfStatus">
            <BaseEnumSelect v-model="queryParams.wfStatus" :options="processStatus" placeholder="请选择状态" multiple
              :width="'220px'" @change="changeWfStatus" />
          </el-form-item>
          <el-form-item label="归档日期" prop="archDate">
            <el-date-picker v-model="queryParams.archDate" type="daterange" range-separator="至"
              value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
          <el-form-item label="请款类型" prop="reqType">
            <BaseEnumSelect v-model="queryParams.reqType" :options="ReqTypeEnum" placeholder="请选择请款类型"
              :width="'220px'" />
          </el-form-item>
          <el-form-item label="申请日期" prop="applyDate">
            <el-date-picker v-model="queryParams.applyDate" type="daterange" range-separator="至"
              value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
          <el-form-item label="支付日期" prop="payDate">
            <el-date-picker v-model="queryParams.payDate" type="daterange" range-separator="至" value-format="YYYY-MM-DD"
              start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
          <el-form-item label="费用所属公司" prop="compId">
            <BaseEnumSelect v-model="queryParams.compId" :options="companyOptions" labelKey="compName" valueKey="id"
              placeholder="请选择公司" :width="'220px'" />
          </el-form-item>
        </el-form>
      </template>
      <template #actions>
        <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、合同/立项单号、合同/立项名称、供应商名称、付款单号、收款方账户名、申请人"
          width="636px" />
        <el-button type="primary" @click="handleSearch">
          <el-icon>
            <Search />
          </el-icon>搜索
        </el-button>
        <el-button @click="handleReset">
          <el-icon>
            <Refresh />
          </el-icon> 重置
        </el-button>
        <el-button type="primary" :loading="exportLoading" @click="handleExport">
          <el-icon>
            <Download />
          </el-icon>导出
        </el-button>
      </template>
    </BaseSearchCard>

    <div class="table-wrapper">
      <!-- 状态tab切换 -->
      <div class="tab-wrapper">
        <el-tabs v-model="queryParams.payStatus" @tab-change="handleTabChange">
          <el-tab-pane label="未支付" name="未支付" />
          <el-tab-pane label="已支付(部分)" name="部分支付" />
          <el-tab-pane label="全部支付" name="全部支付" />
          <el-tab-pane label="所有请款单" name="ALL" />
        </el-tabs>

      </div>

      <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <!-- 付款单号 -->
        <template #reqNo="{ row }">
          <el-link type="primary" :underline="'hover'" @click="handleViewDetail(row)">
            {{ row.reqNo || "" }}
          </el-link>
        </template>
        <!-- 审批状态 0=草稿，10=审批中，40=已审批，80=作废，99=其他 -->
        <template #flowStatus="{ row }">
          <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.flowStatus || 0)">
            {{ getEnumLabel(conBillStatusEnum, row?.flowStatus || 0) }}
          </el-tag>
        </template>
        <!-- 是否入账 -->
        <template #isLocked="{ row }">
          <el-tag size="small" :type="row.isLocked ? 'success' : 'info'">
            {{ row.isLocked ? "已入账" : "未入账" }}
          </el-tag>
        </template>

        <!-- 只有已审批并且未锁定才能登记 -->
        <template #action="{ row }">
          <TableActions :row="row" :actions="actionList" :max-visible="2" @action="handleAction" />
        </template>
      </vxe-editable-table>
    </div>

    <!-- 批量付款登记 弹窗 -->
    <BatchRegisterDialog v-model="batchDialog" :currentRow="currentRow" @success="getDataList" />
    <!-- 单项登记 弹窗 -->
    <SingleRegisterDialog v-model="singleDialog" :currentRow="currentRow" @success="getDataList" />
    <!-- 查看弹窗 -->
    <ViewDialog v-model="viewDialog" :currentRow="currentRow" @success="getDataList" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import BatchRegisterDialog from "./batch-register-dialog.vue";
import SingleRegisterDialog from "./single-register-dialog.vue";
import ViewDialog from "./view-dialog.vue";
import { payRegisterApi } from "@/api/cost/payment-manage/payment-register-api.ts";
import { getEnumLabel, getEnumType } from "@/utils/enum.ts";
import { useMenuStore } from "@/stores/menu-store";
import { formatThousandWithPlaces } from "@/utils/big-number.ts";
import { PERMISSIONS } from "@/constants/permission.ts";
import { conBillStatusEnum, ReqTypeEnum } from "@/constants/contract-manage/enums.ts";
import { exportExcelWithStyle } from "@/utils/export-excel.ts";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import TableActions from "@/components/base/table-actions.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import mdApi from "@/api/system/md-api.ts";

defineOptions({ name: "payment-register" });

const router = useRouter();
const menuStore = useMenuStore();

const bizITypeMapping = {
  NCON_CST: "非合同请款支付",
  NCON_FEE: "费用报销支付",
  CON_PAY: "合同支付",
}

const queryParams = ref({
  projIds: [],
  segId: undefined,
  belongMonth: undefined,
  applyDate: [],
  archDate: [],
  payDate: [],
  wfStatus: [40], // 0=草稿, 10=审批中, 40=已审批, 80=作废, 99=其他
  payStatus: "未支付", // 未支付  部分支付  全部支付
  isLocked: undefined,
  compId: undefined,
  reqType: 0,
  keyWord: undefined,
});
// 板块切换：清空项目（组件只按板块过滤数据，不清空已选值）
const changeSeg = () => {
  queryParams.value.projIds = [];
  queryParams.value.compId = undefined;
  companyOptions.value = [];
  if (queryParams.value.segId) {
    getCompanyList(queryParams.value.segId);
  }
};

const tableLoading = ref(false);
const tableData = ref([]);
const batchDialog = ref(false);
const singleDialog = ref(false);
const viewDialog = ref(false);
const currentRow = ref(null);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const exportLoading = ref(false);
const companyOptions = ref([]);

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60 },
  { prop: "flowTitle", label: "标题", width: 200 },
  { prop: "projName", label: "项目名称", width: 120 },
  { prop: "segName", label: "业务板块", width: 90 },
  { prop: "compName", label: "费用所属公司", width: 180 },
  { prop: "itemName", label: "合同/立项名称", width: 150 },
  { prop: "itemNo", label: "合同/立项单号", width: 200 },
  {
    prop: "bizItemName", label: "单据类型", width: 150, formatter: (val, row) => {
      const name = bizITypeMapping[row.bizType] || row.bizItemName
      return name
    }
  },
  { prop: "supName", label: "供应商", width: 150 },
  { slots: { default: "reqNo" }, label: "付款单号", width: 200 },
  { prop: "reqDesc", label: "付款申请说明", width: 200 },
  { prop: "belongMonth", label: "费用归属期间", width: 110 },
  { prop: "finaTypeName", label: "费用类型", width: 120 },
  { prop: "payableAmt", label: "请款金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "paidAmt", label: "支付金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "payStatus", label: "付款状态", width: 100 },
  { prop: "applyUserName", label: "申请人", width: 90 },
  { prop: "maxPayDate", label: "最近支付日期", width: 100 },
  { prop: "applyDate", label: "申请日期", width: 100 },
  { slots: { default: "flowStatus" }, label: "审批状态", width: 100 },
  { prop: "archDate", label: "归档日期", width: 150 },
  { slots: { default: "isLocked" }, label: "是否入账", width: 90 },
  { label: "操作", width: 220, slots: { default: "action" }, fixed: "right" },
];
// 是否可以登记：按「未付净额」判据（应付净值 − 实付净值），≤0 表示无剩余额度
// 单独判未付净额而非支付状态：全额冲销后应付/实付净值均为 0，状态仍是“未支付”，
// 若只看 payStatus !== '全部支付' 会把已冲销单据重新放出来诱导付款
const canRegister = (row) => {
  const hasPermission = menuStore.hasExactPermission(PERMISSIONS.PAY_LEDGER_REG)
  const unpaidAmt = Number(row.unpaidAmt ?? (Number(row.payableAmt || 0) - Number(row.paidAmt || 0)))
  return (
    hasPermission &&
    row.flowStatus === 40 &&      // 已审批
    !row.isLocked &&              // 未入账
    unpaidAmt > 0                 // 还有未付净额
  )
}

// 是否可以入账
const canEntry = (row) => {
  const hasPermission = menuStore.hasExactPermission(PERMISSIONS.PAY_LEDGER_ENTRY)
  return (
    hasPermission &&
    row.flowStatus === 40 &&      // 已审批
    !row.isLocked &&              // 未入账
    row.payStatus === '全部支付'   // 已全部支付
  )
}
// 是否禁用登记
const disabledRegister = (row) => !canRegister(row)
// 是否禁用入账
const disabledEntry = (row) => !canEntry(row)
// 是否可以入账撤回
const canRevoke = (row) => {
  const hasPermission = menuStore.hasExactPermission(PERMISSIONS.PAY_LEDGER_REVOKE)
  return hasPermission && row.isLocked
}
/** 操作项配置 */
const actionList: any[] = [
  {
    key: "batch-register",
    label: "批量登记",
    type: "primary",
    disabled: (row) => disabledRegister(row),
  },
  {
    key: "single-register",
    label: "单项登记",
    type: "primary",
    disabled: (row) => disabledRegister(row),
  },
  {
    key: "detail",
    label: "明细",
    type: "primary",
    disabled: (row) => row.flowStatus !== 40,
  },
  {
    key: "entry",
    label: "入账",
    type: "primary",
    disabled: (row) => disabledEntry(row),
  },
  {
    key: "revoke",
    label: "入账撤回",
    type: "primary",
    disabled: (row) => !canRevoke(row),
  },
];
/** 统一事件分发 */
const handleAction = ({ key, row }: { key: string; row: any }) => {
  const map: Record<string, (r: any) => void> = {
    'batch-register': batchRegister,
    'single-register': singleRegister,
    detail: handleView,
    entry: handleEntry,
    revoke: handleRevoke,
  };
  map[key]?.(row);
};
// 只查询审批中、已审批
const processStatus = computed(() => {
  const filterData = conBillStatusEnum.filter((item) => item.value == 10 || item.value == 40);
  return filterData;
})
// 手动分页
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end)
});
const buildParams = () => {
  const { applyDate, payDate, archDate, payStatus, ...rest } = queryParams.value;
  return {
    ...rest,
    payStatus: payStatus === 'ALL' ? undefined : payStatus,
    reqDateStart: applyDate?.[0],
    reqDateEnd: applyDate?.[1],
    archDateStart: archDate?.[0],
    archDateEnd: archDate?.[1],
    payDateStart: payDate?.[0],
    payDateEnd: payDate?.[1],
    isPayable: payStatus === '未支付' ? true : false, // 未支付时只查可支付数据
  };
};
// 获取列表数据
const getDataList = async () => {
  try {
    tableLoading.value = true;
    const params = buildParams();
    tableData.value = [];
    const mainRes = await payRegisterApi.getPayLedgerMain(params);
    if (mainRes.code === 200) {
      tableData.value = mainRes.data || [];
      total.value = mainRes.data?.length || 0;
    }
  } catch (error) {
    console.error("获取实付登记列表失败:", error);
  } finally {
    tableLoading.value = false;
  }
};
const handlePaginationChange = (params: any) => {
  currentPage.value = params.currentPage;
  pageSize.value = params.pageSize;
};
// tab切换处理
const handleTabChange = (tabName: string) => {
  queryParams.value.payStatus = tabName;
  handleSearch();
};

const handleSearch = () => {
  resetPagination();
  getDataList();
};
const resetPagination = () => {
  currentPage.value = 1;
  pageSize.value = 20;
}
const handleReset = () => {
  resetPagination();
  companyOptions.value = [];
  queryParams.value.projIds = [];
  queryParams.value.segId = undefined;
  queryParams.value.belongMonth = undefined;
  queryParams.value.applyDate = [];
  queryParams.value.archDate = [];
  queryParams.value.payDate = [];
  queryParams.value.wfStatus = [40]; // 0=草稿, 10=审批中, 40=已审批, 80=作废, 99=其他
  // queryParams.value.payStatus = "未支付";
  queryParams.value.isLocked = undefined;
  queryParams.value.compId = undefined;
  queryParams.value.reqType = 0;
  queryParams.value.keyWord = undefined;
  getDataList();
};
const changeWfStatus = (val) => {
  // if (val.length === 0) {
  //   queryParams.value.wfStatus = [40];
  // } else {
  //   queryParams.value.wfStatus = val;
  // }
}
// 导出当前查询条件下的全部数据
const handleExport = async () => {
  try {
    exportLoading.value = true;
    const params = buildParams();
    const res = await payRegisterApi.getPayLedgerMain(params);
    if (res.code === 200) {
      let list = res.data || [];
      // 构建导出列配置（单级表头，无 children）
      const exportColumns = [
        { label: '标题', prop: 'flowTitle', width: 200 },
        { label: '项目名称', prop: 'projName', width: 120 },
        { label: '业务板块', prop: 'segName', width: 90 },
        { label: '费用所属公司', prop: 'compName', width: 180 },
        { label: '合同/立项名称', prop: 'itemName', width: 150 },
        { label: '合同/立项单号', prop: 'itemNo', width: 200 },
        {
          label: '单据类型',
          prop: 'bizItemName',
          formatter: (row: any) => bizITypeMapping[row.bizType] || row.bizItemName,
          width: 150,
        },
        { label: '供应商', prop: 'supName', width: 150 },
        { label: '付款单号', prop: 'reqNo', width: 200 },
        { label: '付款申请说明', prop: 'reqDesc', width: 200 },
        { label: '费用归属期间', prop: 'belongMonth', width: 110 },
        { label: '费用类型', prop: 'finaTypeName', width: 120 },
        {
          label: '请款金额',
          prop: 'payableAmt',
          formatter: (row: any) => formatThousandWithPlaces(row.payableAmt || 0),
          width: 120,
        },
        {
          label: '支付金额',
          prop: 'paidAmt',
          formatter: (row: any) => formatThousandWithPlaces(row.paidAmt || 0),
          width: 120,
        },
        { label: '付款状态', prop: 'payStatus', width: 100 },
        { label: '申请人', prop: 'applyUserName', width: 90 },
        { label: '最近支付日期', prop: 'maxPayDate', width: 100 },
        { label: '申请日期', prop: 'applyDate', width: 100 },
        {
          label: '审批状态',
          prop: 'flowStatus',
          formatter: (row: any) => getEnumLabel(conBillStatusEnum, row.flowStatus),
          width: 100,
        },
        { prop: "archDate", label: "归档日期", width: 150 },
        {
          label: '是否入账',
          prop: 'isLocked',
          formatter: (row: any) => (row.isLocked ? '已入账' : '未入账'),
          width: 90,
        },
      ];

      await exportExcelWithStyle(
        list,
        exportColumns,
        '实付登记列表',
        {
          includeIndex: false,   // 是否添加序号列
          headerBgColor: 'FFD3D3D3',
          fontName: '微软雅黑',
          headerFontSize: 10,
          bodyFontSize: 10,
        }
      );

      ElMessage.success('导出成功');
    }
  } catch (error) {

  } finally {
    exportLoading.value = false;
  }
}
// 批量登记
const batchRegister = async (row) => {
  if (row.flowStatus == 40) {
    currentRow.value = row;
    batchDialog.value = true;
  }
};
// 单项登记
const singleRegister = (row) => {
  if (row.flowStatus == 40) {
    currentRow.value = row;
    singleDialog.value = true;
  }
};
// 查看
const handleView = async (row) => {
  currentRow.value = row;
  viewDialog.value = true;
};
/**
 * 确认入账/撤回入账
 * @param row 当前行数据
 * @param status 1:确认入账 0:撤回入账
 */
const handleConfirm = async (row: any, status: 0 | 1) => {
  const isEntry = status === 1;
  const actionText = isEntry ? "入账" : "撤回入账";

  await confirmAction({
    message: `确认${actionText}吗？`,
    action: () =>
      payRegisterApi.savePayConfirm({
        bizType: row.bizType,
        bizBillId: row.bizBillId,
        status: status,
      }),
    successMessage: "操作成功",
    errorMessage: false,
    onSuccess: () => getDataList(),
    onException: (error) => console.error(`${actionText}失败`, error),
  });
};
// 入账
const handleEntry = (row: any) => handleConfirm(row, 1);

// 入账撤回
const handleRevoke = (row: any) => handleConfirm(row, 0);

// 查看单据详情
const handleViewDetail = async (row) => {
  const { bizType, bizId, projId } = row;
  if (!bizType || !bizId) return;
  switch (bizType) {
    case 'CON_PAY':
      // 合同支付
      router.push({
        path: "/con/payment-application/detail",
        query: {
          paymentId: bizId, // 付款ID
          projId: projId,
        },
      });
      break;
    case 'NCON_FEE':
      // 费用报销
      router.push({
        path: "/ncon/fee-payment/detail",
        query: {
          feePaymentId: bizId, // 费用报销ID
        },
      });
      break;
    case 'NCON_CST':
      // 非合同请款
      router.push({
        path: "/ncon/cst-payment/detail",
        query: {
          cstPaymentId: bizId, // 非合同请款ID
        },
      });
      break;
    default:
      break;
  }
}
// 获取板块下的公司
const getCompanyList = async (segId: number) => {
  try {
    const res = await mdApi.getProjCompanyList({ segId });
    // 避免快速切换板块/重置后，旧请求晚返回覆盖当前公司选项
    if (queryParams.value.segId !== segId) return;
    if (res.code === 200) {
      companyOptions.value = res.data || [];
    }
  } catch (error) {
    console.error("获取公司列表失败:", error);
  }
};

onMounted(async () => {
  getDataList(); // 初始化加载数据
});
</script>

<style lang="scss" scoped>
.payment-register-wrapper {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 15px;
  box-sizing: border-box;
  // background: #fff;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    overflow: hidden;
    padding: 12px 12px;
    box-sizing: border-box;
  }

  .tab-wrapper {
    margin-bottom: 16px;

    :deep(.el-tabs) {
      .el-tabs__header {
        margin-bottom: 0;
      }
    }
  }
}
</style>

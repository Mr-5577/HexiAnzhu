<!-- 发票明细 列表 -->
<template>
  <div class="invoice-verification-wrapper">
    <BaseSearchCard>
      <template #form>
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
          <el-form-item label="业务板块" prop="segId">
            <BaseEnumSelect v-model="queryParams.segId" :options="segOptions" labelKey="segName" valueKey="id"
              :clearable="false" placeholder="请选择业务板块" :width="'220px'" @change="changeSeg" />
          </el-form-item>
          <el-form-item label="项目名称" prop="projIds">
            <BaseEnumCascader v-model="queryParams.projIds" :options="projectData" value-key="orgId" label-key="orgName"
              multiple expand-trigger="hover" placeholder="请选择项目" :width="220" clearable filterable />
          </el-form-item>
          <el-form-item label="发票状态" prop="invStatus">
            <BaseEnumSelect v-model="queryParams.invStatus" :options="invoiceStatusEnum" multiple clearable
              placeholder="请选择状态" :width="'220px'" />
          </el-form-item>
          <el-form-item label="发票类型" prop="invTypes">
            <BaseEnumSelect v-model="queryParams.invTypes" :options="invoiceTypesEnum" :valueKey="'label'"
              :labelKey="'label'" multiple clearable placeholder="请选择发票类型" :width="'220px'" />
          </el-form-item>
          <el-form-item label="开票日期" prop="invDate">
            <el-date-picker v-model="queryParams.invDate" type="daterange" range-separator="至" value-format="YYYY-MM-DD"
              start-placeholder="开始日期" end-placeholder="结束日期" style="width: 220px" />
          </el-form-item>
        </el-form>
      </template>
      <template #actions>
        <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同/事项名称、合同/事项编号、发票号" width="636px" />
        <el-button type="primary" :loading="submitLoading" @click="handleSearch">
          <el-icon>
            <Search />
          </el-icon> 搜索
        </el-button>
        <el-button :loading="submitLoading" @click="handleReset">
          <el-icon>
            <Refresh />
          </el-icon> 重置
        </el-button>
        <el-button type="primary" plain :loading="exportLoading" @click="handleExport">
          <el-icon>
            <Download />
          </el-icon> 导出
        </el-button>
      </template>
    </BaseSearchCard>

    <div class="table-wrapper">
      <div v-if="hasLocate" class="locate-tip">
        <el-icon class="locate-tip__icon">
          <Filter />
        </el-icon>
        <span class="locate-tip__label">穿透定位：</span>
        <span class="locate-tip__no" :title="locateParams.itemNo">
          {{ locateParams.itemNo }}
        </span>
        <span class="locate-tip__sep">|</span>
        <span class="locate-tip__name" :title="locateParams.itemName">
          {{ locateParams.itemName }}
        </span>
        <el-button type="primary" link size="small" class="locate-tip__clear" @click="clearLocate">
          取消穿透
        </el-button>
      </div>
      <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'id'"
        :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
        :current-page="currentPage" @pagination-change="handlePaginationChange">
        <template #action="{ row }">
          <TableActions :row="row" :actions="actionList" :max-visible="3" @action="handleAction" />
        </template>
      </vxe-editable-table>
    </div>
    <!-- 发票明细 -->
    <InvoiceDetailDialog v-model="detailVisible" :invId="rowInvId" />
    <!-- 查验详情 -->
    <InspectionDetailDialog v-model="verifyDetailVisible" :verifyData="verifyData" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { invoiceManageApi } from "@/api/cost/payment-manage/invoice-manage-api";
import { formatPercent, formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { ElMessage, ElMessageBox, ElNotification } from "element-plus";
import { buildFileUrl } from "@/utils/file-path-util";
import { commonApi } from "@/api/cost/common-api";
import { invoiceStatusEnum, invoiceTypesEnum } from "@/constants/contract-manage/enums";
import TableActions from "@/components/base/table-actions.vue";
import InvoiceDetailDialog from "./invoice-detail-dialog.vue";
import InspectionDetailDialog from "./inspection-detail-dialog.vue";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission.ts";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api.ts";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api.ts";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api.ts";

defineOptions({ name: "invoice-verification" });

// 定位参数，用于穿透定位
const locateParams = ref<{ conId?: number | undefined, processId?: number | undefined, billId?: number | undefined, rowType?: string | undefined, itemName?: string, itemNo?: string }>({});

const queryParams = ref({
  segId: undefined,
  projIds: [],
  invStatus: [],
  invTypes: [],
  invDate: [],
  keyWord: undefined,
});
const segOptions = ref([]);
const projectOptions = ref([]);
const menuStore = useMenuStore();
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);

// 发票明细弹窗
const detailVisible = ref(false);
const rowInvId = ref(undefined);
const verifyDetailVisible = ref(false);
const verifyData = ref({
  bizCode: undefined,
  invMid: undefined,
  annexId: undefined,
});

// 是否有定位参数
const hasLocate = computed(
  () => !!(locateParams.value.conId || locateParams.value.processId || locateParams.value.billId)
);

const projectData = computed(() => {
  const segId = queryParams.value.segId;
  if (segId) {
    if (segId == 9999) {
      // 选择全部，返回地产项目
      return projectOptions.value.filter((item) => item.orgId == 2) || [];
    } else {
      return projectOptions.value.filter((item) => item.orgId == segId) || [];
    }
  } else {
    return [];
  }
});

const columns: TableColumnItem[] = [
  { type: "index", label: "序号", width: 60, fixed: "left" },
  { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
  { prop: "projName", label: "项目名称", width: 120, fixed: "left" },
  { prop: "compName", label: "甲方公司", width: 120, fixed: "left" },
  { prop: "itemName", label: "合同/事项名称", minWidth: 150, fixed: "left" },
  { prop: "itemNo", label: "合同/事项编号", width: 220, fixed: "left" },
  { prop: "invNo", label: "发票号", width: 200 },
  { prop: "billNo", label: "请款单号", width: 200 },
  { prop: "invStatusName", label: "发票状态", width: 100 },
  { prop: "isValid", label: "查验状态", width: 100, formatter: (val) => val ? "查验成功" : "查验失败" },
  { prop: "isRepeatName", label: "是否重复", width: 90 },
  {
    prop: "validateMsg", label: "查验描述", width: 150,
    formatter: (value, row) => {
      const { isValid, badStatus } = row;
      const isBad = Number(badStatus) === 1;
      // 查验成功：不看描述原值，仅由 badStatus 决定（0-正常 1-购方主体不一致）
      if (isValid) {
        return isBad ? "正常，购方主体不一致" : "正常";
      }
      // 查验失败：显示描述原值，badStatus=1 时拼接提示
      return isBad ? (value ? `${value}，购方主体不一致` : "购方主体不一致") : (value || "");
    }
  },
  { prop: "invDate", label: "开票日期", width: 120 },
  { prop: "invcAmt", label: "发票总金额", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "notTaxAmt", label: "不含税金额", width: 110, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "taxAmt", label: "税额", width: 90, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "taxRate", label: "税率", width: 90, formatter: (val) => formatPercent(val) },
  { prop: "invType", label: "发票类型", width: 150 },
  {
    prop: "annexId", label: "发票附件", width: 100,
    formatter: (v) => {
      return v ? "查看附件" : "";
    },
    clickable: true, // 点击单元格触发 onClick 事件
    onClick: (row) => {
      handleViewAnnex(row);
    },
  },
  { label: "操作", width: 300, slots: { default: "action" }, fixed: "right" },
];
// 允许“人工通过”的发票状态：待查验(0)、待人工审核(2)、人工拒绝(4)
const PASS_ALLOWED_STATUS = [0, 2, 4];
// 允许“人工驳回”的发票状态：待查验(0)、合格发票(1)、待人工审核(2)、人工通过(3)
const REJECT_ALLOWED_STATUS = [0, 1, 2, 3];
// 人工通过权限
const hasPassPermission = computed(() =>
  menuStore.hasExactPermission(PERMISSIONS.INVOICE_MANAGE_PASS),
);
// 人工驳回权限
const hasRejectPermission = computed(() =>
  menuStore.hasExactPermission(PERMISSIONS.INVOICE_MANAGE_REJECT),
);
// 发票查验权限
const hasVerifyPermission = computed(() =>
  menuStore.hasExactPermission(PERMISSIONS.INVOICE_MANAGE_VERIFY),
);
/** 操作项配置 */
const actionList: any[] = [
  {
    key: "invoice-inspect",
    label: "发票查验",
    type: "primary",
    // 有查验权限 且 有附件 且 状态不为 合格发票(1) 才可点
    disabled: (row) =>
      !hasVerifyPermission.value || !row?.annexId || row?.invStatus == 1,
  },
  {
    key: "invoice-detail",
    label: "发票明细",
    type: "primary",
  },
  {
    key: "verify-detail",
    label: "查验详情",
    type: "primary",
  },
  {
    key: "pass",
    label: "人工通过",
    type: "primary",
    // 有权限 且 状态为 待查验(0)、待人工审核(2)、人工拒绝(4) 才可点
    disabled: (row) => !hasPassPermission.value || !PASS_ALLOWED_STATUS.includes(row?.invStatus),
  },
  {
    key: "reject",
    label: "人工驳回",
    type: "primary",
    // 有 权限 且 状态为 待查验(0)、合格发票(1)、待人工审核(2)、人工通过(3) 才可点
    disabled: (row) => !hasRejectPermission.value || !REJECT_ALLOWED_STATUS.includes(row?.invStatus),
  },
];
/** 统一事件分发 */
const handleAction = ({ key, row }: { key: string; row: any }) => {
  const map: Record<string, (r: any) => void> = {
    'verify-detail': verifyDetail, // 查验详情
    reject: handleReject, // 人工驳回
    pass: handlePass, // 人工通过
    'invoice-detail': invoiceDetail, // 发票明细
    'invoice-inspect': invoiceInspect, // 发票查验
  };
  map[key]?.(row);
};
const buildParams = () => {
  const { segId, invDate, ...rest } = queryParams.value;
  let segIds = [];
  if (segId) {
    if (segId == 9999) {
      // 全部传空数组
      segIds = [];
    } else {
      segIds = [segId];
    }
  }
  const params = {
    ...rest,
    segIds: segIds,
    invDateStart: invDate?.[0],
    invDateEnd: invDate?.[1],
    conId: locateParams.value.conId, // 定位参数
    processId: locateParams.value.processId, // 定位参数
    billId: locateParams.value.billId, // 定位参数
    bizType: locateParams.value.rowType, // 定位参数
  };
  return params;
}
// 获取列表数据
const getDataList = async () => {
  try {
    submitLoading.value = true;
    tableLoading.value = true;
    tableData.value = [];
    const params = {
      ...buildParams(),
      pageNum: currentPage.value,
      pageSize: pageSize.value,
    };
    const res = await invoiceManageApi.getInvoiceList(params);
    if (res.code === 200 && res.data) {
      tableData.value = res.data?.records || [];
      total.value = res.data?.total || 0;
    }
  } catch (error) {
    console.error("获取发票列表失败:", error);
  } finally {
    submitLoading.value = false;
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
};

/** 用户主动搜索：丢弃定位参数 */
const handleSearch = () => {
  locateParams.value = {}; // 丢弃定位参数
  resetPagination();
  getDataList();
};
/** 用户重置：丢弃定位参数 + 清空可见条件 */
const handleReset = () => {
  locateParams.value = {}; // 丢弃定位参数
  Object.keys(queryParams.value).forEach((key) => {
    if (Array.isArray(queryParams.value[key])) {
      queryParams.value[key] = [];
    } else {
      queryParams.value[key] = undefined;
    }
  });
  resetPagination();
  selectedDefaultSeg();
  getDataList();
};
/** 点击定位提示上的 ×，退出定位模式 */
const clearLocate = () => {
  locateParams.value = {};
  handleReset();
};
// 导出
const handleExport = async () => {
  try {
    exportLoading.value = true
    const params = buildParams();
    const fileBlob = await invoiceManageApi.exportInvoiceList({ ...params, isExport: true })
    if (!fileBlob || fileBlob.size === 0) {
      ElMessage.warning('导出文件为空，请检查数据')
    } else {
      ElMessage.success('导出成功！')
    }
  } catch (error) {
    console.error('导出失败:', error)
  } finally {
    exportLoading.value = false
  }
}
// 核查详情
const verifyDetail = (row: any) => {
  verifyData.value = {
    invMid: row.invId,
    bizCode: row.srcType,
    annexId: row.annexId,
  }
  verifyDetailVisible.value = true;
};

// 人工通过
const handlePass = (row: any) => manualAudit(row, { title: '人工通过', label: '通过原因', api: invoiceManageApi.invoicePass });
// 人工驳回
const handleReject = (row: any) => manualAudit(row, { title: '人工驳回', label: '驳回原因', api: invoiceManageApi.invoiceReject });
const manualAudit = async (row: any, opt: {
  title: string;
  label: string;
  api: (p: any) => Promise<any>;
}) => {
  let value = '';
  try {
    ({ value } = await ElMessageBox.prompt(`请输入${opt.label}`, opt.title, {
      confirmButtonText: `确认${opt.label.slice(0, 2)}`,
      cancelButtonText: '关闭',
      type: 'warning',
      inputType: 'textarea',
      inputValidator: (v) => (v?.trim() ? true : `${opt.label}不能为空`),
    }));
  } catch {
    return; // 用户取消
  }
  try {
    const res = await opt.api({ invId: row.invId, srcType: row.srcType, reason: value.trim() });
    if (res.code === 200) {
      ElMessage.success('操作成功');
      getDataList();
    }
  } catch (error) {
    console.error(error);
  }
};

// 发票详情
const invoiceDetail = async (row: any) => {
  if (!row.invId) return;
  rowInvId.value = row.invId;
  detailVisible.value = true;
};
// 发票查验
const invoiceInspect = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("该发票没有附件，无法进行查验");
    return;
  }
  let loadingNotify: any = null
  try {
    // 先查验
    loadingNotify = ElNotification({
      title: '查验中',
      message: '正在识别并查验发票，请稍候...',
      type: 'info',
      position: 'top-right',
      duration: 0, // 不自动关闭
    })
    const result = await commonApi.recognizeAndCheckInvoice({ annexId: row.annexId });
    // 先关 loading 通知
    loadingNotify?.close()
    loadingNotify = null
    if (result.code === 200 && result.data) {
      const { finalData, recognizeData, checkData } = result.data;
      // 查验的发票结果 InvoiceValidate=1 表示真发票
      if (finalData?.InvoiceValidate === 1) {
        const { srcType, invId, bizType, billId, bizId } = row
        const params = {
          conInvId: srcType === 'CON' ? invId : undefined, //  合同发票主表ID
          nconInvId: srcType !== 'CON' ? invId : undefined, // 非合同发票主表ID
          finalData: finalData, // 查验结果
          recognizeData: recognizeData, // 识别结果
          checkData: checkData, // 校验结果
        }
        // 发票查验保存
        const saveRes = await invoiceManageApi.editInvoice(params)
        if (saveRes.code === 200) {
          ElMessage.success('查验成功，发票查验结果已保存，正在更新OA数据...');
          // 更新OA数据
          let saveFlowRes;
          switch (bizType) {
            case 'CON_PAY':
              saveFlowRes = await paymentRequestApi.saveConPayFlow({ billId: billId, allowEdit: true });
              break;
            case 'NCON_CST':
              saveFlowRes = await cstPaymentApi.saveNconCstPaymentFlow({ id: bizId, allowEdit: true, });
              break;
            case 'NCON_FEE':
              saveFlowRes = await feePaymentApi.saveNconFeePaymentFlow({ id: bizId, allowEdit: true, });
              break;
          }
          if (saveFlowRes?.code === 200) {
            ElMessage.success("OA数据更新成功");
          }
          getDataList()
        }
      }
    } else {
      ElMessage.warning(result.message || "查验失败");
    }
  } catch (e) {
    console.error("查验失败", e);
  } finally {
    // 兜底关闭 loading，避免异常时通知一直挂着
    loadingNotify?.close()
  }
}
// 查看附件
const handleViewAnnex = async (row: any) => {
  if (!row.annexId) return;
  try {
    const res = await commonApi.getFileList({ annexId: row.annexId });
    if (res.code === 200 && res.data && res.data.length > 0) {
      const file = res.data[0];
      const fileUrl = file.annexPath;
      if (fileUrl) {
        const url = buildFileUrl(fileUrl);
        window.open(url, "_blank");
      } else {
        ElMessage.error("无法获取附件地址");
      }
    } else {
      ElMessage.error("附件不存在");
    }
  } catch (error) {
    ElMessage.error("查看附件失败，请稍后重试");
  }
};

// 获取业务板块
const getSegOptions = async () => {
  try {
    const res = await dictionaryApi.getsegmentList({ isAuth: true });
    if (res.code === 200 && res.data) {
      const list = res.data || [];
      // 判断是否同时存在“地产”和“建筑”
      const hasDiChan = list.some((item) => item.id === 2); // 地产
      const hasJianZhu = list.some((item) => item.id === 7); // 建筑

      if (hasDiChan && hasJianZhu) {
        const allOption = { id: 9999, segName: "全部" };
        segOptions.value = [allOption, ...list];
      } else {
        segOptions.value = list;
      }
    }
  } catch (error) {
    console.error("获取业务板块列表失败:", error);
  }
};
// 获取项目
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
// 设置默认选中第一个业务板块
const selectedDefaultSeg = () => {
  if (segOptions.value && segOptions.value.length > 0) {
    const firstSeg = segOptions.value[0];
    if (firstSeg) {
      queryParams.value.segId = firstSeg.id;
      changeSeg(firstSeg.id);
    }
  }
};
// 板块切换
const changeSeg = (val: number) => {
  queryParams.value.projIds = [];
};

/** 由父组件调用：根据信息定位发票 */
const searchInvoiceByLocate = (params: {
  conId?: number | undefined;
  processId?: number | undefined;
  billId?: number | undefined;
  rowType?: string | undefined;
  itemNo?: string;
  itemName?: string;
}) => {
  // 初始化查询参数
  Object.keys(queryParams.value).forEach((key) => {
    if (Array.isArray(queryParams.value[key])) {
      queryParams.value[key] = [];
    } else {
      queryParams.value[key] = undefined;
    }
  });
  // 定位参数
  locateParams.value = { conId: params.conId, itemName: params.itemName, itemNo: params.itemNo, rowType: params.rowType, processId: params.processId, billId: params.billId };
  resetPagination();
  getDataList();
};

onMounted(async () => {
  await Promise.all([getProjectOptions(), getSegOptions()]);
  // 先设置默认板块
  selectedDefaultSeg();
  // 再加载表格数据
  getDataList();
});
defineExpose({ searchInvoiceByLocate });
</script>

<style lang="scss" scoped>
.invoice-verification-wrapper {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 10px 14px;
  box-sizing: border-box;
  background: #f8f6f6;

  .table-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    overflow: hidden;
    padding: 12px 12px;
    min-height: 0;
  }

  .locate-tip {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 12px;
    margin-bottom: 10px;
    font-size: 13px;
    color: #4e5969;
    background: #eef6ff;
    border: 1px solid #c6e2ff;
    border-radius: 6px;

    &__icon {
      flex-shrink: 0;
      color: #0a649c;
      font-size: 15px;
    }

    &__label {
      flex-shrink: 0;
      color: #86909c;
    }

    &__name {
      flex-shrink: 0;
      max-width: 30%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #4e5969;
      font-variant-numeric: tabular-nums;
    }

    &__sep {
      flex-shrink: 0;
      color: #c6e2ff;
    }

    &__no {
      flex-shrink: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
      color: #0a649c;

    }

    &__clear {
      flex-shrink: 0;
      margin-left: auto;
    }
  }
}
</style>
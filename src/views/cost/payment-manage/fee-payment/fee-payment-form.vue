<!-- 费用支付 表单 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'费用报销审批'" :contract-no="billData.bizNo || ''" :submitter="formData.userName || ''"
      :submit-time="formData.createDate || ''" :status="billData.status" :show-status="true"
      :button-loading="submitLoading" :save-disabled="isReadonly" :submit-disabled="isReadonly"
      :delete-disabled="isReadonly || isAdd" :void-disabled="isReadonly || isAdd" :view-disabled="isAdd"
      @save="handleSave" @submit="handleSubmit" @delete="handleDelete" @void="handleCancel"
      @viewFlow="handleViewProcess">
    </BillHeader>

    <div class="form-scroll-area">
      <el-form ref="feePaymentFormRef" :model="formData" :rules="formRules" label-width="120px" class="adapt-form">
        <!-- 基本信息 -->
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          :project-options="projectOptions" @project-change="changeProject" />

        <!-- 报销事项 -->
        <div class="item-card" ref="feeInfoCardRef">
          <div class="section-title">报销事项</div>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="归属月份" prop="belongMonth" required>
                <el-date-picker v-model="formData.belongMonth" type="month" value-format="YYYY-MM-DD"
                  placeholder="请选择归属月份" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="费用类型" prop="finaTypeId" required>
                <el-cascader v-model="formData.finaTypeId" :options="feeTypeOptions" :show-all-levels="false" :props="{
                  expandTrigger: 'hover',
                  emitPath: false,
                  checkStrictly: false,
                  value: 'id',
                  label: 'finaTypeName',
                  children: 'children',
                }" placeholder="请选择费用类型" style="width: 100%" filterable :disabled="isReadonly" />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款类型" prop="reqType" required>
                <el-select v-model="formData.reqType" placeholder="请选择" style="width: 100%" :disabled="isReadonly"
                  @change="changeReqType">
                  <el-option v-for="item in ReqTypeEnum" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款金额" prop="reqAmt" required>
                <el-input-number v-model="formData.reqAmt" :precision="2" :controls="false" style="width: 100%"
                  :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24" v-if="isOffsetByInvoice">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="关联报销单" prop="srcBillId" required>
                <div class="relate-bill-box">
                  <template v-if="formData.srcBillId">
                    <el-link type="primary" :underline="'hover'" @click="handleViewBill">
                      {{ formData.srcBillTitle }}
                    </el-link>
                    <!-- <el-button type="danger" link :icon="Delete" title="移除" v-if="!isReadonly" /> -->
                  </template>
                  <span v-else class="relate-bill-placeholder">请选择关联报销单</span>
                  <el-button v-if="!isReadonly" plain type="primary" size="small" @click="openFeePayDialog">
                    {{ formData.srcBillId ? "重新选择" : "关联报销单" }}
                  </el-button>
                </div>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="关联报销单号" prop="srcBillNo">
                <el-input v-model="formData.srcBillNo" disabled placeholder="" />
              </el-form-item>
            </el-col>
            <!-- <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="付款单号" prop="processNo">
                <el-input
                  v-model="formData.processNo"
                  placeholder="付款单号"
                  style="width: 100%"
                  :disabled="isReadonly"
                />
              </el-form-item>
            </el-col> -->
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="请款说明" prop="reqDesc">
                <el-input v-model="formData.reqDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="请输入" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 扣款事项明细 -->
        <div class="item-card" ref="dedCardRef" v-if="!isOffsetByInvoice">
          <div class="section-title">款项调整</div>
          <template v-if="isReadonly">
            <base-table ref="dedTableRef" :columns="dedDetailColumns" :table-data="dedTable" :row-key="'uuid'"
              :pagination="false" :show-toolbar="false" :show-action-bar="false" :height="'200px'">
            </base-table>
          </template>
          <template v-else>
            <editable-table ref="dedTableRef" :row-key="'uuid'" :height="'200px'" v-model="dedTable"
              :columns="dedColumns" :pagination="false" :highlight-current-row="false" :show-summary="true"
              :compactEmpty="true" :editable="true" :on-save="handleDedSave">
              <template #actionBar>
                <div class="actionBar-buttons">
                  <el-button type="primary" size="small" @click="handleAddDed">
                    新增事项
                  </el-button>
                </div>
              </template>
              <template #actions="{ row }">
                <el-button link type="danger" @click="handleDeleteDed(row)">
                  删除
                </el-button>
              </template>
            </editable-table>
          </template>
          <div class="deduction-summary">
            实际请款：<span>{{ formatDecimal(actualReqAmt) }}</span>
          </div>
        </div>

        <!-- 请款明细 -->
        <div class="item-card" ref="payWayCardRef">
          <div class="section-title">请款明细</div>
          <div style="display: flex; justify-content: flex-end; margin-bottom: 8px">
            <el-button type="primary" size="small" :disabled="payWayTable.length == 0" @click="handleFinanceAlloc"
              v-if="!isAdd && menuStore.hasExactPermission(PERMISSIONS.FINA_ALLOC_NCON_FEE) && !isOffsetByInvoice">
              财务分摊
            </el-button>
            <el-button type="primary" size="small" @click="addPayWay" v-if="!isDetail && !isOffsetByInvoice">
              新增请款明细
            </el-button>
          </div>
          <template v-if="isReadonly">
            <base-table ref="payWayTableRef" :columns="payWayDetailColumns" :table-data="payWayTable" :row-key="'uuid'"
              :pagination="false" :show-toolbar="false" :show-action-bar="false" :height="'200px'">
            </base-table>
          </template>
          <template v-else>
            <editable-table ref="payWayTableRef" :row-key="'uuid'" :height="'200px'" v-model="payWayTable"
              :columns="payWayColumns" :pagination="false" :highlight-current-row="false" :show-summary="false"
              :compactEmpty="true" :editable="true" :on-save="handlePayWaySave">
              <template #actions="{ row }">
                <el-button link type="danger" @click="deletePayWay(row)" v-if="!isOffsetByInvoice">
                  删除
                </el-button>
              </template>
            </editable-table>
          </template>
          <div class="pay-summary">
            付款合计：<span>{{ formatDecimal(totalPayAmt) }}</span>
            <span v-if="!toBig(totalPayAmt).isEqualTo(toBig(actualReqAmt))" class="pay-error">
              （必须等于实际请款金额 {{ formatDecimal(actualReqAmt) }}）
            </span>
            <span v-else class="pay-success">（等于实际请款金额）</span>
          </div>
        </div>

        <!-- 发票登记 -->
        <div class="item-card" ref="invoiceCardRef">
          <div class="section-title">发票登记</div>
          <template v-if="isReadonly">
            <base-table ref="invoiceMTableRef" :columns="invoiceMDetailColumns" :table-data="invoiceMTable"
              :row-key="'uuid'" :pagination="false" :show-toolbar="false" :show-action-bar="false" :height="'200px'">
              <template #annexName="{ row }">
                <div class="annex-cell">
                  <el-link v-if="row.annexId" type="primary" :underline="'hover'" @click="handleViewAnnex(row)">
                    {{ row.annexName || "查看附件" }}
                  </el-link>
                </div>
              </template>
              <template #actions="{ row }">
                <div class="actions-btn">
                  <el-button link type="primary" :disabled="!(row.annexId && row.invoiceDs?.length)"
                    @click="detailInvoiceM(row)">
                    发票明细
                  </el-button>
                </div>
              </template>
            </base-table>
          </template>
          <template v-else>
            <editable-table ref="invoiceMTableRef" :row-key="'uuid'" :height="'200px'" v-model="invoiceMTable"
              :columns="invoiceMColumns" :pagination="false" :highlight-current-row="false" :show-summary="false"
              :compactEmpty="true" :editable="true">
              <template #actionBar>
                <div class="actionBar-buttons">
                  <el-button type="primary" size="small" @click="handleUploadInvoice">
                    上传发票
                  </el-button>
                </div>
              </template>

              <template #annexName="{ row }">
                <div class="annex-cell">
                  <el-link v-if="row.annexId" type="primary" :underline="'hover'" @click="handleViewAnnex(row)">
                    {{ row.annexName || "查看附件" }}
                  </el-link>
                </div>
              </template>

              <template #actions="{ row }">
                <div class="actions-btn">
                  <el-button link type="primary" :disabled="!row.annexId" @click="handleInspect(row)">
                    查验
                  </el-button>
                  <el-button link type="primary" :disabled="!(row.annexId && row.invoiceDs?.length)"
                    @click="detailInvoiceM(row)">
                    发票明细
                  </el-button>
                  <el-button link type="danger" @click="deleteInvoiceM(row)">
                    删除
                  </el-button>
                </div>
              </template>
            </editable-table>
          </template>
        </div>

        <!-- 相关附件 -->
        <div class="item-card">
          <div class="section-title">相关附件</div>
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="annexFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :maxSize="20" :unrestricted="true" :accept="''" button-text="选择文件" size="default" :disabled="isReadonly"
              @success="handleFileSuccess" />
          </el-form-item>
        </div>
      </el-form>

      <!-- 上传发票弹窗 -->
      <UploadInvoiceDialog v-model="uploadVisibleDialog" @success="getAnnexFileList" />
    </div>

    <!-- 发票明细 弹窗 -->
    <invoice-detail-dialog ref="invoiceDetailDialogRef" v-model="dialogVisible" :detailList="detailList"
      :disabled="isReadonly" @success="handleInvoiceDetailSuccess" />

    <!-- 财务分摊  :dialogMode="isDetail ? 'view' : 'edit'" -->
    <FinanceAllocationDialog ref="financeAllocationDialogRef" v-model="financeAllocVisible" :bizBillId="billData?.id"
      :bizId="paymentData?.id" :bizType="'NCON_FEE'" @select="getFinaList" @updateData="updateData">
    </FinanceAllocationDialog>

    <!-- 选择报销单弹窗组件 -->
    <ChooseFeePayDialog v-model="feePayVisibleDialog" :projId="formData?.projId" :segId="formData?.segId"
      @select="getSelectData"></ChooseFeePayDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, useTemplateRef, watch, nextTick } from "vue";
import { ElMessage, ElMessageBox, ElNotification } from "element-plus";
import EditableTable from "@/components/base/editable-table.vue";
import { EditableColumn } from "@/components/base/editable-table.vue";
import { v4 as uuidv4 } from "uuid";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useTagsStore } from "@/stores/tags-store";
import {
  conBillStatusEnum,
  invoiceStatusEnum,
  ReqTypeEnum,
} from "@/constants/contract-manage/enums";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api.ts";
import BaseUpload from "@/components/base/base-upload.vue";
import UploadInvoiceDialog from "@/components/business/upload-invoice-dialog.vue";
import InvoiceDetailDialog from "@/components/business/invoice-detail-dialog.vue";
import { commonApi } from "@/api/cost/common-api";
import { NconBillInvoiceM } from "@/types/cost/non-contract-manage/cst-payment-type.ts";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { useDict } from "@/composables/use-dict.ts";
import { dictMapping } from "@/utils/dict-mapping.ts";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { dateUtil } from "@/utils/date-util";
import { buildFileUrl } from "@/utils/file-path-util";
import { buildTree } from "@/utils/tree";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import FinanceAllocationDialog from "@/views/cost/finance-allocation/finance-allocation-dialog.vue";
import ChooseFeePayDialog from "@/components/business/choose-feePay-dialog.vue";
import { useMenuStore } from "@/stores/menu-store";
import { toBig, formatDecimal, BigNumber } from "@/utils/big-number.ts";
import { PERMISSIONS } from "@/constants/permission";

defineOptions({ name: "fee-payment-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  feePaymentId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  feePaymentId: undefined,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
}>();

const menuStore = useMenuStore();
const router = useRouter();
const userStore = useUserStore();
const tagsStore = useTagsStore();

const mode = ref<"add" | "edit" | "detail">(props.mode);
const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");

// ========== 卡片 DOM 引用（定位用） ==========
const feeInfoCardRef = ref<HTMLElement | null>(null);
const dedCardRef = ref<HTMLElement | null>(null);
const payWayCardRef = ref<HTMLElement | null>(null);
const invoiceCardRef = ref<HTMLElement | null>(null);

const dedTypeOptions = ref([]);
const feePaymentFormRef = ref();
const submitLoading = ref(false);
const annexFileList = ref([]);
const feeTypeOptions = ref([]);
const feeTypeFlatOptions = ref([]);
const uploadVisibleDialog = ref(false);
const feePayVisibleDialog = ref(false);

const payTypeOptions = computed(() => {
  const list = getDictList(dictMapping.payType);
  if (isOffsetByInvoice.value) {
    return list
  } else {
    // 过滤掉冲账选项
    return list.filter((item) => item.id != 2112);
  }
});

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: "NCON_FEE", // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同建安支付； NCON_FEE-非合同费用支付
});
const paymentData = ref({
  id: undefined,
  segId: undefined,
  projId: undefined,
  nconBillId: undefined,
  status: 0,
});
const flowBaseData = ref(null);
const flowListData = ref({
  bizItemCode: "",
  wfFlowId: null,
  wfStatus: 0,
  wfTitle: "",
});

const financeAllocVisible = ref(false); // 财务分摊弹窗

const initFormData = () => ({
  id: undefined,
  nconBillId: undefined,
  belongMonth: dateUtil().format("YYYY-MM"),
  finaTypeId: undefined,
  reqType: 0, // 请款类型,默认请款==> 0:请款,1:来票冲账
  processNo: "",
  reqAmt: 0,
  factReqAmt: 0,
  srcBillId: undefined, // 关联报销单ID
  srcBizId: undefined, // 关联费用报销的业务ID
  srcBillTitle: "", // 关联报销单标题
  srcBillNo: "", // 关联报销单编号
  reqDesc: "",
  invRecAmt: 0,
  invRcvdAmt: 0,
  invOweAmt: 0,
  bizTitle: "",
  segId: undefined,
  segName: "",
  segNo: "",
  deptName: "",
  mguName: "",
  projId: undefined,
  projName: "",
  compId: "",
  compName: "",
  userName: "",
  createDate: "",
});

const formData = ref(initFormData());

// 数据字典
const { getDictList, loadDicts } = useDict(
  [dictMapping.payType, dictMapping.dedType],
  {
    treeDictCodes: [dictMapping.dedType],
  },
);

// 请款信息校验规则
const formRules = computed(() => {
  let rules: any = {
    bizTitle: [{ required: true, message: "请输入标题", trigger: "change" }],
    segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compName: [{ required: true, message: "请选择项目所属公司", trigger: "change" }],
    reqType: [{ required: true, message: "请选择请款类型", trigger: "change" }],
    belongMonth: [
      { required: true, message: "请选择归属月份", trigger: "change" },
    ],
    finaTypeId: [
      { required: true, message: "请选择费用类型", trigger: "change" },
    ],
    reqAmt: [{ required: true, message: "请输入请款金额", trigger: "blur" }],
  };
  if (isOffsetByInvoice.value) {
    rules = {
      ...rules,
      srcBillId: [{ required: true, message: "请选择关联报销单", trigger: ["blur", "change"] }],
    }
  }
  return rules;
})

const handleViewBill = () => {
  if (!formData.value.srcBizId) return
  router.push({
    path: "/ncon/fee-payment/detail",
    query: {
      feePaymentId: formData.value.srcBizId, // 费用支付ID
    },
  });
}
const openFeePayDialog = () => {
  if (!formData.value.projId) {
    ElMessage.warning("请先选择项目");
    return
  }
  feePayVisibleDialog.value = true
}
// 获取选中的数据
const getSelectData = async (data) => {
  console.log('选择的数据', data);
  if (data && data.length > 0) {
    const [firstData] = data
    formData.value.srcBillId = firstData.nconBillId
    formData.value.srcBizId = firstData.id
    formData.value.srcBillTitle = firstData.bizTitle
    formData.value.srcBillNo = firstData.bizNo
  }
}
// 选择项目
const changeProject = async (value: number) => {
  if (value) {
    const res = await projectAreaApi.getInfoByProjId({ id: value });
    if (res.code === 200 && res.data) {
      const { compName, compId, segId, segName } = res.data;
      formData.value.compId = compId || "";
      formData.value.compName = compName || "";
      formData.value.segId = segId || "";
      formData.value.segName = segName || "";
      formData.value.finaTypeId = undefined;
      feeTypeOptions.value = [];
      feeTypeFlatOptions.value = [];
      getPayTypeOptions(segId);
    }
  } else {
    formData.value.compId = "";
    formData.value.compName = "";
    formData.value.segId = "";
    formData.value.segName = "";
    formData.value.finaTypeId = undefined;
    feeTypeOptions.value = [];
    feeTypeFlatOptions.value = [];
  }
  // 清除关联报销单相关字段
  formData.value.srcBillId = undefined
  formData.value.srcBizId = undefined
  formData.value.srcBillTitle = ""
  formData.value.srcBillNo = ""
};

// 查询费用类型
const getPayTypeOptions = async (segId: number) => {
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segId: segId });
    if (res.code === 200) {
      feeTypeFlatOptions.value = res.data || [];
      const dataTreeList = buildTree(res.data || []);
      // 过滤数据，费用支付过滤掉“建安类03”和“土地款类01”选项

      feeTypeOptions.value = dataTreeList.filter(
        (item: any) => item.finaTypeCode != "03" && item.finaTypeCode != "01",
      );
    }
  } catch (error) { }
};

// ==================== 数据定义 ====================
const dedTable = ref([]);
const invoiceMTable = ref([]);
const payWayTable = ref([]);

// ==================== 计算逻辑 ====================

// 1. 实际请款金额 = 请款金额 + 扣款金额汇总
const actualReqAmt = computed(() => {
  const reqAmt = toBig(formData.value.reqAmt || 0);
  let totalDedAmt = new BigNumber(0);
  dedTable.value.forEach((item) => {
    totalDedAmt = totalDedAmt.plus(toBig(item.dedAmt || 0));
  });
  return reqAmt.plus(totalDedAmt).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 2. 已收发票金额 = 发票列表发票总金额汇总
const receivedInvoiceAmt = computed(() => {
  let total = new BigNumber(0);
  invoiceMTable.value.forEach((item) => {
    total = total.plus(toBig(item.totalAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 3. 应收发票金额 = 实际请款金额
const receivableInvoiceAmt = computed(() => {
  return actualReqAmt.value;
});

// 4. 欠票金额 = 应收发票金额 - 已收发票金额
const oweInvoiceAmt = computed(() => {
  const receivable = toBig(receivableInvoiceAmt.value);
  const received = toBig(receivedInvoiceAmt.value);
  return receivable.minus(received).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// 5. 请款明细付款金额合计
const totalPayAmt = computed(() => {
  let total = new BigNumber(0);
  payWayTable.value.forEach((item) => {
    total = total.plus(toBig(item.payAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

// ==================== Watch 监听 ====================
watch(
  actualReqAmt,
  (newVal) => {
    formData.value.factReqAmt = toBig(newVal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invRecAmt = toBig(newVal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invOweAmt = toBig(oweInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  },
  { immediate: true },
);

watch(
  receivedInvoiceAmt,
  () => {
    formData.value.invRcvdAmt = toBig(receivedInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invOweAmt = toBig(oweInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  },
  { immediate: true },
);

// 监听实际请款金额变化，如果只有一条请款明细则自动更新付款金额
watch(
  actualReqAmt,
  (newVal) => {
    if (payWayTable.value.length === 1) {
      payWayTable.value[0].payAmt = newVal;
      payWayTable.value = [...payWayTable.value];
    }
  },
  { immediate: true },
);

// ==================== 扣款事项 ====================
const dedDetailColumns: any = [
  { type: "index", label: "序号", width: 60 },
  { prop: "dedName", label: "事项名称", minWidth: 120 },
  { prop: "dedTypeName", label: "调整类型", minWidth: 120 },
  { prop: "dedAmt", label: "金额", minWidth: 120 },
  { prop: "dedDesc", label: "说明", minWidth: 120 },
];

const dedColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "dedName",
    label: "事项名称",
    editable: true,
    editType: "input",
    showOverflowTooltip: false,
  },
  {
    prop: "dedTypeId",
    label: "调整类型",
    editable: true,
    editType: "cascader",
    showOverflowTooltip: false,
    optionLabelField: "dicLabel",
    optionValueField: "id",
    options: dedTypeOptions.value || [],
    showAllLevels: false,
    cascaderProps: {
      children: "children",
      label: "dicLabel",
      value: "id",
      emitPath: false,
      showAllLevels: false,
      checkStrictly: false,
    },
  },
  {
    prop: "dedAmt",
    label: "金额",
    editable: true,
    editType: "number",
    showOverflowTooltip: false,
    showSummary: true,
    min: -999999999,
    max: 999999999,
  },
  {
    prop: "dedDesc",
    label: "说明",
    editable: true,
    editType: "input",
    showOverflowTooltip: false,
  },
  {
    label: "操作",
    width: 150,
    slot: "actions",
    fixed: "right",
  },
]);

const handleAddDed = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    srcType: "NCON_FEE",
    nconBillId: undefined,
    dedName: "",
    dedAmt: 0,
    dedTypeId: undefined,
    dedDesc: "",
  };
  dedTable.value = [...dedTable.value, newRowData];
};

const handleDeleteDed = (row) => {
  dedTable.value = dedTable.value.filter((item) => item.uuid !== row.uuid);
};

const updateDedRow = (rowIndex: number, data: any) => {
  const newData = [...dedTable.value];
  newData[rowIndex] = { ...dedTable.value[rowIndex], ...data };
  dedTable.value = newData;
};

const handleDedSave = async ({ row, column, newValue, oldValue, rowIndex }) => {
  if (column === "dedTypeId") {
    updateDedRow(rowIndex, { dedTypeId: newValue, dedAmt: 0 });
    return;
  }
  if (column === "dedAmt") {
    const targetData = dedTypeOptions.value?.find(
      (item) => item.id == row.dedTypeId,
    );
    if (targetData) {
      const amt = toBig(newValue || 0);
      if (targetData.dicValue == "1") {
        if (amt.isLessThanOrEqualTo(0)) {
          ElMessage.error("调增金额必须为正数");
          updateDedRow(rowIndex, { dedAmt: 0 });
          return;
        }
      } else {
        if (amt.isGreaterThanOrEqualTo(0)) {
          ElMessage.error("扣款金额必须为负数");
          updateDedRow(rowIndex, { dedAmt: 0 });
          return;
        }
      }
    }
  }
  updateDedRow(rowIndex, { [column]: newValue });
};

// ==================== 发票登记 ====================
const invoiceMDetailColumns: any = [
  { type: "index", label: "序号", width: 60 },
  {
    // 发票状态（0=待查验 1=合格发票 2=待人工审核 3=人工通过 4=人工拒绝）
    prop: "status",
    label: "发票状态",
    width: 120,
    editable: false,
    formatter: (row) => {
      const target = getEnumLabel(invoiceStatusEnum, row?.status || 0);
      return target || "--";
    },
  },
  {
    prop: "isValid",
    label: "查验真假",
    width: 120,
    editable: false,
    formatter: (row) => (row.isValid ? "真发票" : "假发票"),
  },
  {
    prop: "isRepeat",
    label: "是否重复",
    width: 90,
    formatter: (row) => (row.isRepeat ? "是" : "否"),
  },
  { prop: "validateMsg", label: "查验结果", minWidth: 120 },

  { prop: "invNo", label: "发票号", minWidth: 120 },
  { prop: "invDate", label: "开票日期", minWidth: 120 },
  { prop: "totalAmt", label: "发票总金额", minWidth: 120 },
  { prop: "notTaxAmt", label: "不含税金额", minWidth: 120 },
  { prop: "taxAmt", label: "税额", minWidth: 120 },
  { prop: "invType", label: "发票类型", minWidth: 120 },
  { slot: "annexName", label: "发票附件", minWidth: 200 },
  { label: "操作", slot: "actions", width: 180, fixed: "right" },
];

const invoiceMColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    // 发票状态（0=待查验 1=合格发票 2=待人工审核 3=人工通过 4=人工拒绝）
    prop: "status",
    label: "发票状态",
    width: 120,
    editable: false,
    formatter: (row) => {
      const target = getEnumLabel(invoiceStatusEnum, row?.status || 0);
      return target || "--";
    },
  },
  {
    prop: "isValid",
    label: "查验真假",
    width: 120,
    editable: false,
    formatter: (row) => (row.isValid ? "真发票" : "假发票"),
  },
  {
    prop: "isRepeat",
    label: "是否重复",
    width: 90,
    editable: false,
    formatter: (row) => (row.isRepeat ? "是" : "否"),
  },
  {
    prop: "validateMsg",
    label: "查验结果",
    width: 120,
    editable: false,
  },

  {
    prop: "invNo",
    label: "发票号",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "invDate",
    label: "开票日期",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "totalAmt",
    label: "发票总金额",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "notTaxAmt",
    label: "不含税金额",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "taxAmt",
    label: "税额",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "invType",
    label: "发票类型",
    editable: false,
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    slot: "annexName",
    label: "发票附件",
    editable: false,
    minWidth: 200,
    showOverflowTooltip: false,
  },
  {
    label: "操作",
    slot: "actions",
    width: 260,
    fixed: "right",
  },
]);

// 查看附件
const handleViewAnnex = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("该附件不存在");
    return;
  }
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

// 上传发票
const handleUploadInvoice = async () => {
  uploadVisibleDialog.value = true;
};

// 获取上传的发票
const getAnnexFileList = async (fileList: any) => {
  console.log("上传的发票", fileList);
  if (fileList && fileList.length > 0) {
    // 使用通知提示
    const notify = ElNotification({
      title: "发票识别中",
      message: `正在识别 ${fileList.length} 张发票，请稍候...`,
      type: "info",
      duration: 0, // 不自动关闭
      position: "top-right",
    });
    try {
      await batchInvoiceRecognition(fileList);
      // 关闭通知并显示成功
      notify.close();
      ElNotification({
        title: "识别完成",
        message: `成功识别 ${fileList.length} 张发票！`,
        type: "success",
        duration: 3000,
        position: "top-right",
      });
    } catch (error) {
      ElMessage.error("发票识别失败");
    } finally {
      notify.close();
    }
  }
};

// 批量识别发票
const batchInvoiceRecognition = async (invoiceDataList: any[]) => {
  const recognitionPromises = invoiceDataList.map(async (item) => {
    return await invoiceRecognition(item.id, item.annexName); // 发票识别请求
  });

  try {
    const results: any = await Promise.allSettled(recognitionPromises);
    console.log("识别结果List", results);

    if (results && results.length > 0) {
      const newData = results.map((result, index) => {
        if (result.status === "fulfilled") {
          return {
            ...result.value,
            uuid: uuidv4(),
            id: undefined,
            srcType: "NCON_FEE",
            nconBillId: undefined,
          };
        } else {
          const originalItem = invoiceDataList[index];
          return {
            annexId: originalItem.id,
            annexName: originalItem.annexName,
            uuid: uuidv4(),
            id: undefined,
            srcType: "NCON_FEE",
            nconBillId: undefined,
            invNo: undefined,
            invDate: undefined,
            totalAmt: 0,
            notTaxAmt: 0,
            taxAmt: 0,
            invType: "",
            invoiceDs: [],
          };
        }
      });
      invoiceMTable.value = [...invoiceMTable.value, ...newData];
    }
  } catch (error) {
    console.error("批量识别发票失败:", error);
  }
};

// 发票识别
const invoiceRecognition = async (annexId: number, annexName: string) => {
  try {
    const res = await commonApi.recognizeAndCheckInvoice({ annexId: annexId });
    console.log("识别结果", res);
    if (res.code === 200 && res.data) {
      const { checkData, finalData, recognizeData, isRepeat } = res.data;
      if (finalData) {
        let detailListData = [];
        if (finalData.InvoiceProducts && finalData.InvoiceProducts.length > 0) {
          finalData.InvoiceProducts.forEach((item: any) => {
            detailListData.push({
              itemName: item.Name,
              size: item.SpecModel,
              unit: item.MeasureUnit,
              num: item.Qty,
              price: item.Price,
              totalAmt: item.Amount,
              taxRate: item.TaxRate,
              taxAmt: item.TaxPrice,
            });
          });
        }
        const newData = {
          annexId: annexId,
          annexName: annexName,
          invNo: finalData.InvoiceNumber,
          invDate: finalData.InvoiceDate,
          totalAmt: finalData.Amount,
          notTaxAmt: finalData.TotalPrice,
          taxAmt: finalData.TotalTaxPrice,
          invType: finalData.InvoiceCategoryName,
          buyerCompany: finalData.BuyerCompany,
          buyerTaxCode: finalData.BuyerTaxCode,
          sellerCompany: finalData.InvoiceCompany,
          sellerTaxCode: finalData.TaxpayerCode,
          isValid: finalData.InvoiceValidate == 1 ? true : false,
          isRepeat: isRepeat || false,
          validateMsg: finalData.ValidateMsg,
          ocrRes: recognizeData ? JSON.stringify(recognizeData) : "",
          validateRes: checkData ? JSON.stringify(checkData) : "",
          status:
            finalData.InvoiceValidate == 1
              ? 1
              : finalData.InvoiceValidate == 0
                ? 2
                : 0,
          invoiceDs: detailListData,
        };
        return newData;
      } else {
        return {
          annexId: annexId,
          annexName: annexName,
          invoiceDs: [],
        };
      }
    } else {
      return {
        annexId: annexId,
        annexName: annexName,
        invoiceDs: [],
      };
    }
  } catch (error) {
    return {
      annexId: annexId,
      annexName: annexName,
      invoiceDs: [],
    };
  }
};

// 查验
const handleInspect = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("暂无发票！");
    return;
  }
  const notify = ElNotification({
    title: "发票查验中",
    message: "正在查验发票，请稍候...",
    type: "info",
    duration: 0,
    position: "top-right",
  });
  try {
    const res = await commonApi.recognizeAndCheckInvoice({
      annexId: row.annexId,
    });
    notify.close();
    console.log("识别查验结果", res);
    if (res.code === 200 && res.data) {
      const { checkData, finalData, recognizeData, isRepeat } = res.data;
      if (finalData) {
        const recogniRowIndex = invoiceMTable.value.findIndex(
          (item) => item.uuid == row.uuid,
        );
        let detailListData = [];
        if (finalData.InvoiceProducts && finalData.InvoiceProducts.length > 0) {
          finalData.InvoiceProducts.forEach((item: any) => {
            detailListData.push({
              itemName: item.Name,
              size: item.SpecModel,
              unit: item.MeasureUnit,
              num: item.Qty,
              price: item.Price,
              totalAmt: item.Amount,
              taxRate: item.TaxRate,
              taxAmt: item.TaxPrice,
            });
          });
        }
        const newData = {
          annexId: row.annexId,
          annexName: row.annexName,
          invNo: finalData.InvoiceNumber,
          invDate: finalData.InvoiceDate,
          totalAmt: finalData.Amount,
          notTaxAmt: finalData.TotalPrice,
          taxAmt: finalData.TotalTaxPrice,
          invType: finalData.InvoiceCategoryName,
          buyerCompany: finalData.BuyerCompany,
          buyerTaxCode: finalData.BuyerTaxCode,
          sellerCompany: finalData.InvoiceCompany,
          sellerTaxCode: finalData.TaxpayerCode,
          isValid: finalData.InvoiceValidate == 1 ? true : false,
          isRepeat: isRepeat || false,
          validateMsg: finalData.ValidateMsg,
          ocrRes: recognizeData ? JSON.stringify(recognizeData) : "",
          validateRes: checkData ? JSON.stringify(checkData) : "",
          status:
            finalData.InvoiceValidate == 1
              ? 1
              : finalData.InvoiceValidate == 0
                ? 2
                : 0,
          invoiceDs: detailListData,
        };
        updateRow(recogniRowIndex, newData);
        ElNotification({
          title: "查验成功",
          message: "已查验到发票相关信息",
          type: "success",
          duration: 3000,
          position: "top-right",
        });
      }
    }
  } catch (error) {
  } finally {
    notify.close();
  }
};

const dialogVisible = ref(false);
const detailList = ref([]);

const updateRow = (rowIndex: number, data: any) => {
  Object.assign(invoiceMTable.value[rowIndex], data);
  invoiceMTable.value = [...invoiceMTable.value];
};

const detailInvoiceM = (row) => {
  detailList.value = row.invoiceDs || [];
  dialogVisible.value = true;
};

const handleInvoiceDetailSuccess = (data) => {
  if (data && data.length > 0) {
    const currInvoiceD = data[0];
    const recogniRowIndex = invoiceMTable.value.findIndex(
      (item) => item.id == currInvoiceD.invMid,
    );
    if (recogniRowIndex !== -1) {
      updateRow(recogniRowIndex, { invoiceDs: data });
    }
  }
};

const deleteInvoiceM = ({ uuid }) => {
  invoiceMTable.value = invoiceMTable.value.filter(
    (item) => item.uuid !== uuid,
  );
};

// ==================== 付款方式 ====================
const payWayDetailColumns: any = [
  { type: "index", label: "序号", width: 60 },
  { prop: "payDesc", label: "摘要", minWidth: 200 },
  { prop: "payWayName", label: "付款方式", minWidth: 150 },
  { prop: "bankName", label: "收款开户行", minWidth: 150 },
  { prop: "accountName", label: "收款账户名", minWidth: 150 },
  { prop: "bankAccount", label: "收款账号", minWidth: 150 },
  { prop: "payAmt", label: "付款金额", minWidth: 120 },
  { prop: "dedRoomAmt", label: "其中抵房金额", minWidth: 120 },
];

const basePayWayColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "payDesc",
    label: "摘要",
    editable: true,
    editType: "input",
    minWidth: 200,
    required: true,
    showOverflowTooltip: false,
  },
  {
    prop: "payWayId",
    label: "付款方式",
    editable: true,
    editType: "select",
    showOverflowTooltip: false,
    optionLabelField: "dicLabel",
    optionValueField: "id",
    minWidth: 150,
    options: payTypeOptions.value || [],
  },
  {
    prop: "bankName",
    label: "收款开户行",
    editable: true,
    editType: "input",
    minWidth: 150,
    showOverflowTooltip: false,
  },
  {
    prop: "accountName",
    label: "收款账户名",
    editable: true,
    editType: "input",
    minWidth: 150,
    showOverflowTooltip: false,
  },
  {
    prop: "bankAccount",
    label: "收款账号",
    editable: true,
    editType: "input",
    minWidth: 150,
    showOverflowTooltip: false,
  },
  {
    prop: "payAmt",
    label: "付款金额",
    editable: true,
    editType: "number",
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    prop: "dedRoomAmt",
    label: "其中抵房金额",
    editable: true,
    editType: "number",
    minWidth: 120,
    showOverflowTooltip: false,
  },
  {
    label: "操作",
    slot: "actions",
    fixed: "right",
    width: 100,
  },
]);
// 动态列：来票冲账时只有摘要可编辑
const payWayColumns = computed<EditableColumn[]>(() => {
  const base = basePayWayColumns.value;
  if (isOffsetByInvoice.value) {
    return base.map(col => ({
      ...col,
      disabled: col.prop === 'payDesc' ? false : true
    }));
  }
  return base;
});

const changeReqType = (newVal: number) => {
  if (!userStore.isSuperAdmin) {
    if (isReadonly.value) return;
  };

  if (newVal === 1) {
    // 来票冲账：清空扣款事项和请款明细，新增一条
    dedTable.value = [];
    payWayTable.value = [];
    addPayWay();
  } else {
    // 正常请款：清空请款明细，新增一条
    payWayTable.value = [];
    addPayWay();
    // 清空关联报销单相关字段
    formData.value.srcBillId = undefined;
    formData.value.srcBizId = undefined;
    formData.value.srcBillTitle = undefined;
    formData.value.srcBillNo = undefined;
  }
};

const getFinaList = (data) => {
  console.log("获取的财务分摊数据", data);
  payWayTable.value = data || [];
};
const updateData = () => {
  // 刷新页面
  loadDetail();
}
const handleFinanceAlloc = () => {
  if (!formData.value.segId) {
    ElMessage.error("请先选择项目");
    return;
  }
  if (payWayTable.value.length > 0) {
    financeAllocVisible.value = true;
  } else {
    ElMessage.error("请先添加付款方式");
  }
};
const addPayWay = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    srcType: "NCON_FEE",
    nconBillId: undefined,
    // 付款方式，2066：转账  2071：账扣  2112:冲账
    payWayId: isOffsetByInvoice.value ? 2112 : undefined, // 请款类型为来票冲账时，支付方式默认为冲账
    bankName: "",
    accountName: "",
    bankAccount: "",
    payAmt: 0,
    dedRoomAmt: 0,
    payDesc: "",
  };
  payWayTable.value = [...payWayTable.value, newRowData];
};

const deletePayWay = (row) => {
  payWayTable.value = payWayTable.value.filter(
    (item) => item.uuid !== row.uuid,
  );
};
const updatePayWayRow = (rowIndex: number, data: any) => {
  const newData = [...payWayTable.value];
  newData[rowIndex] = { ...payWayTable.value[rowIndex], ...data };
  payWayTable.value = newData;
};

const handlePayWaySave = async (data) => {
  const { row, column, newValue, oldValue, rowIndex } = data;
  // 修改"其中抵房金额"不能大于付款金额
  if (column === "dedRoomAmt") {
    // 如果新值大于付款金额，提示错误并重置为0
    const dedRoomAmt = toBig(newValue || 0);
    const payAmt = toBig(row.payAmt || 0);
    if (dedRoomAmt.isGreaterThan(payAmt)) {
      ElMessage.error("其中抵房金额不能大于付款金额");
      updatePayWayRow(rowIndex, { dedRoomAmt: 0 });
      return;
    } else {
      updatePayWayRow(rowIndex, { [column]: newValue });
      return;
    }
  }
  updatePayWayRow(rowIndex, { [column]: newValue });
};

// ==================== 获取项目列表 ====================
const projectOptions = ref([]);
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

// ==================== 加载费用支付详情 ====================
const loadDetail = async () => {
  if (!props.feePaymentId) return;
  const res = await feePaymentApi.geFeePaymentDetail({
    id: props.feePaymentId,
    isWithFlow: true,
  });
  if (res.code === 200 && res.data) {
    backfillData(res.data);
  }
};

// 数据回填
const backfillData = async (data) => {
  const {
    annexList,
    bill,
    deds,
    invoiceMs,
    payWays,
    payment,
    flowBase,
    flowList,
  } = data;

  if (payment) {
    Object.assign(formData.value, payment);
  }

  billData.value = { ...billData.value, ...bill };
  paymentData.value = { ...paymentData.value, ...payment };
  flowBaseData.value = { ...flowBaseData.value, ...flowBase };
  flowListData.value = { ...flowListData.value, ...flowList };

  formData.value.bizTitle = bill.bizTitle || "";
  formData.value.segId = flowBase.segId || undefined;
  formData.value.segName = flowBase.segName || undefined;
  formData.value.segNo = flowBase.segNo || undefined;
  formData.value.deptName = flowBase.deptName || undefined;
  formData.value.mguName = flowBase.mguName || undefined;
  formData.value.projId = flowBase.projId || undefined;
  formData.value.projName = flowBase.projName || undefined;
  formData.value.compId = flowBase.compId || undefined;
  formData.value.compName = flowBase.compName || undefined;
  formData.value.userName = flowBase.userName || undefined;
  formData.value.createDate = bill.createDate || "";
  formData.value.srcBillId = payment.srcBillId
  formData.value.srcBizId = payment.srcBizId
  formData.value.srcBillTitle = payment.srcBillTitle
  formData.value.srcBillNo = payment.srcBillNo

  if (payment.segId) {
    getPayTypeOptions(payment.segId);
  }

  const mapWithUuid = <T,>(items: T[] = []) =>
    items.map((item) => ({ ...item, uuid: uuidv4() }));

  payWayTable.value = mapWithUuid(payWays);
  dedTable.value = mapWithUuid(deds);

  if (invoiceMs?.length) {
    invoiceMTable.value = invoiceMs.map((item: NconBillInvoiceM) => {
      return {
        ...item,
        uuid: uuidv4(),
      };
    });
  } else {
    invoiceMTable.value = [];
  }

  if (annexList?.length) {
    annexFileList.value = annexList.map((item: any) => ({
      ...item,
      name: item.annexName,
      url: item.annexPath,
    }));
  }
};

// ==================== 构建保存参数 ====================
const buildSaveParams = () => {
  const bill = {
    ...billData.value,
    id: billData.value.id || undefined,
    bizTitle: formData.value.bizTitle,
    bizItemCode: "NCON_FEE", // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同建安支付； NCON_FEE-非合同费用支付
    segId: formData.value.segId,
    segName: formData.value.segName,
    segNo: formData.value.segNo,
    projId: formData.value.projId,
    projName: formData.value.projName,
    compId: formData.value.compId,
    compName: formData.value.compName,
  };

  const payment = {
    id: paymentData.value.id || undefined,
    nconBillId: formData.value.nconBillId,
    segId: formData.value.segId,
    projId: formData.value.projId,
    belongMonth: formData.value.belongMonth,
    finaTypeId: formData.value.finaTypeId,
    reqType: formData.value.reqType,
    processNo: formData.value.processNo,
    reqAmt: formData.value.reqAmt,
    factReqAmt: formData.value.factReqAmt,
    reqDesc: formData.value.reqDesc,
    invRecAmt: formData.value.invRecAmt,
    invRcvdAmt: formData.value.invRcvdAmt,
    invOweAmt: formData.value.invOweAmt,
    srcBillId: formData.value.srcBillId, // 来票冲账时，关联的报销单ID
    srcBizId: formData.value.srcBizId, // 来票冲账时，关联的报销单业务ID
    srcBillTitle: formData.value.srcBillTitle, // 来票冲账时，关联的报销单标题
    srcBillNo: formData.value.srcBillNo, // 来票冲账时，关联的报销单编号
  };

  // 如果是来票冲账，deds 和 payWays 传空数组
  const isCreditInvoice = formData.value.reqType === 1;

  const deds = isCreditInvoice
    ? []
    : dedTable.value.map((item) => ({
      id: item.id,
      srcType: item.srcType,
      nconBillId: item.nconBillId,
      dedName: item.dedName || "",
      dedAmt: item.dedAmt || 0,
      dedTypeId: item.dedTypeId,
      dedDesc: item.dedDesc || "",
    }));

  const invoiceMs: NconBillInvoiceM[] = [];
  invoiceMTable.value.forEach((item) => {
    if (item.annexId) {
      const invM = {
        id: item.id,
        nconBillId: item.nconBillId,
        srcType: item.srcType,
        invNo: item.invNo || "",
        invDate: item.invDate ? `${item.invDate} 00:00:00` : "",
        totalAmt: item.totalAmt || 0,
        notTaxAmt: item.notTaxAmt || 0,
        taxAmt: item.taxAmt || 0,
        invType: item.invType || "",
        annexId: item.annexId,
        invoiceDs: item.invoiceDs || [],

        // 补充查验相关字段
        isValid: item.isValid ?? false,
        validateMsg: item.validateMsg || "",
        ocrRes: item.ocrRes || "",
        validateRes: item.validateRes || "",
        status: item.status ?? 0,
        buyerCompany: item.buyerCompany || "",
        buyerTaxCode: item.buyerTaxCode || "",
        sellerCompany: item.sellerCompany || "",
        sellerTaxCode: item.sellerTaxCode || "",
      };
      invoiceMs.push(invM);
    }
  });

  // 请款明细
  const payWays = payWayTable.value.map((item) => {
    let finaDs = item?.finaDs || [];

    // 如果存在财务分摊明细，校验财务分摊金额合计是否等于付款金额，不等则全部置 0
    if (finaDs.length > 0) {
      let detailTotal = new BigNumber(0);
      finaDs.forEach((d) => {
        detailTotal = detailTotal.plus(toBig(d.finaSubAmt || 0));
      });

      const detailAmt = detailTotal
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
      const payAmt = toBig(item.payAmt || 0)
        .decimalPlaces(2, BigNumber.ROUND_HALF_UP);

      if (!detailAmt.isEqualTo(payAmt)) {
        finaDs = finaDs.map((d) => ({ ...d, finaSubAmt: 0 }));
      }
    }

    return {
      id: item.id,
      srcType: item.srcType,
      nconBillId: item.nconBillId,
      payWayId: item.payWayId || "",
      payAmt: item.payAmt || 0,
      dedRoomAmt: item.dedRoomAmt || 0,
      payDesc: item.payDesc || "",
      bankName: item.bankName || "",
      accountName: item.accountName || "",
      bankAccount: item.bankAccount || "",
      finaDs: finaDs, // 财务分摊
    };
  });

  return {
    bill: bill,
    payment: payment,
    deds: deds.length > 0 ? deds : [],
    invoiceMs: invoiceMs.length > 0 ? invoiceMs : [],
    payWays: payWays.length > 0 ? payWays : [],
    annexList: annexFileList.value || [],
  };
};

// ==================== 校验数据 ====================
const validateData = () => {
  // 如果是来票冲账，跳过款项调整和请款明细的校验，但是发票登记必填一条数据
  if (isOffsetByInvoice.value) {
    // 只校验其他必要字段（如关联立项等）
    if (!invoiceMTable.value || invoiceMTable.value.length === 0) {
      ElMessage.error("来票冲账必须填写至少一条发票登记信息");
      invoiceCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }

    for (const item of payWayTable.value) {
      if (!item.payDesc) {
        ElMessage.error("请填写支付摘要");
        payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
    }

    return true;
  }

  // 校验扣款事项明细
  if (dedTable.value && dedTable.value.length > 0) {
    for (const item of dedTable.value) {
      if (!item.dedName || item.dedName.trim() === "") {
        ElMessage.error("事项名称为必填项，请完善后提交");
        dedCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
      if (!item.dedTypeId) {
        ElMessage.error("调整类型为必填项，请完善后提交");
        dedCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
      if (!item.dedAmt || toBig(item.dedAmt).isZero()) {
        ElMessage.error("金额不能为0，请完善后提交");
        dedCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
    }
  }

  // 校验请款明细金额合计必须等于实际请款金额
  const totalPay = toBig(totalPayAmt.value);
  const actualAmt = toBig(actualReqAmt.value);
  if (!totalPay.isEqualTo(actualAmt)) {
    ElMessage.error(
      `请款明细付款金额合计(${totalPay.decimalPlaces(2).toString()})必须等于实际请款金额(${actualAmt.decimalPlaces(2).toString()})`,
    );
    payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  }

  // 校验请款明细
  for (const item of payWayTable.value) {
    if (!item.payDesc) {
      ElMessage.error("请填写支付摘要");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!item.payWayId) {
      ElMessage.error("请选择付款方式");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!item.payAmt || toBig(item.payAmt).isLessThanOrEqualTo(0)) {
      ElMessage.error("付款金额必须大于0");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!item.bankName) {
      ElMessage.error("请填写收款开户行");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!item.accountName) {
      ElMessage.error("请填写收款账户名");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (!item.bankAccount) {
      ElMessage.error("请填写收款账号");
      payWayCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
  }

  return true;
};
// 获取差额（主表金额 - 明细合计）
const getDiffAmount = (row: any): number => {
  const mainAmount = toBig(row.payAmt || 0);
  if (!row.finaDs || row.finaDs.length === 0) return 0;
  const detailTotal = toBig(getDetailTotal(row.finaDs));
  return mainAmount.minus(detailTotal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
};
// 获取明细合计
const getDetailTotal = (finaDs: any[]): number => {
  if (!finaDs || finaDs.length === 0) return 0;
  let total = new BigNumber(0);
  finaDs.forEach((item) => {
    total = total.plus(toBig(item.finaSubAmt || 0));
  });
  return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
};
// 校验请款明细明细每一行的付款金额与财务分摊金额是否相等
const validatePayDetail = () => {
  for (const row of payWayTable.value) {
    const diff = toBig(getDiffAmount(row));
    if (!diff.isZero()) {
      ElMessage.warning(
        `请款明细 "${row.payDesc || ""}" 的付款金额与财务分摊金额存在差额，请检查财务分摊明细`,
      );
      return false; // ✅ 立即终止
    }
  }
  return true;
};
// ==================== 返回操作 ====================
const goBack = () => {
  if (isAdd.value) {
    tagsStore.closeTagByPath("/ncon/fee-payment/add");
  }
  if (isEdit.value) {
    tagsStore.closeTagByPath("/ncon/fee-payment/edit");
  }
  router.go(-1);
};

// ---- 校验失败后滚动到第一个错误项并聚焦 ----
const focusFirstError = (invalidFields?: Record<string, any>) => {
  const firstProp = Object.keys(invalidFields ?? {})[0];
  if (!firstProp) return;
  const formInst = feePaymentFormRef.value as any;
  const field = formInst?.fields?.find((f: any) => f.prop === firstProp);
  const el = field?.$el as HTMLElement | undefined;
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  nextTick(() => {
    const focusable = el.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, .el-select__wrapper, .el-date-editor input, [tabindex]',
    );
    focusable?.focus({ preventScroll: true });
  });
};

// ==================== 保存 ====================
const handleSave = async () => {
  if (submitLoading.value) return;
  try {
    await feePaymentFormRef.value?.validate();
    if (!validateData()) {
      return;
    }
    // 校验请款明细列表每一行的请款金额是否和财务分摊金额相等
    // if (!validatePayDetail()) {
    //   return;
    // }
    submitLoading.value = true;
    const params = buildSaveParams();
    console.log("save", params);
    try {
      const res = await feePaymentApi.saveFeePayment(params);
      if (res.code === 200 && res.data) {
        paymentData.value.id = res.data;
        ElMessage.success("保存成功");
      }
    } finally {
      submitLoading.value = false;
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    return;
  }
};

// ==================== 提交 ====================
const handleSubmit = async () => {
  try {
    await feePaymentFormRef.value?.validate();
    if (!validateData()) {
      return;
    }
    // 校验请款明细列表每一行的请款金额是否和财务分摊金额相等
    // if (!validatePayDetail()) {
    //   return;
    // }
    submitLoading.value = true;
    const params = buildSaveParams();
    try {
      const res = await feePaymentApi.submitFeePayment(params);
      if (res.code === 200 && res.data) {
        ElMessage.success("提交成功,已发起审批！");
        const redirectRes = await commonApi.generateRedirectUrl({
          oaRequestId: res.data,
        });
        goBack();

        if (redirectRes.code === 200 && redirectRes.data) {
          setTimeout(() => {
            window.open(redirectRes.data, "_blank");
          }, 800);
        }
      }
    } finally {
      submitLoading.value = false;
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    return;
  }
};

// ==================== 删除 ====================
const handleDelete = async () => {
  ElMessageBox.confirm("确定要删除吗？", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      const res = await feePaymentApi.delFeePayment({ id: props.feePaymentId });
      if (res.code === 200) {
        ElMessage.success("删除成功");
        goBack();
      }
    } catch (error) { }
  });
};

// ==================== 作废 ====================
const handleCancel = async () => {
  ElMessageBox.confirm("确定要作废吗？", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      const res = await feePaymentApi.voidFeePayment({
        id: props.feePaymentId,
      });
      if (res.code === 200) {
        ElMessage.success("作废成功");
        goBack();
      }
    } catch (error) { }
  });
};

// ==================== 查看流程 ====================
const handleViewProcess = async () => {
  if (flowListData.value && flowListData.value?.wfFlowId) {
    try {
      const redirectRes = await commonApi.generateRedirectUrl({
        oaRequestId: flowListData.value.wfFlowId,
      });
      if (redirectRes.code === 200 && redirectRes.data) {
        window.open(redirectRes.data, "_blank");
      }
    } catch (error) {
      console.error("查看流程失败:", error);
    }
  } else {
    ElMessage.warning("暂无流程信息");
  }
};

const handleFileSuccess = (file: any) => {
  console.log("相关附件上传成功", file);
  annexFileList.value.push(file);
};

// ==================== 初始化数据字典 ====================
const initDictData = async () => {
  await loadDicts();
  dedTypeOptions.value = getDictList(dictMapping.dedType);
};
/** 是否「来票冲账」 1：来票冲账  0：请款 */
const isOffsetByInvoice = computed(() => formData.value.reqType === 1);

onMounted(async () => {
  await initDictData();
  await getProjectOptions();
  formData.value.userName = userStore.userInfo?.empName || "";
  formData.value.createDate = dateUtil().format("YYYY-MM-DD");
  formData.value.belongMonth = dateUtil().format("YYYY-MM-DD");
  if (props.mode === "add") {
    initFormData();
    setTimeout(() => {
      addPayWay();
    });
  } else {
    await loadDetail();
  }
});
</script>

<style scoped lang="scss">
.basic-form-content {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  border-radius: 8px;
  overflow: hidden;
  padding: 0;
}

.form-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding: 15px 15px 30px;
  box-sizing: border-box;

  .adapt-form {
    width: 100%;
    margin: 0 auto;
  }

  .item-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 15px 15px;
    margin-bottom: 10px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    transition: box-shadow 0.3s ease;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    &:last-child {
      margin-bottom: 0;
    }
  }
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1d2129;
  padding: 0 0 12px 14px;
  position: relative;

  &::before {
    content: "";
    width: 4px;
    height: 18px;
    background: linear-gradient(180deg, #409eff, #66b1ff);
    border-radius: 2px;
    position: absolute;
    left: 0;
    top: 4px;
  }
}

.actionBar-buttons {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.actions-btn {
  height: 28px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

.deduction-summary {
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  border-radius: 4px;

  span {
    color: #f56c6c;
    font-size: 18px;
  }
}

.pay-summary {
  padding: 10px 15px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  border-radius: 4px;
  margin-top: 10px;

  span {
    color: #f56c6c;
    font-size: 18px;
  }

  .pay-error {
    color: #f56c6c;
    font-size: 14px;
    font-weight: normal;
  }

  .pay-success {
    color: #67c23a;
    font-size: 14px;
    font-weight: normal;
  }
}

.relate-bill-box {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  width: 100%;
}

.relate-bill-placeholder {
  color: #a8abb2;
  font-size: 14px;
  line-height: 32px;
}

.annex-cell {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
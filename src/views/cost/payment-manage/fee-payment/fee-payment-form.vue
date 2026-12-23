<!-- 费用支付 表单 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'费用报销审批'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving">
    </BillHeader>

    <div class="form-scroll-area">
      <el-form ref="feePaymentFormRef" :model="formData" :rules="formRules" label-width="120px" class="adapt-form">
        <!-- 基本信息 -->
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" />

        <!-- 报销事项 -->
        <FormCard ref="feeInfoCardRef" id="card-feeInfo" icon="📝" title="报销事项"
          v-model:collapsed="collapsedCards.feeInfo">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="归属月份" prop="belongMonth" required>
                <el-date-picker v-model="formData.belongMonth" type="month" value-format="YYYY-MM-DD"
                  placeholder="请选择归属月份" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="费用类型" prop="finaTypeId" required>
                <BaseEnumCascader v-model="formData.finaTypeId" :options="feeTypeOptions" value-key="id"
                  label-key="finaTypeName" placeholder="请选择费用类型" :width="'100%'" :disabled="isReadonly" />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款类型" prop="reqType" required>
                <BaseEnumSelect v-model="formData.reqType" :options="ReqTypeEnum" placeholder="请选择请款类型" :width="'100%'"
                  :clearable="false" :disabled="isReadonly" @change="changeReqType" />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款金额" prop="reqAmt" :required="!isOffsetByInvoice">
                <el-input-number v-model="formData.reqAmt" :precision="2" :controls="false" style="width: 100%"
                  :disabled="isReadonly || isOffsetByInvoice" />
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
        </FormCard>

        <!-- 款项调整 -->
        <FormCard ref="dedCardRef" v-if="!isOffsetByInvoice" id="card-ded" icon="⚖️" title="款项调整"
          v-model:collapsed="collapsedCards.ded">
          <vxe-editable-table ref="dedTableRef" v-model="dedTable" :columns="dedColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :show-footer="true" :pagination="false" :minHeight="'160px'" :maxHeight="'260px'"
            @data-change="handleDedChange">
            <template #actionBar>
              <div class="actionBar-buttons" v-if="!isReadonly">
                <el-button type="primary" size="small" @click="handleAddDed">
                  新增事项
                </el-button>
              </div>
            </template>
            <template #actions="{ row }">
              <el-button link type="danger" v-if="!isReadonly" @click="handleDeleteDed(row)">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
          <div class="total-summary">
            实际请款：<span>{{ formatDecimal(actualReqAmt) }}</span>
          </div>
        </FormCard>

        <!-- 请款明细 -->
        <FormCard ref="payWayCardRef" id="card-payWay" icon="💴" title="请款明细" v-model:collapsed="collapsedCards.payWay">
          <div style="display: flex; justify-content: flex-end; margin-bottom: 8px">
            <el-button type="primary" size="small" :disabled="payWayTable.length == 0" @click="handleFinanceAlloc"
              v-if="menuStore.hasExactPermission(PERMISSIONS.FINA_ALLOC_NCON_FEE) && isShowAlloc">
              财务分摊
            </el-button>
            <el-button type="primary" size="small" @click="addPayWay" v-if="!isReadonly && !isOffsetByInvoice">
              新增请款明细
            </el-button>
          </div>
          <vxe-editable-table ref="payWayTableRef" v-model="payWayTable" :columns="payWayColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :pagination="false" :minHeight="'150px'" :maxHeight="'260px'"
            @data-change="handlePayWayChange">
            <template #actions="{ row }" v-if="!isReadonly">
              <el-button link type="primary" @click="accountReference(row)" v-if="!isOffsetByInvoice">
                账号引用
              </el-button>
              <el-button link type="danger" @click="deletePayWay(row)" v-if="!isOffsetByInvoice">
                删除
              </el-button>
            </template>
          </vxe-editable-table>
          <div class="total-summary">
            付款合计：<span>{{ formatDecimal(totalPayAmt) }}</span>
            <span v-if="!toBig(totalPayAmt).isEqualTo(toBig(actualReqAmt))" class="total-error">
              （必须等于实际请款金额 {{ formatDecimal(actualReqAmt) }}）
            </span>
            <span v-else class="total-success">（等于实际请款金额）</span>
          </div>
        </FormCard>

        <!-- 发票登记 -->
        <FormCard ref="invoiceCardRef" id="card-invoice" icon="🧾" title="发票登记"
          v-model:collapsed="collapsedCards.invoice">
          <vxe-editable-table ref="vxeTableRef" v-model="invoiceMTable" :columns="invoiceMColumns" :rowKey="'uuid'"
            :readonly="true" :pagination="false" :minHeight="'150px'" :maxHeight="'260px'">
            <template #actionBar>
              <div class="actionBar-buttons" v-if="!isReadonly">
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
                <el-button link type="primary" v-if="!isReadonly" :disabled="!row.annexId" @click="handleInspect(row)">
                  查验
                </el-button>
                <el-button link type="primary" :disabled="!(row.annexId && row.invoiceDs?.length)"
                  @click="detailInvoiceM(row)">
                  发票明细
                </el-button>
                <el-button link type="danger" v-if="!isReadonly" @click="deleteInvoiceM(row)">
                  删除
                </el-button>
              </div>
            </template>
          </vxe-editable-table>
          <div class="total-summary">
            发票总金额合计：<span>{{ formatDecimal(receivedInvoiceAmt) }}</span>
          </div>
        </FormCard>

        <!-- 发票冲账明细（仅来票冲账展示） -->
        <invoice-split-card ref="invcSplitRef" v-model="invcSplitTable" v-if="isOffsetByInvoice"
          :invoice-amt="receivedInvoiceAmt" :readonly="isReadonly" :src-type="formType.NCON_FEE"
          card-id="card-invcSplit" />

        <!-- 佣金明细表 -->
        <FormCard ref="brokAnnexCardRef" id="card-brokAnnex" icon="📊" title="佣金明细表"
          v-model:collapsed="collapsedCards.brokAnnex" v-if="finaTypeIsSale">
          <el-form-item label="上传附件" required>
            <base-upload v-model:file-list="annexBrokFileList" :limit="1" :multiple="false" :showIcon="true"
              :showTip="true" :maxSize="100" :accept="'.xlsx'" :unrestricted="false" button-text="选择文件" size="default"
              :disabled="isReadonly" @success="handleBrokFileSuccess" />
          </el-form-item>
        </FormCard>

        <!-- 相关附件 -->
        <FormCard id="card-annex" icon="📎" title="相关附件" v-model:collapsed="collapsedCards.annex">
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="annexFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :accept="'.pdf,.ofd,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.bmp,.mp3,.mp4,.zip,.rar'"
              :tipText="'请上传pdf,ofd,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png,gif,bmp,mp3,mp4,zip,rar格式附件，最多9个文件，单个文件不超过100MB'"
              button-text="选择文件" size="default" :disabled="isReadonly" @success="handleFileSuccess" />
          </el-form-item>
        </FormCard>
      </el-form>

      <!-- 上传发票弹窗 -->
      <UploadInvoiceDialog v-model="uploadVisibleDialog" @success="getAnnexFileList" />
    </div>

    <!-- ============ 悬浮定位栏 ============ -->
    <FloatNav :items="visibleNavCards" />

    <!-- 发票明细 弹窗 -->
    <invoice-detail-dialog ref="invoiceDetailDialogRef" v-model="dialogVisible" :detailList="detailList"
      :disabled="isReadonly" />

    <!-- 财务分摊  :dialogMode="isDetail ? 'view' : 'edit'" -->
    <FinanceAllocationDialog ref="financeAllocationDialogRef" v-model="financeAllocVisible" :bizBillId="billData?.id"
      :bizId="paymentData?.id" :bizType="formType.NCON_FEE" @updateData="updateData">
    </FinanceAllocationDialog>

    <!-- 选择报销单弹窗组件 -->
    <ChooseFeePayDialog v-model="feePayVisibleDialog" :projId="formData?.projId" :segId="formData?.segId"
      @select="getSelectData"></ChooseFeePayDialog>

    <!-- 选择用户历史收款账号 -->
    <ChooseBankDialog v-model="chooseBankVisible" @select="getBankData"></ChooseBankDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, useTemplateRef, watch, nextTick } from "vue";
import { ElMessage } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { EditableColumn } from "@/components/base/vxe-editable-table.vue";
import { v4 as uuidv4 } from "uuid";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { useTagsStore } from "@/stores/tags-store";
import { invoiceStatusEnum, ReqTypeEnum } from "@/constants/contract-manage/enums";
import BaseUpload from "@/components/base/base-upload.vue";
import UploadInvoiceDialog from "@/components/business/upload-invoice-dialog.vue";
import InvoiceDetailDialog from "@/components/business/invoice-detail-dialog.vue";
import { commonApi } from "@/api/cost/common-api";
import { NconBillInvoiceM } from "@/types/cost/non-contract-manage/cst-payment-type.ts";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { useDict } from "@/composables/use-dict.ts";
import { dictMapping } from "@/utils/dict-mapping.ts";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";
import { getEnumLabel } from "@/utils/enum";
import { dateUtil } from "@/utils/date-util";
import { buildFileUrl } from "@/utils/file-path-util";
import { buildTree } from "@/utils/tree";
import dayjs from "dayjs";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import FinanceAllocationDialog from "@/views/cost/finance-allocation/finance-allocation-dialog.vue";
import ChooseFeePayDialog from "@/components/business/choose-feePay-dialog.vue";
import ChooseBankDialog from "@/components/business/choose-bank-dialog.vue";
import InvoiceSplitCard from "@/components/business/invoice-split-card.vue";
import FormCard from "@/components/base/base-form-card.vue";
import { useMenuStore } from "@/stores/menu-store";
import { toBig, formatDecimal, BigNumber, formatPercent, formatThousandWithPlaces } from "@/utils/big-number.ts";
import { PERMISSIONS } from "@/constants/permission";
import { useGoBack } from "@/composables/use-go-back";
import { invcRecognitionRefresh, useInvoiceRecognition } from "@/composables/use-Invc-verif";
import FloatNav from "@/components/base/base-float-nav.vue";
import { formType } from "@/types/form/form-types";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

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

// ============ 悬浮导航卡片配置 ============
const NAV_CARDS = [
  { id: "card-feeInfo", icon: "📝", label: "报销事项" },
  { id: "card-ded", icon: "⚖️", label: "款项调整" },
  { id: "card-payWay", icon: "💴", label: "请款明细" },
  { id: "card-invoice", icon: "🧾", label: "发票登记" },
  { id: "card-invcSplit", icon: "🧮", label: "发票冲账明细" },
  { id: "card-brokAnnex", icon: "📊", label: "佣金明细表" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];

const menuStore = useMenuStore();
const router = useRouter();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const tagsStore = useTagsStore();
const { goBack } = useGoBack();

const mode = ref<"add" | "edit" | "detail">(props.mode);
const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");

// 付款方式
const PAY_WAY_TYPE = {
  TRANSFER: 2066,          // 转账
  ACCOUNT_DEDUCTION: 2071, // 账扣
  OFFSET: 2112,            // 冲账
} as const;

// 销售佣金ID-常量
const SALE_COMMISSION = 227 as const;

// ========== 卡片 DOM 引用（定位用） ==========
const feeInfoCardRef = ref();
const dedCardRef = ref();
const payWayCardRef = ref();
const invoiceCardRef = ref();
const brokAnnexCardRef = ref();

// ========== 卡片折叠状态 ==========
const collapsedCards = reactive({
  feeInfo: false,
  ded: false,
  payWay: false,
  invoice: false,
  brokAnnex: false,
  annex: false,
});

// 滚动到指定卡片（FormCard 是组件，需取根元素）
const scrollToCard = (cardRef: any) => {
  cardRef?.value?.$el?.scrollIntoView({ behavior: "smooth", block: "center" });
};

const dedTypeOptions = ref([]);
const feePaymentFormRef = ref();
const submitLoading = ref(false);
const annexFileList = ref([]);
const annexBrokFileList = ref([]); // 佣金明细表附件（数组，最多一个）
const feeTypeOptions = ref([]);
const feeTypeFlatOptions = ref([]);
const uploadVisibleDialog = ref(false);
const feePayVisibleDialog = ref(false);
const chooseBankVisible = ref(false);
const currentPayWayData = ref(null);

const payTypeOptions = computed(() => {
  const list = getDictList(dictMapping.payType);
  if (isOffsetByInvoice.value) {
    return list
  } else {
    // 过滤掉冲账选项
    return list.filter((item) => item.id != PAY_WAY_TYPE.OFFSET);
  }
});

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

// 费用类型是否为 “销售佣金”,ID是 227
const finaTypeIsSale = computed(() => {
  return !!formData.value.finaTypeId && formData.value.finaTypeId == SALE_COMMISSION;
})

// 费用类型是否允许财务分摊
const isNeedFinaAlloc = computed(() => {
  if (!formData.value.finaTypeId) return false;
  const targetData = feeTypeFlatOptions.value.find(
    (item) => item.id === formData.value.finaTypeId,
  );
  if (!targetData) return false;
  return !!targetData.isNeedCost;
})
// 财务分摊：费用类型标记为使用分摊 且 非新增 
const isShowAlloc = computed(() => !isAdd.value && isNeedFinaAlloc.value);

const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.NCON_FEE, // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同建安支付； NCON_FEE-非合同费用支付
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
  bizNo: "",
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
  deptName: userStore.userInfo?.deptName,
  mguName: userStore.userInfo?.mguName,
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
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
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
  if (data && data.length > 0) {
    const [firstData] = data
    formData.value.srcBillId = firstData.nconBillId
    formData.value.srcBizId = firstData.id
    formData.value.srcBillTitle = firstData.bizTitle
    formData.value.srcBillNo = firstData.bizNo
  }
}
// 选择项目
const changeProject = async (value) => {
  // 清除费用类型相关信息并重新请求
  formData.value.finaTypeId = undefined;
  feeTypeOptions.value = [];
  feeTypeFlatOptions.value = [];
  if (value && formData.value.segId) {
    getPayTypeOptions(formData.value.segId);
  }
  // 清除关联报销单相关字段
  formData.value.srcBillId = undefined
  formData.value.srcBizId = undefined
  formData.value.srcBillTitle = ""
  formData.value.srcBillNo = ""
};

// 查询费用类型
const getPayTypeOptions = async (segId: number) => {
  if (!segId) return
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: [segId] });
    if (res.code === 200) {
      feeTypeFlatOptions.value = res.data || [];
      const dataTreeList = buildTree(res.data || []);
      // 过滤数据，费用支付过滤掉“建安类03”选项
      feeTypeOptions.value = dataTreeList.filter(
        (item: any) => item.finaTypeCode != "03",
      );
    }
  } catch (error) { }
};

// ==================== 数据定义 ====================
const dedTable = ref([]);
const invoiceMTable = ref([]);
const payWayTable = ref([]);
const invcSplitTable = ref([]); // 发票冲账明细（来票冲账时分摊发票总金额）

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
    // 实际请款金额变化，如果只有一条请款明细则自动更新付款金额
    if (payWayTable.value.length === 1) {
      payWayTable.value[0].payAmt = newVal;
      payWayTable.value = [...payWayTable.value];
    }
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

// ==================== 扣款事项 ====================
const dedColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "dedName", label: "事项名称", editable: true, editType: "input",
    placeholder: "请输入事项名称", minWidth: 200,
    editRules: [
      {
        field: "dedName",
        required: true,
        message: "请输入事项名称",
      },
    ],
  },
  {
    prop: "dedTypeId", label: "调整类型", editable: true, editType: "select", width: 200,
    optionLabelField: "dicLabel", optionValueField: "id", options: dedTypeOptions.value || [],
    placeholder: "请选择调整类型",
    editRules: [
      {
        field: "dedTypeId",
        required: true,
        message: "请选择调整类型",
      },
    ],
  },
  {
    prop: "dedAmt", label: "金额", editable: true, editType: "number",
    min: -999999999, max: 999999999, width: 150, showSummary: true,
    formatter: (val) => formatThousandWithPlaces(val), placeholder: "请输入金额",
    editRules: [
      {
        field: "dedAmt",
        required: true,
        message: "请输入金额",
      },
    ],
  },
  { prop: "dedDesc", label: "说明", editable: true, editType: "input", placeholder: "请输入说明", minWidth: 200 },
  { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
]);

const handleAddDed = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    srcType: formType.NCON_FEE,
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
const handleDedChange = (params) => {
  console.log("params", params);
  const { field, newValue, oldValue, row } = params
  if (field === 'dedTypeId') {
    row.dedAmt = 0
  }
  if (field === 'dedAmt') {
    const targetData = dedTypeOptions.value?.find(
      (item) => item.id == row.dedTypeId,
    );
    if (targetData) {
      const amt = toBig(newValue || 0);
      if (targetData.dicValue == "1") {
        if (amt.isLessThanOrEqualTo(0)) {
          ElMessage.error("调增金额必须为正数");
          row.dedAmt = 0;
          return;
        }
      } else {
        if (amt.isGreaterThanOrEqualTo(0)) {
          ElMessage.error("扣款金额必须为负数");
          row.dedAmt = 0;
          return;
        }
      }
    }
  }
}

// ==================== 发票登记 ====================
const invoiceMColumns = [
  { type: "index", label: "序号", width: 60 },
  { prop: "invNo", label: "发票号", minWidth: 150 },
  {
    // 发票状态（0=待查验 1=合格发票 2=待人工审核 3=人工通过 4=人工拒绝）
    prop: "status", label: "发票状态", width: 100,
    formatter: (val) => {
      const target = getEnumLabel(invoiceStatusEnum, val || 0);
      return target || "--";
    },
  },
  { prop: "isValid", label: "查验状态", width: 100, formatter: (val) => val ? "查验成功" : "查验失败" },
  {
    prop: "isRepeat", label: "是否重复", width: 90,
    formatter: (val) => (val ? "是" : "否"),
  },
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
  { prop: "invDate", label: "开票日期", minWidth: 120, },
  {
    prop: "totalAmt", label: "发票总金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val),
  },
  { prop: "notTaxAmt", label: "不含税金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "taxAmt", label: "税额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  {
    prop: "taxRate", label: "税率", width: 90,
    formatter: (val) => formatPercent(val),
  },
  { prop: "invType", label: "发票类型", minWidth: 120, },
  { label: "发票附件", minWidth: 160, slots: { default: "annexName" } },
  { label: "操作", width: 200, slots: { default: "actions" }, fixed: "right" },
]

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

const invcRecognition = useInvoiceRecognition();

const getAnnexFileList = async (fileList: any) => {
  if (!fileList?.length) return;

  // ① 按文件名粗筛重复
  const existNames = new Set(
    invoiceMTable.value.filter((r) => r.success).map((r) => r.annexName),
  );
  const preFiltered = fileList.filter((f) => !existNames.has(f.annexName));
  if (preFiltered.length < fileList.length) {
    ElMessage.warning(`已按文件名跳过 ${fileList.length - preFiltered.length} 张重复文件`);
  }

  // ② 识别
  const rows = await invcRecognition(preFiltered, {
    conBillId: formData.value.nconBillId,
    srcType: formType.NCON_FEE,
    generateUuid: uuidv4,
  });
  if (!rows) return;
  const normalizedRows = rows.map((r) => ({
    ...r,
    conBillId: undefined, // 这里不需要传入conBillId
    nconBillId: formData.value.nconBillId || undefined,
  }));
  console.log("识别结果数据回填", normalizedRows);
  // ③ 按发票号精确去重
  const norm = (v: any) => (v == null ? "" : String(v).trim());
  const seen = new Set(
    invoiceMTable.value.map((r) => norm(r.invNo)).filter(Boolean),
  );
  const uniqueRows = normalizedRows.filter((r) => {
    const no = norm(r.invNo);
    if (!no) return true;
    if (seen.has(no)) return false;
    seen.add(no);
    return true;
  });
  if (uniqueRows.length < normalizedRows.length) {
    ElMessage.warning(`已按发票号跳过 ${normalizedRows.length - uniqueRows.length} 张重复发票`);
  }
  if (uniqueRows.length > 0) {
    invoiceMTable.value = [...invoiceMTable.value, ...uniqueRows];
  };
};
// 查验
const handleInspect = async (row: any) => {
  if (!row.annexId) {
    ElMessage.warning("暂无发票！");
    return;
  }
  const invcData = await invcRecognitionRefresh(row);
  if (!invcData?.success) {
    ElMessage.warning("查验失败，请检查发票附件");
    return;
  }

  const idx = invoiceMTable.value.findIndex((item) => item.uuid === row.uuid);
  if (idx !== -1) {
    Object.assign(invoiceMTable.value[idx], invcData);
    invoiceMTable.value = [...invoiceMTable.value];
  }
};

const dialogVisible = ref(false);
const detailList = ref([]);

const detailInvoiceM = (row) => {
  detailList.value = row.invoiceDs || [];
  dialogVisible.value = true;
};

const deleteInvoiceM = ({ uuid }) => {
  invoiceMTable.value = invoiceMTable.value.filter(
    (item) => item.uuid !== uuid,
  );
};

// ==================== 发票冲账明细（仅来票冲账） ====================
// 明细数据、合计、校验、保存参数组装均在 invoice-split-card 组件内部
const invcSplitRef = ref();

// ==================== 付款方式 ====================
const basePayWayColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "payDesc", label: "摘要", editable: true, editType: "input", minWidth: 200, placeholder: "请输入摘要",
    editRules: [
      {
        field: "payDesc",
        required: true,
        message: "请输入摘要",
      },
    ],
  },
  {
    prop: "payWayId", label: "付款方式", editable: true, editType: "select", optionLabelField: "dicLabel",
    optionValueField: "id", width: 140, options: payTypeOptions.value || [], placeholder: "请选择付款方式"
  },
  {
    prop: "bankName", label: "收款开户行", editable: true, editType: "input",
    minWidth: 150, placeholder: "请输入收款开户行",
  },
  {
    prop: "accountName", label: "收款账户名", editable: true, editType: "input",
    minWidth: 150, placeholder: "请输入收款账户名",
  },
  {
    prop: "bankAccount", label: "收款账号", editable: true, editType: "input",
    width: 180, placeholder: "请输入收款账号",
  },
  {
    prop: "payAmt", label: "付款金额", editable: true, editType: "number", width: 140,
    min: 0, max: 999999999, formatter: (val) => formatThousandWithPlaces(val), placeholder: "请输入金额",
  },
  {
    prop: "dedRoomAmt", label: "其中抵房金额", editable: true, editType: "number", width: 140,
    min: 0, max: 999999999, formatter: (val) => formatThousandWithPlaces(val), placeholder: "请输入金额",
  },
  { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
]);
// 来票冲账模式下允许编辑的列
const OFFSET_EDITABLE_PROPS = new Set(["payDesc"]);
// 动态列：来票冲账时只有“摘要”可编辑
const payWayColumns = computed<EditableColumn[]>(() => {
  const base = basePayWayColumns.value;
  // 请款类型为 正常请款 时，允许编辑所有字段
  if (!isOffsetByInvoice.value) {
    return base;
  }
  // 来票冲账：仅摘要可编辑，其余列禁用
  return base.map((col) =>
    col.prop
      ? { ...col, disabled: !OFFSET_EDITABLE_PROPS.has(col.prop), disabledTip: "请款类型为来票冲账时不可编辑" }
      : col, // 序号/操作列原样返回，避免误伤按钮
  );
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
    formData.value.reqAmt = 0; // 来票冲账请款金额强制 0
  } else {
    // 正常请款：清空请款明细，新增一条
    payWayTable.value = [];
    addPayWay();
    // 清空关联报销单相关字段
    formData.value.srcBillId = undefined;
    formData.value.srcBizId = undefined;
    formData.value.srcBillTitle = '';
    formData.value.srcBillNo = undefined;
  }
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
    srcType: formType.NCON_FEE,
    nconBillId: undefined,
    // 付款方式，2066：转账  2071：账扣  2112:冲账
    payWayId: isOffsetByInvoice.value ? PAY_WAY_TYPE.OFFSET : undefined, // 请款类型为来票冲账时，支付方式默认为冲账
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

const handlePayWayChange = (params) => {
  console.log("params", params);
  const { field, newValue, oldValue, row } = params
  // 修改"其中抵房金额"不能大于付款金额
  if (field === "dedRoomAmt") {
    // 如果新值大于付款金额，提示错误并重置为0
    const dedRoomAmt = toBig(newValue || 0);
    const payAmt = toBig(row.payAmt || 0);
    if (dedRoomAmt.isGreaterThan(payAmt)) {
      ElMessage.error("其中抵房金额不能大于付款金额");
      row.dedRoomAmt = 0
      return;
    }
  }
}
const accountReference = (row) => {
  currentPayWayData.value = row;
  chooseBankVisible.value = true;
}
const getBankData = async (row) => {
  if (row && row.length > 0) {
    const data = row[0];
    const uuid = currentPayWayData.value?.uuid;
    if (!data || !uuid) return;
    const targetIndex = payWayTable.value.findIndex((item) => item.uuid === uuid);
    if (targetIndex === -1) return;
    updatePayWayRow(targetIndex, {
      bankName: data.bankName,
      accountName: data.accountName,
      bankAccount: data.bankAccount,
    });
  }
}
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
  const { annexList, annexBrokList, bill, deds, invoiceMs, payWays, payment, flowBase, flowList, invcSplits } = data;

  if (payment) {
    // 数据回填表单
    Object.assign(formData.value, payment);
    formData.value.reqAmt = payment.reqType == 1 ? 0 : payment.reqAmt; // 来票冲账请款金额强制 0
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
  formData.value.compId = payment?.compId || flowBase.compId || undefined;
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
  // 发票冲账明细（来票冲账时的发票总金额分摊明细）
  invcSplitTable.value = mapWithUuid(invcSplits);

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

  annexFileList.value = annexList || []

  annexBrokFileList.value = annexBrokList || []
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.NCON_FEE,
  billData,
  formData,
  bizIdSource: paymentData,
  isAdd,
  onSuccess: loadDetail,
});

// ==================== 构建保存参数 ====================
const buildSaveParams = () => {
  const bill = {
    ...billData.value,
    id: billData.value.id || undefined,
    bizTitle: formData.value.bizTitle,
    bizItemCode: formType.NCON_FEE, // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同建安支付； NCON_FEE-非合同费用支付
    segId: formData.value.segId,
    segName: formData.value.segName,
    segNo: formData.value.segNo,
    projId: formData.value.projId,
    projName: formData.value.projName,
  };

  const payment = {
    id: paymentData.value.id || undefined,
    nconBillId: formData.value.nconBillId,
    bizNo: formData.value.bizNo,
    segId: formData.value.segId,
    projId: formData.value.projId,
    compId: formData.value.compId,
    compName: formData.value.compName,
    belongMonth: dayjs(formData.value.belongMonth).endOf("month").format("YYYY-MM-DD"),
    finaTypeId: formData.value.finaTypeId,
    reqType: formData.value.reqType,
    processNo: formData.value.processNo,
    reqAmt: isOffsetByInvoice.value ? 0 : formData.value.reqAmt, // 如果是来票冲账，请款金额为0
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
  console.log("发票登记数据", invoiceMTable.value);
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
        taxRate: item.taxRate || 0,
        buyerCompany: item.buyerCompany || "",
        buyerTaxCode: item.buyerTaxCode || "",
        sellerCompany: item.sellerCompany || "",
        sellerTaxCode: item.sellerTaxCode || "",
      };
      invoiceMs.push(invM);
    }
  });

  // 发票冲账明细（来票冲账时的发票总金额分摊明细，非来票冲账传空数组）
  const invcSplits = isCreditInvoice ? invcSplitRef.value?.getSaveData() || [] : [];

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
    invcSplits: invcSplits.length > 0 ? invcSplits : [],
    annexList: annexFileList.value || [],
    // 佣金明细表附件：仅销售佣金传递，非销售佣金传空数组
    annexBrokList: finaTypeIsSale.value ? (annexBrokFileList.value || []) : [],
  };
};

// ==================== 校验数据 ====================
const validateData = async () => {
  // 佣金明细表附件：销售佣金必填，非销售佣金不校验
  if (finaTypeIsSale.value && (!annexBrokFileList.value || annexBrokFileList.value.length === 0)) {
    ElMessage.error("费用类型为销售佣金时，必须上传佣金明细表附件！");
    scrollToCard(brokAnnexCardRef);
    return false;
  }

  // 如果是来票冲账，跳过 款项调整 校验，发票登记必填一条数据
  if (isOffsetByInvoice.value) {
    // 只校验其他必要字段（如关联立项等）
    if (!invoiceMTable.value || invoiceMTable.value.length === 0) {
      ElMessage.error("来票冲账必须填写至少一条发票登记信息");
      scrollToCard(invoiceCardRef);
      return false;
    }

    for (const item of payWayTable.value) {
      if (!item.payDesc) {
        ElMessage.error("请填写请款明细表格的摘要");
        scrollToCard(payWayCardRef);
        return false;
      }
    }

    // 校验发票冲账明细：必须分摊发票总金额，且分摊金额合计必须等于发票总金额
    const invcValid = await invcSplitRef.value?.validate();
    if (!invcValid) {
      return false;
    }

    return true;
  }

  // 校验扣款事项明细
  if (dedTable.value && dedTable.value.length > 0) {
    for (const item of dedTable.value) {
      if (!item.dedName || item.dedName.trim() === "") {
        ElMessage.error("事项名称为必填项，请完善后提交");
        scrollToCard(dedCardRef);
        return false;
      }
      if (!item.dedTypeId) {
        ElMessage.error("调整类型为必填项，请完善后提交");
        scrollToCard(dedCardRef);
        return false;
      }
      if (!item.dedAmt || toBig(item.dedAmt).isZero()) {
        ElMessage.error("金额不能为0，请完善后提交");
        scrollToCard(dedCardRef);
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
    scrollToCard(payWayCardRef);
    return false;
  }

  // 校验请款明细
  for (const item of payWayTable.value) {
    if (!item.payDesc) {
      ElMessage.error("请填写支付摘要");
      scrollToCard(payWayCardRef);
      return false;
    }
    if (!item.payWayId) {
      ElMessage.error("请选择付款方式");
      scrollToCard(payWayCardRef);
      return false;
    }
    if (!item.payAmt || toBig(item.payAmt).isLessThanOrEqualTo(0)) {
      ElMessage.error("付款金额必须大于0");
      scrollToCard(payWayCardRef);
      return false;
    }
    // 付款方式为「账扣」时，收款开户行/收款账户名/收款账号非必填
    const isAccountDeduction = Number(item.payWayId) === PAY_WAY_TYPE.ACCOUNT_DEDUCTION;
    if (!isAccountDeduction) {
      if (!item.bankName) {
        ElMessage.error("请填写收款开户行");
        scrollToCard(payWayCardRef);
        return false;
      }
      if (!item.accountName) {
        ElMessage.error("请填写收款账户名");
        scrollToCard(payWayCardRef);
        return false;
      }
      if (!item.bankAccount) {
        ElMessage.error("请填写收款账号");
        scrollToCard(payWayCardRef);
        return false;
      }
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
  if (!feePaymentFormRef.value) return;
  try {
    await feePaymentFormRef.value?.validate();
    const valid = await validateData();
    if (!valid) return;
    // 校验请款明细列表每一行的请款金额是否和财务分摊金额相等
    // if (!validatePayDetail()) return;

    submitLoading.value = true;
    const params = buildSaveParams();
    console.log('params', params);
    const res = await feePaymentApi.saveFeePayment(params);
    if (res.code === 200 && res.data) {
      paymentData.value.id = res.data;
      ElMessage.success("保存成功");
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    return;
  } finally {
    submitLoading.value = false;
  }
};

// ==================== 提交 ====================
const handleSubmit = async () => {
  if (submitLoading.value) return;
  if (!feePaymentFormRef.value) return;
  try {
    await feePaymentFormRef.value?.validate();
    const valid = await validateData();
    if (!valid) return;
    // 校验请款明细列表每一行的请款金额是否和财务分摊金额相等
    // if (!validatePayDetail()) return;

    submitLoading.value = true;
    const params = buildSaveParams();
    try {
      if (skipOaSubmit.value) {
        const saveRes = await feePaymentApi.saveFeePayment(params);
        if (saveRes.code === 200 && saveRes.data) {
          paymentData.value.id = saveRes.data;
          ElMessage.success("保存成功（测试环境不提交OA）");
          await loadDetail();
        }
        return;
      }
      const res = await feePaymentApi.submitFeePayment(params);
      if (res.code === 200 && res.data) {
        ElMessage.success("提交成功,已发起审批！");
        await openApproval(res.data, { delay: 800, rethrow: true });
        goBack();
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
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => feePaymentApi.delFeePayment({ id: props.feePaymentId }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

// ==================== 作废 ====================
const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () =>
      feePaymentApi.voidFeePayment({
        id: props.feePaymentId,
      }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("作废失败:", error),
  });
};

// ==================== 查看流程 ====================
const handleViewProcess = async () => {
  if (!flowListData.value?.wfFlowId) {
    ElMessage.warning("暂无流程信息");
    return;
  }
  await openApproval(flowListData.value.wfFlowId, {
    errorLabel: "查看流程失败",
  });
};

const handleFileSuccess = (file: any) => {
  annexFileList.value.push(file);
};

const handleBrokFileSuccess = (file: any) => {
  annexBrokFileList.value = [file];
};

// ==================== 初始化数据字典 ====================
const initDictData = async () => {
  await loadDicts();
  dedTypeOptions.value = getDictList(dictMapping.dedType);
};
/** 是否「来票冲账」 1：来票冲账  0：请款 */
const isOffsetByInvoice = computed(() => formData.value.reqType === 1);

// 悬浮导航卡片（来票冲账时隐藏「款项调整」，仅来票冲账时展示「发票冲账明细」）
const visibleNavCards = computed(() => {
  if (isOffsetByInvoice.value) {
    return NAV_CARDS.filter((item) => item.id !== "card-ded");
  }
  return NAV_CARDS.filter((item) => item.id !== "card-invcSplit");
});

// 生成编号
const generateFeePayNo = async () => {
  try {
    const res = await commonApi.getBillNo({ bizType: formType.NCON_FEE });
    if (res.code === 200) {
      formData.value.bizNo = res.data;
      billData.value.bizNo = res.data;
    }
  } catch (error) {
    console.error("生成单号失败:", error);
  }
};

onMounted(async () => {
  await initDictData();
  formData.value.userName = userStore.userInfo?.empName || "";
  formData.value.createDate = dateUtil().format("YYYY-MM-DD");
  formData.value.belongMonth = dateUtil().format("YYYY-MM-DD");
  if (props.mode === "add") {
    formData.value = initFormData();
    await generateFeePayNo();
    setTimeout(() => {
      addPayWay();
    });
  } else {
    await loadDetail();
  }
});
</script>

<style scoped lang="scss">
@use "mixins" as *;

.basic-form-content {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
  padding: 0;
}

.form-scroll-area {
  @include form-scroll-area;
  padding: 15px 15px;

  .adapt-form {
    width: 100%;
    margin: 0 auto;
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

.total-summary {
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

  .total-error {
    color: #f56c6c;
    font-size: 14px;
    font-weight: normal;
  }

  .total-success {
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
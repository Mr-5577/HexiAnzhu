<!-- 非合同请款 表单 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'非合同请款审批'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving">
    </BillHeader>

    <div class="form-scroll-area">
      <el-form ref="paymentFormRef" :model="formData" :rules="formRules" label-width="120px" class="adapt-form">
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- 立项信息 -->
        <FormCard id="card-process" icon="📝" title="立项信息" v-model:collapsed="collapsedCards.process">
          <template #header-action>
            <!-- 更新立项金额 -->
            <el-button type="primary" plain size="small" :disabled="isReadonly" @click.stop="loadProcessAccum">
              刷新
            </el-button>
          </template>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="事项名称" required>
                <el-input v-model="cstProcessData.processName" placeholder="" style="width: 100%" readonly disabled>
                  <template #append>
                    <el-button @click="changeProcess" plain type="primary" :disabled="isReadonly">
                      关联立项
                    </el-button>
                  </template>
                </el-input>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="事项计划金额">
                <el-input v-model="cstProcessData.processAmt" placeholder="" style="width: 100%" readonly disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="已请款金额">
                <el-input v-model="cstProcessData.sumAppyAmt" placeholder="" style="width: 100%" readonly disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="剩余金额">
                <el-input v-model="cstProcessData.sumOwedAmt" placeholder="" style="width: 100%" readonly disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
              <el-form-item label="事项说明">
                <el-input v-model="cstProcessData.remark" type="textarea" :rows="2" placeholder="" readonly disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>
        <!-- 请款信息 -->
        <FormCard id="card-payment" icon="💰" title="请款信息" v-model:collapsed="collapsedCards.payment">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="归属月份" prop="belongMonth" required>
                <el-date-picker v-model="formData.belongMonth" type="month" value-format="YYYY-MM-DD"
                  placeholder="请选择归属月份" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="费用类型" prop="finaTypeId" required>
                <BaseEnumCascader v-model="formData.finaTypeId" :options="feeTypeOptions" value-key="id"
                  label-key="finaTypeName" placeholder="请选择" :width="'100%'" :disabled="true" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="请款类型" prop="reqType" required>
                <BaseEnumSelect v-model="formData.reqType" :options="ReqTypeEnum" placeholder="请选择请款类型" :width="'100%'"
                  :clearable="false" :disabled="isReadonly" @change="changeReqType" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <!-- 请款类型为来票冲账时 置灰不可编辑 -->
              <el-form-item label="是否最后一笔" prop="isLastRec" required>
                <el-select v-model="formData.isLastRec" style="width: 100%"
                  :disabled="isReadonly || formData.reqType == 1">
                  <el-option label="是" :value="1" />
                  <el-option label="否" :value="0" />
                </el-select>
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="本次请款金额" prop="reqAmt" :required="!isOffsetByInvoice">
                <el-input-number v-model="formData.reqAmt" :precision="2" :controls="false" style="width: 100%"
                  :disabled="isReadonly || isOffsetByInvoice" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="实际请款金额" prop="factReqAmt" required>
                <el-input-number v-model="formData.factReqAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled />
              </el-form-item>
            </el-col>
            <!-- 付款税率、付款税额：仅费用类型所属大类为建安类 且 请款类型为请款时显示 -->
            <template v-if="showPayTaxFields">
              <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                <el-form-item label="付款税率(%)" prop="taxRate" required>
                  <el-input-number v-model="formData.taxRate" :min="0" :max="100" :precision="2" :step="0.01"
                    :controls="false" placeholder="请输入付款税率" style="width: 100%" :disabled="isReadonly" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                <el-form-item label="付款税额" prop="taxAmt" required>
                  <el-input-number v-model="formData.taxAmt" :precision="2" :controls="false" placeholder="请输入付款税额"
                    style="width: 100%" :disabled="isReadonly" />
                </el-form-item>
              </el-col>
            </template>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="应收发票金额" prop="invRecAmt" required>
                <el-input-number v-model="formData.invRecAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="已收发票金额" prop="invRcvdAmt" required>
                <el-input-number v-model="formData.invRcvdAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="欠票金额" prop="invOweAmt" required>
                <el-input-number v-model="formData.invOweAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled />
              </el-form-item>
            </el-col>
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
        <FormCard v-if="!isOffsetByInvoice" id="card-ded" icon="⚖️" title="款项调整" v-model:collapsed="collapsedCards.ded">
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
        <FormCard id="card-payWay" icon="💴" title="请款明细" v-model:collapsed="collapsedCards.payWay">
          <div style="display: flex; justify-content: flex-end; margin-bottom: 8px">
            <el-button type="primary" size="small" :disabled="payWayTable.length == 0" @click="handleFinanceAlloc"
              v-if="menuStore.hasExactPermission(PERMISSIONS.FINA_ALLOC_NCON_CST) && isShowAlloc">
              财务分摊
            </el-button>
            <el-button type="primary" size="small" @click="addPayWay" v-if="!isReadonly && !isOffsetByInvoice">
              新增请款明细
            </el-button>
          </div>
          <vxe-editable-table ref="payWayTableRef" v-model="payWayTable" :columns="payWayColumns" :rowKey="'uuid'"
            :readonly="isReadonly" :pagination="false" :minHeight="'150px'" :maxHeight="'260px'"
            @data-change="handlePayWayChange">
            <template #actions="{ row }">
              <el-button link type="primary" @click="accountReference(row)" v-if="!isReadonly && !isOffsetByInvoice">
                账号引用
              </el-button>
              <el-button link type="danger" @click="deletePayWay(row)" v-if="!isReadonly && !isOffsetByInvoice">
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
        <FormCard id="card-invoice" icon="🧾" title="发票登记" v-model:collapsed="collapsedCards.invoice">
          <vxe-editable-table ref="vxeTableRef" v-model="invoiceMTable" :columns="invoiceMColumns" :rowKey="'uuid'"
            :readonly="true" :pagination="false" :maxHeight="'200px'">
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
          :invoice-amt="receivedInvoiceAmt" :readonly="isReadonly" :src-type="formType.NCON_CST"
          card-id="card-invcSplit" />

        <!-- 成本分摊 -->
        <CostAllocCard v-if="menuStore.hasExactPermission(PERMISSIONS.COST_ALLOC_NCON_CST)" :visible="isShowAlloc"
          :allocation-status="cstMData.allocStatus" :warning-status="cstMData.allocWarn" :bizType="formType.NCON_CST"
          :bizBillId="paymentData.nconBillId" @selectData="getSelectCostAllocation" />

        <!-- 佣金明细表 -->
        <FormCard id="card-brokAnnex" icon="📊" title="佣金明细表" v-model:collapsed="collapsedCards.brokAnnex"
          v-if="finaTypeIsSale">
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
              button-text="选择文件" size="default" :disabled="isReadonly" @success="handleFileSuccess"></base-upload>
          </el-form-item>
        </FormCard>
      </el-form>
    </div>

    <!-- ============ 悬浮定位栏 ============ -->
    <FloatNav :items="visibleNavCards" />

    <!-- 关联立项 弹窗 -->
    <CstProcessDialog v-model="processDialogVisible" :projId="formData.projId" :segId="formData.segId"
      :compId="formData.compId" @success="handleDemandSelect" />

    <!-- 上传发票弹窗 -->
    <UploadInvoiceDialog v-model="uploadVisibleDialog" @success="getAnnexFileList" />

    <!-- 发票明细 弹窗 -->
    <invoice-detail-dialog ref="invoiceDetailDialogRef" v-model="dialogVisible" :detailList="detailList" />

    <!-- 财务分摊 -->
    <FinanceAllocationDialog ref="financeAllocationDialogRef" v-model="financeAllocVisible" :bizType="formType.NCON_CST"
      :bizBillId="billData?.id" :bizId="paymentData?.id" @updateData="updateData">
    </FinanceAllocationDialog>

    <!-- 选择用户历史收款账号 -->
    <ChooseBankDialog v-model="chooseBankVisible" @select="getBankData"></ChooseBankDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, computed, nextTick, useTemplateRef } from "vue";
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
import FormCard from "@/components/base/base-form-card.vue";
import InvoiceSplitCard from "@/components/business/invoice-split-card.vue";
import InvoiceDetailDialog from "@/components/business/invoice-detail-dialog.vue";
import { commonApi } from "@/api/cost/common-api";
import { NconBillInvoiceM } from "@/types/cost/non-contract-manage/cst-payment-type.ts";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api.ts";
import { useDict } from "@/composables/use-dict.ts";
import { dictMapping } from "@/utils/dict-mapping.ts";
import CstProcessDialog from "./cst-process-dialog.vue";
import { cstProcessApi } from "@/api/cost/non-contract-manage/cst-process-api.ts";
import { getEnumLabel, getEnumType } from "@/utils/enum.ts";
import { dateUtil } from "@/utils/date-util.ts";
import { buildFileUrl } from "@/utils/file-path-util.ts";
import UploadInvoiceDialog from "@/components/business/upload-invoice-dialog.vue";
import { buildTree } from "@/utils/tree.ts";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import CostAllocCard from "@/views/cost/cost-allocation/cost-alloc-card.vue";
import FinanceAllocationDialog from "@/views/cost/finance-allocation/finance-allocation-dialog.vue";
import ChooseBankDialog from "@/components/business/choose-bank-dialog.vue";
import { useMenuStore } from "@/stores/menu-store";
import { toBig, formatDecimal, BigNumber, formatPercent, formatThousandWithPlaces, roundToTwo } from "@/utils/big-number.ts";
import { PERMISSIONS } from "@/constants/permission.ts";
import { useGoBack } from "@/composables/use-go-back";
import { invcRecognitionRefresh, useInvoiceRecognition } from "@/composables/use-Invc-verif";
import FloatNav from "@/components/base/base-float-nav.vue";
import { formType } from "@/types/form/form-types.ts";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

defineOptions({ name: "cst-payment-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  cstPaymentId?: number;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  cstPaymentId: undefined,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
}>();

// ============ 悬浮导航卡片配置 ============
const NAV_CARDS = [
  { id: "card-process", icon: "📝", label: "立项信息" },
  { id: "card-payment", icon: "💰", label: "请款信息" },
  { id: "card-ded", icon: "⚖️", label: "款项调整" },
  { id: "card-payWay", icon: "💴", label: "请款明细" },
  { id: "card-invoice", icon: "🧾", label: "发票登记" },
  { id: "card-invcSplit", icon: "🧮", label: "发票冲账明细" },
  { id: "card-brokAnnex", icon: "📊", label: "佣金明细表" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];

// 卡片折叠状态
const collapsedCards = reactive({
  process: false,
  payment: false,
  ded: false,
  payWay: false,
  invoice: false,
  invcSplit: false,
  brokAnnex: false,
  annex: false,
});

const menuStore = useMenuStore();
const router = useRouter();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const tagsStore = useTagsStore();
const { goBack } = useGoBack();

const cstPaymentId = ref(props.cstPaymentId);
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

const dedTypeOptions = ref([]);
const paymentFormRef = ref();
const submitLoading = ref(false);
const feeTypeOptions = ref([]);
const feeTypeFlatOptions = ref([]);
const annexFileList = ref([]);
const annexBrokFileList = ref([]); // 佣金明细表附件（数组，最多一个）
const uploadVisibleDialog = ref(false);
const financeAllocVisible = ref(false); // 财务分摊弹窗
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

// 成本分摊明细数据
const cstMData = ref({
  id: undefined,
  projId: undefined,
  bizType: "",
  bizBillId: undefined,
  bizKeyId: 0,
  allocAmt: "",
  allocExclAmt: "",
  allocStatus: undefined,
  allocWarn: undefined,
  allocDs: [], // 分摊明细
});

const cstProcessData = ref({
  id: undefined,
  processName: undefined,
  processAmt: undefined,
  sumAppyAmt: undefined,
  sumOwedAmt: undefined,
  remark: undefined,
});
const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.NCON_CST, // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同非合同请款； NCON_FEE-非合同费用支付
});
const paymentData = ref({
  id: undefined,
  segId: undefined,
  projId: undefined,
  nconBillId: undefined,
  status: 0,
  isLastRec: undefined,
});
const flowBaseData = ref(null);
const flowListData = ref({
  bizItemCode: "",
  wfFlowId: null,
  wfStatus: 0,
  wfTitle: "",
});

const initFormData = () => ({
  id: undefined,
  nconBillId: undefined,
  bizNo: "",
  belongMonth: dateUtil().format("YYYY-MM"),
  finaTypeId: undefined,
  reqType: 0, // 请款类型，0-正常请款，1-来票冲账
  isLastRec: undefined,
  reqAmt: 0,
  factReqAmt: 0,
  taxRate: null as number | null, // 付款税率(%)，仅建安类必填
  taxAmt: null as number | null, // 付款税额，含税金额按税率价税分离计算；金额/税率变化时重算，允许单方面手动调整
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
  compId: undefined,
  compName: "",
  userName: "",
  createDate: "",
});
const formData = ref(initFormData());
// 详情回显期间为 true：跳过付款税额的自动重算/清空，保留后端已保存的值
const isBackfilling = ref(false);

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

// 销售佣金ID-常量
const SALE_COMMISSION = 227;
// 费用类型是否为 “销售佣金”,ID是 227
const finaTypeIsSale = computed(() => {
  return !!formData.value.finaTypeId && formData.value.finaTypeId == SALE_COMMISSION;
})

// 成本/财务分摊：费用类型标记为使用分摊 且 非新增 
const isShowAlloc = computed(() => !isAdd.value && isNeedAlloc.value);

// 费用类型是否需要成本/财务分摊
const isNeedAlloc = computed(() => {
  if (!formData.value.finaTypeId) return false;
  const targetData = feeTypeFlatOptions.value.find(
    (item) => item.id === formData.value.finaTypeId,
  );
  if (!targetData) return false;
  return !!targetData.isNeedCost;
})

// 费用类型所属大类是不是建安类
const isJianAnFeeType = computed(() => {
  // 如果没有选择费用类型，直接返回 false
  if (!formData.value.finaTypeId) return false;
  // 找到选择的费用类型
  const targetData = feeTypeFlatOptions.value.find(
    (item) => item.id === formData.value.finaTypeId,
  );
  if (!targetData) return false;
  // 找到费用类型所属大类
  const largeData = feeTypeFlatOptions.value.find(
    (item) => item.id === targetData.pid,
  );
  // 如果大类存在且 finaTypeCode === '03'（建安类），显示成本分摊
  return !!(largeData && largeData.finaTypeCode === "03");
});

// 付款税率/付款税额的显示与校验条件：建安类 且 请款类型是请款时（reqType=0 请款）
// 注意：此处直接用 formData.reqType 判断，不引用 isOffsetByInvoice（其声明在文件后部，
// 下方付款税额 watch 为 immediate:true，setup 阶段即求值，提前引用会因 TDZ 报错）
const showPayTaxFields = computed(
  () => isJianAnFeeType.value && formData.value.reqType === 0,
);

const getSelectCostAllocation = (data: any) => {
  console.log("选中的成本分摊数据:", data);
  cstMData.value.allocAmt = data.allocAmt;
  cstMData.value.allocExclAmt = data.allocExclAmt;
  cstMData.value.allocStatus = data.allocStatus;
  cstMData.value.allocWarn = data.allocWarn;
  cstMData.value.allocDs = data?.allocDs || [];
};
const { getDictList, getDictTree, loadDicts } = useDict(
  [dictMapping.payType, dictMapping.dedType],
  {
    treeDictCodes: [dictMapping.dedType],
  },
);
// 清除关联立项相关信息
const clearCstProcess = () => {
  // 清空关联立项信息
  // 清空了关联立项信息也需要清除费用类型数据，非合同请款的费用类型是通过关联立项带出的
  cstProcessData.value = {
    id: undefined,
    processName: undefined,
    processAmt: undefined,
    sumAppyAmt: undefined,
    sumOwedAmt: undefined,
    remark: undefined,
  };
  // 清除费用类型数据
  formData.value.finaTypeId = undefined;
  feeTypeOptions.value = [];
  feeTypeFlatOptions.value = [];
}
// 选择项目
const changeProject = () => {
  clearCstProcess();
};
// 切换公司 -> 清空立项信息
const handleCompChange = () => {
  clearCstProcess();
};

// 获取费用类型
const getpayTypeOptions = async (segId: number) => {
  if (!segId) return;
  try {
    const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: [segId] });
    if (res.code === 200) {
      feeTypeFlatOptions.value = res.data || [];
      feeTypeOptions.value = buildTree(res.data || []);
    }
  } catch (error) { }
};

// 表单校验规则（保存、提交共用）：只有建安类且请款类型为请款时才加入付款税率/付款税额的校验
const formRules = computed(() => ({
  bizTitle: [{ required: true, message: "请输入标题", trigger: "change" }],
  segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
  projId: [{ required: true, message: "请选择项目", trigger: "change" }],
  compId: [{ required: true, message: "请选择公司", trigger: "change" }],
  finaTypeId: [
    { required: true, message: "请选择费用类型", trigger: "change" },
  ],
  belongMonth: [
    { required: true, message: "请选择所属月份", trigger: "change" },
  ],
  reqType: [{ required: true, message: "请选择请款类型", trigger: "change" }],
  isLastRec: [{ required: true, message: "请选择是否最后一笔", trigger: "change" }],
  reqAmt: [{ required: true, message: "请输入本次请款金额", trigger: "blur" }],
  factReqAmt: [
    { required: true, message: "请输入实际请款金额", trigger: "blur" },
  ],
  invRecAmt: [
    { required: true, message: "请输入应收发票金额", trigger: "blur" },
  ],
  invRcvdAmt: [
    { required: true, message: "请输入已收发票金额", trigger: "blur" },
  ],
  invOweAmt: [{ required: true, message: "请输入欠票金额", trigger: "blur" }],
  ...(showPayTaxFields.value
    ? {
      taxRate: [
        { required: true, message: "请输入付款税率", trigger: "change" },
        {
          validator: (_rule, value, callback) => {
            if (value === null || value === undefined || value === "") {
              callback(new Error("请输入付款税率"));
              return;
            }
            const num = Number(value);
            if (!Number.isFinite(num)) {
              callback(new Error("付款税率只能输入数字"));
              return;
            }
            if (num < 0 || num > 100) {
              callback(new Error("付款税率必须在0-100之间"));
              return;
            }
            if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
              callback(new Error("付款税率最多保留两位小数"));
              return;
            }
            callback();
          },
          trigger: "change",
        },
      ],
      taxAmt: [
        { required: true, message: "请输入付款税额", trigger: "change" },
      ],
    }
    : {}),
}));

// 付款税额：实际请款金额为含税金额，按价税分离计算
//   不含税金额 = 含税金额 ÷ (1 + 付款税率 ÷ 100)
//   付款税额   = 含税金额 - 不含税金额
const calcPayTaxAmt = () => {
  const amtIncl = toBig(formData.value.factReqAmt || 0);
  const rate = toBig(formData.value.taxRate).dividedBy(100);
  const amtExcl = amtIncl.dividedBy(toBig(1).plus(rate));
  return amtIncl.minus(amtExcl).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
};
// 非建安类：隐藏字段并清空值
const clearPayTaxFields = () => {
  formData.value.taxRate = null;
  formData.value.taxAmt = null;
  paymentFormRef.value?.clearValidate(["taxRate", "taxAmt"]);
};

// 建安类且请款：实际请款金额或付款税率变化，就按公式重算付款税额；
// watch 不监听 taxAmt ,用户单方面手动调整税额时既不触发重算，也不会反向改动金额与税率
watch(
  () => [
    showPayTaxFields.value,
    formData.value.factReqAmt,
    formData.value.taxRate,
  ] as const,
  (newVal, oldVal) => {
    // 编辑/详情回显期间不重算、不清空，保留后端已保存的付款税率与付款税额
    if (isBackfilling.value) return;
    const [show] = newVal;
    const wasShow = oldVal?.[0];
    // 只在「显示 → 隐藏」（切为非建安或来票冲账）时清空；详情回显初期费用类型选项尚未加载导致的 false 不清空，
    // 避免把后端已保存的付款税率/税额误清
    if (!show) {
      if (wasShow === true) clearPayTaxFields();
      return;
    }
    if (formData.value.taxRate == null) {
      formData.value.taxAmt = null;
      return;
    }
    formData.value.taxAmt = calcPayTaxAmt();
    paymentFormRef.value?.clearValidate("taxAmt");
  },
  { immediate: true },
);

const processDialogVisible = ref(false);
const changeProcess = () => {
  // 如果没有选择项目进行提示
  if (!formData.value.projId) {
    ElMessage.error("请先选择项目");
    return;
  }
  if (!formData.value.compId) {
    ElMessage.error("请先选择公司");
    return;
  }
  processDialogVisible.value = true;
};
// 立项选择
const handleDemandSelect = async (data) => {
  console.log("选择的立项数据", data);
  if (data && data.length > 0) {
    const [firstItem] = data;
    cstProcessData.value = firstItem;
    // 根据选择的立项数据，设置费用类型ID并且请求费率类型数据
    formData.value.finaTypeId = firstItem.finaTypeId;
    getpayTypeOptions(firstItem.segId);
    // 获取立项的累计请款金额、累计已请款金额、累计欠款金额
    await loadProcessAccum();
    // 清空相关表格
    dedTable.value = [];
    payWayTable.value = [];
    invoiceMTable.value = [];
    formData.value.reqAmt = 0; // 清空本次请款金额
    clearPayTaxFields(); // 重新关联立项，重置付款税率/付款税额
    // 默认添加一条请款明细
    addPayWay();
  }
};
// 拉取并回填立项累计金额（processAmt / sumAppyAmt / sumOwedAmt）
// 返回 false 表示未关联立项或拉取失败，调用方可据此中断保存/提交
const loadProcessAccum = async (): Promise<boolean> => {
  const processId = cstProcessData.value.id;
  if (!processId) return false;
  try {
    const params = {
      processId,
      excludeBillIds: billData.value.id ? [billData.value.id] : [], // 编辑时需要排除自身单据
    }
    const res = await cstPaymentApi.getAccumByProcessId(params);
    if (res.code === 200 && res.data) {
      cstProcessData.value.processAmt = res.data.processAmt;
      cstProcessData.value.sumAppyAmt = res.data.sumAppyAmt;
      cstProcessData.value.sumOwedAmt = res.data.sumOwedAmt;
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
};

const dedTable = ref([]);

const dedColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "dedName",
    label: "事项名称",
    editable: true,
    editType: "input",
    placeholder: "请输入事项名称",
    minWidth: 200,
    editRules: [
      {
        field: "dedName",
        required: true,
        message: "请输入事项名称",
      },
    ],
  },
  {
    prop: "dedTypeId",
    label: "调整类型",
    editable: true,
    editType: "cascader",
    width: 200,
    optionLabelField: "dicLabel",
    optionValueField: "id",
    options: dedTypeOptions.value || [],
    placeholder: "请选择调整类型",
    cascaderProps: {
      childrenField: "children",
      labelField: "dicLabel",
      valueField: "id",
      emitPath: false,
    },
    editRules: [
      {
        field: "dedTypeId",
        required: true,
        message: "请选择调整类型",
      },
    ],
  },
  {
    prop: "dedAmt",
    label: "金额",
    editable: true,
    editType: "number",
    width: 150,
    min: -999999999,
    max: 999999999,
    showSummary: true,
    placeholder: "请输入金额",
    formatter: (val) => formatThousandWithPlaces(val),
    editRules: [
      {
        field: "dedAmt",
        required: true,
        message: "请输入金额",
      },
    ],
  },
  {
    prop: "dedDesc",
    label: "说明",
    editable: true,
    editType: "input",
    placeholder: "请输入说明",
    minWidth: 200,
  },
  { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
]);

const handleAddDed = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    srcType: formType.NCON_CST,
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

// 款项调整单元格编辑完成
const handleDedChange = ({ row, field, newValue }) => {
  if (field === "dedTypeId") {
    row.dedAmt = 0;
    return;
  }
  if (field === "dedAmt") {
    const targetData = dedTypeOptions.value?.find(
      (item) => item.id == row.dedTypeId,
    );
    if (targetData) {
      if (targetData.dicValue == "1") {
        if (newValue <= 0) {
          ElMessage.error("调增金额必须为正数");
          row.dedAmt = 0;
          return;
        }
      } else {
        if (newValue >= 0) {
          ElMessage.error("扣款金额必须为负数");
          row.dedAmt = 0;
          return;
        }
      }
    }
  }
}

const invoiceMTable = ref([]);

// ==================== 发票冲账明细（仅来票冲账） ====================
// 明细数据、合计、校验、保存参数组装均在 invoice-split-card 组件内部
const invcSplitTable = ref([]);
const invcSplitRef = ref();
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
  { prop: "totalAmt", label: "发票总金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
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
    srcType: formType.NCON_CST,
    generateUuid: uuidv4,
  });
  if (!rows) return;
  const normalizedRows = rows.map((r) => ({
    ...r,
    conBillId: undefined, // 这里不需要传入conBillId
    nconBillId: formData.value.nconBillId || undefined,
  }));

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

const payWayTable = ref([]);

const basePayWayColumns = computed<EditableColumn[]>(() => [
  { type: "index", label: "序号", width: 60, editable: false },
  {
    prop: "payDesc",
    label: "摘要",
    editable: true,
    editType: "input",
    minWidth: 200,
    placeholder: "请输入摘要",
    editRules: [
      {
        field: "payDesc",
        required: true,
        message: "请输入摘要",
      },
    ],
  },
  {
    prop: "payWayId",
    label: "付款方式",
    editable: true,
    editType: "select",
    optionLabelField: "dicLabel",
    optionValueField: "id",
    width: 140,
    options: payTypeOptions.value || [],
    placeholder: "请选择付款方式",
  },
  {
    prop: "bankName",
    label: "收款开户行",
    editable: true,
    editType: "input",
    minWidth: 150,
    placeholder: "请输入收款开户行",
  },
  {
    prop: "accountName",
    label: "收款账户名",
    editable: true,
    editType: "input",
    minWidth: 150,
    placeholder: "请输入收款账户名",
  },
  {
    prop: "bankAccount",
    label: "收款账号",
    editable: true,
    editType: "input",
    width: 180,
    placeholder: "请输入收款账号",
  },
  {
    prop: "payAmt",
    label: "付款金额",
    editable: true,
    editType: "number",
    width: 140,
    placeholder: "请输入金额",
    formatter: (val) => formatThousandWithPlaces(val),
  },
  {
    prop: "dedRoomAmt",
    label: "其中抵房金额",
    editable: true,
    editType: "number",
    width: 140,
    placeholder: "请输入金额",
    formatter: (val) => formatThousandWithPlaces(val),
  },
  { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
]);
// 来票冲账模式下允许编辑的列
const OFFSET_EDITABLE_PROPS = new Set(["payDesc"]);
// 动态列：来票冲账时只有"摘要"可编辑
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
// 新增用户切换处理函数
const changeReqType = (newVal: number) => {
  // 只读状态不处理
  if (isReadonly.value) return;

  if (newVal === 1) {
    // 来票冲账：清空扣款事项，请款明细保留一条
    dedTable.value = [];
    payWayTable.value = [];
    addPayWay();
    formData.value.reqAmt = 0; // 来票冲账金额强制 0
    // if (isEdit.value) {
    //   formData.value.isLastRec = paymentData.value.isLastRec ? 1 : 0;
    // }
    formData.value.isLastRec = 1;
  } else {
    formData.value.isLastRec = undefined;
    // 正常请款：清空后新增一条
    payWayTable.value = [];
    addPayWay();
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
    ElMessage.error("请先添加请款明细");
  }
};
const addPayWay = () => {
  const newRowData = {
    uuid: uuidv4(),
    id: undefined,
    srcType: formType.NCON_CST,
    nconBillId: undefined,
    // 付款方式  2066:转账  2071:账扣  2112:冲账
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

const handlePayWayChange = ({ row, field, newValue }) => {
  // 修改"其中抵房金额"不能大于付款金额
  if (field === "dedRoomAmt") {
    // 如果新值大于付款金额，提示错误并重置为0
    const dedRoomAmt = toBig(newValue || 0);
    const payAmt = toBig(row.payAmt || 0);
    if (dedRoomAmt.isGreaterThan(payAmt)) {
      ElMessage.error("其中抵房金额不能大于付款金额");
      row.dedRoomAmt = 0;
      return;
    }
  }
};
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

const loadDetail = async () => {
  if (!cstPaymentId.value) return;
  isBackfilling.value = true;
  try {
    const res = await cstPaymentApi.getCstPaymentDetail({
      id: cstPaymentId.value,
      isWithFlow: true,
    });
    if (res.code === 200 && res.data) {
      await backfillData(res.data);
    }
  } finally {
    // 等本轮响应式更新（含 watch 回调）执行完，再解除回显保护
    await nextTick();
    isBackfilling.value = false;
  }
};

const backfillData = async (data) => {
  const { payment, payWays, invoiceMs, deds, cstM, annexList, annexBrokList, flowBase, bill, flowList, invcSplits } = data;

  if (payment) {
    // 回填数据到表单
    Object.assign(formData.value, payment);
    formData.value.taxRate = payment.taxRate ? roundToTwo(payment.taxRate) : null;

    formData.value.reqAmt = payment.reqType == 1 ? 0 : payment.reqAmt; // 历史数据的来票冲账时金额为0

    if (payment.processId) {
      cstProcessData.value.id = payment.processId;
      cstProcessData.value.processAmt = payment.processAmt;
      cstProcessData.value.sumAppyAmt = payment.sumAppyAmt;
      cstProcessData.value.sumOwedAmt = payment.sumOwedAmt;

      const res = await cstProcessApi.getCstProcessDetail({
        id: payment.processId,
        isWithFlow: false,
      });
      if (res.code === 200 && res.data) {
        const { process } = res.data;
        if (process) {
          cstProcessData.value.id = process.id;
          cstProcessData.value.processName = process.processName;
          cstProcessData.value.remark = process.remark;
        }
      }
    }
  }
  annexFileList.value = annexList || []

  annexBrokFileList.value = annexBrokList || []

  billData.value = { ...billData.value, ...bill };
  paymentData.value = { ...paymentData.value, ...payment };
  flowBaseData.value = { ...flowBaseData.value, ...flowBase };
  flowListData.value = { ...flowListData.value, ...flowList };
  cstMData.value = { ...cstMData.value, ...cstM };

  if (payment.segId) {
    // 费用类型选项会影响建安类判断并触发 watch，需等待其加载完成再解除回显保护
    await getpayTypeOptions(payment.segId);
  }

  formData.value.bizTitle = bill.bizTitle || "";
  formData.value.segId = flowBase.segId || undefined;
  formData.value.segName = flowBase.segName || undefined;
  formData.value.segNo = flowBase.segNo || undefined;
  formData.value.deptName = flowBase.deptName || undefined;
  formData.value.mguName = flowBase.mguName || undefined;
  formData.value.projId = flowBase.projId || undefined;
  formData.value.projName = flowBase.projName || undefined;
  formData.value.compId = payment.compId || flowBase.compId || undefined;
  formData.value.compName = flowBase.compName || undefined;
  formData.value.userName = flowBase.userName || undefined;
  formData.value.createDate = bill.createDate || "";
  formData.value.isLastRec = payment.isLastRec ? 1 : 0;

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
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.NCON_CST,
  billData,
  formData,
  bizIdSource: paymentData,
  isAdd,
  onSuccess: loadDetail,
});

const buildSaveParams = () => {
  let bill = {
    ...billData.value,
    id: billData.value.id || undefined,
    bizTitle: formData.value.bizTitle,
    bizItemCode: formType.NCON_CST,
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
    belongMonth: formData.value.belongMonth,
    finaTypeId: formData.value.finaTypeId,
    reqType: formData.value.reqType,
    reqAmt: isOffsetByInvoice.value ? 0 : toBig(formData.value.reqAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    factReqAmt: toBig(formData.value.factReqAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    taxRate: formData.value.taxRate, // 付款税率(%)，非建安类为 null
    taxAmt: formData.value.taxAmt, // 付款税额（可手动调整），非建安类为 null
    reqDesc: formData.value.reqDesc,
    invRecAmt: toBig(formData.value.invRecAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    invRcvdAmt: toBig(formData.value.invRcvdAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    invOweAmt: toBig(formData.value.invOweAmt || 0).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
    isLastRec: formData.value.isLastRec,
    processId: cstProcessData.value.id,
    processAmt: cstProcessData.value.processAmt,
    sumAppyAmt: cstProcessData.value.sumAppyAmt,
    sumOwedAmt: cstProcessData.value.sumOwedAmt,
  };

  // 如果是来票冲账  deds 传空数组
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

  let cstM = null;
  if (cstMData.value?.allocDs && cstMData.value.allocDs?.length > 0) {
    cstM = {
      ...cstMData.value,
      projId: formData.value.projId,
      bizType: formType.NCON_CST,
    };
  }

  // 发票冲账明细（来票冲账时的发票总金额分摊明细，非来票冲账传空数组）
  const invcSplits = isCreditInvoice ? invcSplitRef.value?.getSaveData() || [] : [];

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
    cstM: cstM, // 成本分摊
  };
};
// 校验数据
const validateData = async () => {
  // 佣金明细表附件：销售佣金必填，非销售佣金不校验
  if (finaTypeIsSale.value && (!annexBrokFileList.value || annexBrokFileList.value.length === 0)) {
    ElMessage.error("费用类型为销售佣金时，必须上传佣金明细表附件！");
    return false;
  }

  // 如果是来票冲账，跳过款项调整校验，校验请款明细的校验，但是发票登记必填一条数据
  if (isOffsetByInvoice.value) {
    // 来票冲账：发票登记 + 摘要
    if (!invoiceMTable.value || invoiceMTable.value.length === 0) {
      ElMessage.error("来票冲账必须填写至少一条发票登记信息");
      return false;
    }
    // 摘要必填校验
    for (const item of payWayTable.value) {
      if (!item.payDesc) {
        ElMessage.error("请填写请款明细摘要");
        return false;
      }
    }
    // 校验发票冲账明细：必须分摊发票总金额，且分摊金额合计必须等于发票总金额
    const invcValid = await invcSplitRef.value?.validate();
    if (!invcValid) {
      return false;
    }
  } else {
    // 正常请款：扣款事项 + 请款明细逐行
    // 校验扣款事项明细
    if (dedTable.value && dedTable.value.length > 0) {
      for (const item of dedTable.value) {
        if (!item.dedName || item.dedName.trim() === "") {
          ElMessage.error("扣款事项名称为必填项，请完善后提交");
          return false;
        }
        if (!item.dedTypeId) {
          ElMessage.error("扣款类型为必填项，请完善后提交");
          return false;
        }
        if (!item.dedAmt || Number(item.dedAmt) === 0) {
          ElMessage.error("扣款金额不能为0，请完善后提交");
          return false;
        }
      }
    }
    // 校验请款明细
    for (const item of payWayTable.value) {
      if (!item.payDesc) {
        ElMessage.error("请填写请款明细摘要");
        return false;
      }
      if (!item.payWayId) {
        ElMessage.error("请选择付款方式");
        return false;
      }
      if (!item.payAmt || Number(item.payAmt) <= 0) {
        ElMessage.error("付款金额必须大于0");
        return false;
      }
      // 付款方式为「账扣」时，收款开户行/收款账户名/收款账号非必填
      const isAccountDeduction = Number(item.payWayId) === PAY_WAY_TYPE.ACCOUNT_DEDUCTION;
      if (!isAccountDeduction) {
        if (!item.bankName) {
          ElMessage.error("请填写收款开户行");
          return false;
        }
        if (!item.accountName) {
          ElMessage.error("请填写收款账户名");
          return false;
        }
        if (!item.bankAccount) {
          ElMessage.error("请填写收款账号");
          return false;
        }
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
    return false;
  }

  // ========== 校验：实际请款金额 <= 剩余金额 ==========
  const factReqAmt = toBig(formData.value.factReqAmt || 0);
  const owedAmt = toBig(cstProcessData.value.sumOwedAmt || 0);

  // 只有当选择了关联立项时才校验
  if (cstProcessData.value.id) {
    if (factReqAmt.isGreaterThan(owedAmt)) {
      ElMessage.error(`实际请款金额不能大于剩余金额，请调整请款金额！`);
      return false;
    }
  }

  return true;
};
// 保存/提交前：重新拉取关联立项的累计金额，并回填 processAmt / sumAppyAmt / sumOwedAmt
// 返回值决定是否继续：仅当接口成功且返回了数据才是 true；
// 无关联立项（无 id）或接口失败一律 false，调用方据此中断保存/提交
const getProcessData = (): Promise<boolean> => loadProcessAccum();

// ---- 校验失败后：滚动到第一个错误项并聚焦对应控件 ----
const focusFirstError = (invalidFields?: Record<string, any>) => {
  const firstProp = Object.keys(invalidFields ?? {})[0];
  if (!firstProp) return;
  const formInst = paymentFormRef.value as any;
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

const handleSave = async () => {
  if (submitLoading.value) return;
  if (!paymentFormRef.value) return;
  try {
    // 校验表单
    await paymentFormRef.value.validate();
    if (!cstProcessData.value.id) {
      ElMessage.error("请选择关联立项！");
      return;
    }

    if (!(await validateData())) {
      return;
    }

    submitLoading.value = true;
    const params = buildSaveParams();
    console.log("保存参数", params);
    try {
      const res = await cstPaymentApi.saveCstPayment(params);
      if (res.code === 200 && res.data) {
        paymentData.value.id = res.data;
        cstPaymentId.value = res.data;
        ElMessage.success("保存成功");
        await loadDetail();
      }
    } catch (error) {
    } finally {
      submitLoading.value = false;
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    return;
  }
};

const handleSubmit = async () => {
  if (submitLoading.value) return;
  if (!paymentFormRef.value) return;
  try {
    await paymentFormRef.value.validate();
    if (!cstProcessData.value.id) {
      ElMessage.error("请选择关联立项！");
      return;
    }
    // 获取选中的立项数据对应的金额信息
    const isDataLoaded = await getProcessData();
    if (!isDataLoaded) return;

    if (!(await validateData())) {
      return;
    }

    const params = buildSaveParams();
    console.log("提交参数", params);
    try {
      submitLoading.value = true;
      if (skipOaSubmit.value) {
        const saveRes = await cstPaymentApi.saveCstPayment(params);
        if (saveRes.code === 200 && saveRes.data) {
          paymentData.value.id = saveRes.data;
          cstPaymentId.value = saveRes.data;
          ElMessage.success("保存成功（测试环境不提交OA）");
          await loadDetail();
        }
        return;
      }
      const res = await cstPaymentApi.submitCstPayment(params);
      if (res.code === 200 && res.data) {
        ElMessage.success("提交成功,已发起审批！");
        await openApproval(res.data, { delay: 800, rethrow: true });
        goBack();
      }
    } catch (error) {
    } finally {
      submitLoading.value = false;
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
    return;
  }
};

const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => cstPaymentApi.delCstPayment({ id: cstPaymentId.value }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () => cstPaymentApi.voidCstPayment({ id: cstPaymentId.value, }),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
};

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
  console.log("相关附件上传成功", file);
  annexFileList.value.push(file);
};

const handleBrokFileSuccess = (file: any) => {
  annexBrokFileList.value = [file];
};

const initDictData = async () => {
  await loadDicts();
  dedTypeOptions.value = getDictList(dictMapping.dedType);
};
// 生成编号
const generateCstPayNo = async () => {
  try {
    const res = await commonApi.getBillNo({ bizType: formType.NCON_CST });
    if (res.code === 200) {
      formData.value.bizNo = res.data;
      billData.value.bizNo = res.data;
    }
  } catch (error) {
    console.error("生成单号失败:", error);
  }
};

// 1. 实际请款金额 = 本次请款金额 + 扣款金额汇总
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

/** 是否「来票冲账」 1：来票冲账  0：请款 */
const isOffsetByInvoice = computed(() => formData.value.reqType === 1);

// 悬浮导航卡片（来票冲账时隐藏「款项调整」，仅来票冲账时展示「发票冲账明细」）
const visibleNavCards = computed(() => {
  if (isOffsetByInvoice.value) {
    return NAV_CARDS.filter((item) => item.id !== "card-ded");
  }
  return NAV_CARDS.filter((item) => item.id !== "card-invcSplit");
});

// 监听实际请款金额变化，更新表单字段
watch(
  actualReqAmt,
  (newVal) => {
    // 更新表单字段
    formData.value.factReqAmt = toBig(newVal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invRecAmt = toBig(newVal).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invOweAmt = toBig(oweInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    // 实际请款金额变化，如果只有一条请款明细并且请款类型为请款时，则自动更新付款金额，付款金额=实际请款金额
    if (payWayTable.value.length === 1 && !isOffsetByInvoice.value) {
      payWayTable.value[0].payAmt = newVal;
      payWayTable.value = [...payWayTable.value];
    }
  },
  { immediate: true },
);

// 监听已收发票金额变化，更新欠票金额
watch(
  receivedInvoiceAmt,
  () => {
    formData.value.invRcvdAmt = toBig(receivedInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
    formData.value.invOweAmt = toBig(oweInvoiceAmt.value).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
  },
  { immediate: true },
);

onMounted(async () => {
  await initDictData();
  formData.value.userName = userStore.userInfo?.empName || "";
  formData.value.createDate = dateUtil().format("YYYY-MM-DD");
  formData.value.belongMonth = dateUtil().format("YYYY-MM-DD");
  if (props.mode === "add") {
    initFormData();
    await generateCstPayNo();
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
</style>
<!-- 合同结算 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'合同结算'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving" />

    <div class="form-scroll-area">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="134px" class="adapt-form">
        <BillInfo ref="billInfoRef" v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- 合同信息 -->
        <FormCard id="card-con" icon="📋" title="合同信息" v-model:collapsed="collapsedCards.con">
          <template #header-action>
            <el-button type="primary" plain size="small" :disabled="isReadonly" @click.stop="refreshConSumData">
              刷新
            </el-button>
          </template>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="合同名称" prop="conId" required>
                <PickInput v-model="formData.conName" placeholder="请选择合同" :readonly="isReadonly"
                  v-model:model-value-id="formData.conId" @pick="openMainConDialog" @clear="clearMainCon" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同编号" prop="conSysNo">
                <el-input v-model="formData.conSysNo" placeholder=" " disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同分类" prop="conTypeName">
                <el-input v-model="formData.conTypeName" placeholder=" " style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="供应商名称" prop="supName">
                <el-input v-model="formData.supName" clearable placeholder="" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="签约合同金额" prop="signAmt">
                <el-input-number v-model="formData.signAmt" :min="0" :precision="2" :controls="false" placeholder="合同金额"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="补充合同金额" prop="addAmt">
                <el-input-number v-model="formData.addAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计变更签证" prop="sumChangeAmt">
                <el-input-number v-model="formData.sumChangeAmt" :precision="2" :controls="false" placeholder="0.00"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="预结算合同金额" prop="preSettleAmt">
                <el-input-number v-model="formData.preSettleAmt" placeholder="履约金额" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计产值" prop="sumProdVal">
                <el-input-number v-model="formData.sumProdVal" placeholder="累计产值" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计应付" prop="sumPayAmt">
                <el-input-number v-model="formData.sumPayAmt" placeholder="累计应付" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计请款" prop="sumAppyAmt">
                <el-input-number v-model="formData.sumAppyAmt" :precision="2" :controls="false" style="width: 100%"
                  disabled>
                  <!-- <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="所有生效和在途的请款流程中的计划请款金额之和" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template> -->
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计实付" prop="sumPaidAmt">
                <el-input-number v-model="formData.sumPaidAmt" placeholder="累计实付" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计欠款" prop="sumOwedAmt">
                <el-input-number v-model="formData.sumOwedAmt" placeholder="累计欠款" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- 结算申报信息 -->
        <FormCard id="card-settle" icon="💰" title="结算申报" v-model:collapsed="collapsedCards.settle">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="结算类型" prop="settleType" required>
                <BaseEnumSelect v-model="formData.settleType" :options="settleTypeEnum" clearable placeholder="请选择结算类型"
                  :width="'100%'" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="申报结算金额" prop="applySettleAmt" required>
                <el-input-number v-model="formData.applySettleAmt" placeholder="申报结算金额" :min="0" :precision="2"
                  :controls="false" :disabled="isReadonly" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="结算款计划付款日期" prop="finalPaymentAmtPayDate" label-width="150" required>
                <el-date-picker v-model="formData.finalPaymentAmtPayDate" type="date" placeholder="请选择日期"
                  value-format="YYYY-MM-DD" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="申报说明" prop="applyDesc">
                <el-input v-model="formData.applyDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="请输入申报说明" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="结算申报文件" required>
                <base-upload v-model:file-list="settleApplyFileList" :limit="9" :multiple="false" :showIcon="true"
                  :showTip="true" :unrestricted="true" :accept="''" button-text="选择文件" :disabled="isReadonly"
                  @success="uploadSettleApplySuccess" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- 款项调整 -->
        <FormCard id="card-ded" icon="⚖️" title="款项调整" v-model:collapsed="collapsedCards.ded">
          <vxe-editable-table ref="vxeTableRef" v-model="dedAggregatedTable" :columns="dedColumns" :rowKey="'id'"
            :readonly="true" :pagination="false" :minHeight="'150px'" :maxHeight="'260px'">
          </vxe-editable-table>
          <div class="deduction-summary">
            合计：<span>{{ dedLeaveAmtTotal }}</span>
          </div>
        </FormCard>

        <!-- ============ 成本审核 ============ -->
        <FormCard id="card-cost" icon="💵" title="成本审核" v-model:collapsed="collapsedCards.cost">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="收到资料时间" prop="recvDocDate">
                <el-date-picker v-model="formData.recvDocDate" type="date" placeholder="" value-format="YYYY-MM-DD"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本经办人签字日期" prop="operSignDate" label-width="150px">
                <el-date-picker v-model="formData.operSignDate" type="date" placeholder="" value-format="YYYY-MM-DD"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本负责人签字日期" prop="costSignDate" label-width="150px">
                <el-date-picker v-model="formData.costSignDate" type="date" placeholder="" value-format="YYYY-MM-DD"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本审核金额" prop="costSecondAmt">
                <el-input-number v-model="formData.costSecondAmt" :precision="2" :controls="false" placeholder=""
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本审减金额" prop="costSecondDecAmt">
                <el-input-number v-model="formData.costSecondDecAmt" :precision="2" :controls="false" disabled
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="成本审减金额 = 成本审核金额 - 申报结算金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="成本审核意见" prop="costSignDesc">
                <el-input v-model="formData.costSignDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ============ 审计审核 ============ -->
        <FormCard id="card-audit" icon="🔍" title="审计审核" v-model:collapsed="collapsedCards.audit">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="审计审核金额" prop="auditAmt">
                <el-input-number v-model="formData.auditAmt" :precision="2" :controls="false" placeholder=""
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="审计审减金额" prop="auditDecAmt">
                <el-input-number v-model="formData.auditDecAmt" :precision="2" :controls="false" disabled
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="审计审减金额 = 审计审核金额 - 成本审核金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="审计岗签字日期" prop="auditSecondSignDate">
                <el-date-picker v-model="formData.auditSecondSignDate" type="date" placeholder=""
                  value-format="YYYY-MM-DD" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="审计审核意见" prop="auditSignDesc">
                <el-input v-model="formData.auditSignDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ============ 最终审定 ============ -->
        <FormCard id="card-final" icon="🧮" title="最终审定" v-model:collapsed="collapsedCards.final">
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="最终结算金额" prop="finalSettleAmt">
                <el-input-number v-model="formData.finalSettleAmt" :precision="2" :controls="false" placeholder="请输入"
                  style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="最终结算签字日期" prop="finalSettleSignDate">
                <el-date-picker v-model="formData.finalSettleSignDate" type="date" placeholder=""
                  value-format="YYYY-MM-DD" style="width: 100%" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <!-- 结算额未请款 = 最终结算金额-累计已请款 -->
              <el-form-item label="结算额未请款">
                <el-input-number v-model="unappliedAmt" :precision="2" :controls="false" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <!-- 结算额未付款 = 最终结算金额-累计已付款 -->
              <el-form-item label="结算额未付款">
                <el-input-number v-model="unpaidAmt" :precision="2" :controls="false" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="最终结算说明" prop="settleDesc">
                <el-input v-model="formData.settleDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="最终结算文件" prop="finalSettleFileList">
                <base-upload v-model:file-list="finalSettleFileList" :limit="9" :multiple="false" :showIcon="true"
                  :showTip="false" :unrestricted="true" :accept="''" button-text="选择文件" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
        </FormCard>

        <!-- ============ 应付尾款 ============ -->
        <FormCard id="card-finalPay" icon="💴" title="应付尾款" v-model:collapsed="collapsedCards.finalPay">
          <vxe-editable-table ref="finalPayTableRef" v-model="finalPayTable" :columns="finalPayColumns" :rowKey="'id'"
            :readonly="true" :pagination="false" :show-footer="true" :minHeight="'150px'" :maxHeight="'260px'">
          </vxe-editable-table>
        </FormCard>

        <!-- 成本分摊 -->
        <CostAllocCard v-if="menuStore.hasExactPermission(PERMISSIONS.COST_ALLOC_CON_PROD)" style="margin-top: 15px;"
          :visible="isShowCostAlloc" :allocation-status="cstMData.allocStatus" :warning-status="cstMData.allocWarn"
          :bizType="formType.CON_SETTLE" :bizBillId="billData.id" @selectData="getSelectCostAlloc" />

        <!-- 合同附件 -->
        <FormCard id="card-annex" icon="📎" title="相关附件" v-model:collapsed="collapsedCards.annex">
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="tempFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :unrestricted="true" :accept="''" button-text="选择文件" :disabled="isReadonly"
              @success="handleUploadSuccess" />
          </el-form-item>
        </FormCard>
      </el-form>
    </div>
    <!-- ============ 悬浮定位栏 ============ -->
    <FloatNav :items="visibleNavCards" />
    <!-- 选择合同弹窗 -->
    <choose-contract-dialog ref="contractDialogRef" v-model="mainConDialogVisible" :selectionMode="'single'"
      :projId="formData.projId" :compId="formData.compId" :con-status="[40]" @select="handleMainConSelect" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, useTemplateRef, watch, nextTick } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { commonApi } from "@/api/cost/common-api";
import BaseUpload from "@/components/base/base-upload.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import FormCard from "@/components/base/base-form-card.vue";
import FloatNav from "@/components/base/base-float-nav.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { dateUtil, safeFormatDate } from "@/utils/date-util";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { bigSum, formatThousandWithPlaces, roundBy, toBig } from "@/utils/big-number";
import { useGoBack } from "@/composables/use-go-back";
import { formType } from "@/types/form/form-types";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { useFormLayout } from "@/composables/use-form-layout.ts";
import CostAllocCard from "@/views/cost/cost-allocation/cost-alloc-card.vue";
import ChooseContractDialog from "@/components/business/choose-contract-dialog.vue";
import { PERMISSIONS } from "@/constants/permission";
import { useMenuStore } from "@/stores/menu-store";
import { dictMapping } from "@/utils/dict-mapping";
import { useDict } from "@/composables/use-dict";
import { settleTypeEnum } from "@/constants/contract-manage/enums";
import { paymentAdjustApi } from "@/api/cost/contract-manage/payment-adjust-api";
import { contractSettleApi } from "@/api/cost/contract-manage/contract-settlement-api";
import { normalizeCode } from "@/utils/common";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
import { isNeedCostByConType } from "@/composables/use-contract";
import { buildTree } from "@/utils/tree";
const { openApproval } = useOaApproval();

defineOptions({ name: "contract-settle-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  settleId?: number; // 结算ID
  conId?: number | undefined; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  settleId: undefined,
  conId: undefined,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
  (e: "cancel"): void;
}>();

// ============ 悬浮导航卡片配置 ============
const NAV_CARDS = [
  { id: "card-con", icon: "📋", label: "合同信息" },
  { id: "card-settle", icon: "💰", label: "结算申报" },
  { id: "card-ded", icon: "⚖️", label: "奖罚调整" },
  { id: "card-cost", icon: "💵", label: "成本审核" },
  { id: "card-audit", icon: "🔍", label: "审计审核" },
  { id: "card-final", icon: "🧮", label: "最终审定" },
  { id: "card-finalPay", icon: "💴", label: "应付尾款" },
  { id: "card-annex", icon: "📎", label: "相关附件" },
];
const { collapsedCards } = useFormLayout(NAV_CARDS);
const visibleNavCards = NAV_CARDS;

const router = useRouter();
const menuStore = useMenuStore();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const { goBack } = useGoBack();

const mode = ref<"add" | "edit" | "detail">(props.mode);

const settleId = ref(props.settleId);
const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});
// 合同分类是否允许成本分摊（选中节点 isNeedCost === true）
const isNeedCostAlloc = computed(() =>
  isNeedCostByConType(conTypeOptions, formData.value.conTypeId),
);
// 是否显示成本分摊
const isShowCostAlloc = computed(() => !isAdd.value && isAllSettle.value && isNeedCostAlloc.value);

const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: '',
  flowId: null,
  conId: null,
  createName: "",
  createDate: "",
});
const flowBaseData = ref(null);
const flowListData = ref({
  bizItemCode: "",
  wfFlowId: null,
  wfStatus: 0,
  wfTitle: "",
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

const initFormData = () => ({
  id: undefined,
  status: 0,
  conBillId: undefined,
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
  // 合同信息
  conId: undefined, // 合同ID
  conName: "", // 合同名称
  conSysNo: "", // 合同系统编号
  supId: undefined, // 供应商ID
  supName: "", // 供应商名称
  conTypeId: undefined, // 合同类型ID
  conTypeName: "", // 合同类型
  signAmt: 0, // 签约合同金额
  addAmt: 0, // 补充合同金额
  preSettleAmt: 0, // 预结算合同金额
  sumChangeAmt: 0, // 累计变更签证
  sumProdVal: 0, // 累计产值
  sumPayAmt: 0, // 累计应付
  sumAppyAmt: 0, // 累计请款
  sumPaidAmt: 0, // 累计实付
  sumOwedAmt: 0, // 累计欠款
  // 结算申报信息
  settleType: undefined,        // 结算类型
  applySettleAmt: 0,            // 申报结算金额
  finalPaymentAmtPayDate: "",        // 结算款计划付款日期
  applyDesc: "",        // 申报说明
  // 成本审核
  recvDocDate: "", // 收到资料时间
  operSignDate: "", // 成本经办人签字日期
  costSignDate: "", // 成本负责人签字日期
  costSecondAmt: 0, // 成本审核金额
  costSecondDecAmt: 0, // 成本审减金额
  costSignDesc: "", // 成本审核说明
  // 审计审核
  auditAmt: 0, // 审计审核金额
  auditDecAmt: 0, // 审计审减金额
  auditSecondSignDate: "", // 审计岗签字日期
  auditSignDesc: "", // 审计审核说明
  // 最终审定
  finalSettleAmt: 0, // 最终结算金额
  finalSettleSignDate: "", // 最终结算签字日期
  settleDesc: "", // 最终结算说明

});
// 合同分类
const conTypeOptions = ref([]);
// 表单数据
const formData = ref(initFormData());
// 结算申报文件列表
const settleApplyFileList = ref([]);
// 最终结算文件列表
const finalSettleFileList = ref([]);
// 相关附件列表
const tempFileList = ref([]);

const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const mainConDialogVisible = ref(false);
const billInfoRef = ref();

// 是否是全部结算，全部结算才显示成本分摊
const isAllSettle = computed(() => {
  return formData.value.settleType === 1
})

// 从分类树反查 targetId 所属顶级节点的 code
const getRootCodeOf = (targetId: any): string | undefined => {
  if (targetId == null) return undefined;
  const list: any[] = conTypeOptions.value ?? [];
  // ✅ 先找到当前节点（支持深层查找）
  const findNodeById = (nodes: any[], id: any): any => {
    for (const node of nodes) {
      if (String(node.id) === String(id)) return node;
      if (node.children?.length) {
        const found = findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return undefined;
  };

  // ✅ 从当前节点向上查找顶级节点
  const findTopLevelNode = (startNode: any): any => {
    let current = startNode;

    // 递归向上查找，直到找到顶级节点（parentId为0或null）
    while (current) {
      // 判断是否为顶级节点
      if (current.pid === 0 || current.pid === null || current.pid === undefined) {
        return current;
      }

      // 继续向上查找父节点
      current = findNodeById(list, current.pid);
    }

    return startNode; // 如果没找到顶级节点，返回自身
  };

  let cur = findNodeById(list, targetId);
  const topLevelNode = cur ? findTopLevelNode(cur) : undefined;
  return topLevelNode?.conTypeCode; // 到顶了，取 code
};
const JIAN_AN_CODE = "2";
const isJianAn = computed(() => {
  if (!formData.value.conTypeId) {
    return false;
  }
  const id = formData.value.conTypeId;
  if (id == null) return false;
  const code = getRootCodeOf(id);
  return code != null && normalizeCode(code) === normalizeCode(JIAN_AN_CODE);
});
// 数据字典
const { getDictList, loadDicts } = useDict(
  [dictMapping.paymentType, dictMapping.dedType],
);
// 款项类型
const paymentTypeOptions = computed(() => getDictList(dictMapping.paymentType));
// 调整类型
const dedTypeOptions = computed(() => getDictList(dictMapping.dedType));
// 结算额未请款 = 最终结算金额 - 累计请款
const unappliedAmt = computed(
  () =>
    roundBy(
      toBig(formData.value.finalSettleAmt || 0).minus(toBig(formData.value.sumAppyAmt || 0)),
      2,
    ) + 0, // +0 消除 -0
);

// 结算额未付款 = 最终结算金额 - 累计实付
const unpaidAmt = computed(
  () =>
    roundBy(
      toBig(formData.value.finalSettleAmt || 0).minus(toBig(formData.value.sumPaidAmt || 0)),
      2,
    ) + 0,
);

// 全量款项调整表格
const dedSourceTable = ref([]);
const dedAggregatedTable = ref([]);
// 合计：累计 dedLeaveAmt（支持正负数相加）
const dedLeaveAmtTotal = computed(() =>
  formatThousandWithPlaces(bigSum((dedSourceTable.value || []).map((r) => r.dedLeaveAmt || 0))),
);
const dedColumns = [
  {
    prop: "dedTypeId", label: "调整类型", minWidth: 120,
    formatter: (val) => {
      const targetData = dedTypeOptions.value.find((r) => r.id == val);
      return targetData?.dicLabel || "";
    }
  },
  { prop: "dedAmt", label: "应调整金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "dedAlreadyAmt", label: "已兑现金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "dedLeaveAmt", label: "未兑现金额", minWidth: 120, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "totalNum", label: "涉及调整单数量", minWidth: 120 },
]

// 应付尾款表格
const finalPayTable = ref([]);
const finalPayColumns = [
  { type: "index", label: "序号", width: 60 },
  {
    prop: "payTypeId", label: "款项类型", minWidth: 120,
    formatter: (val) => {
      const tagetData = paymentTypeOptions.value.find((r) => r.id == val);
      return tagetData?.dicLabel || "";
    }
  },
  { prop: "costPayAmt", label: "应付金额", minWidth: 120, showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },
  { prop: "payDate", label: "计划付款日期", minWidth: 120, formatter: (val) => safeFormatDate(val) },
  { prop: "applyDesc", label: "备注", minWidth: 200 },
];

// 表单校验规则
const formRules: FormRules = {
  bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
  segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
  projId: [{ required: true, message: "请选择项目", trigger: "change" }],
  compId: [{ required: true, message: "请选择公司", trigger: "change" }],
  conId: [{ required: true, message: "请选择合同", trigger: "change" }],
  settleType: [{ required: true, message: "请选择结算类型", trigger: "change" }],
  applySettleAmt: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (value === undefined || value === null || value === "") {
          callback(new Error("请输入申报结算金额"));
        } else if (typeof value !== "number" || Number.isNaN(value)) {
          callback(new Error("申报结算金额必须为数字"));
        } else if (value < 0) {
          callback(new Error("申报结算金额不能小于 0"));
        } else {
          callback();
        }
      },
      trigger: ["blur", "change"],
    },
  ],
  finalPaymentAmtPayDate: [{ required: true, message: "请选择日期", trigger: "change" }],
};

// 生成单据编号
const createBillNo = async () => {
  try {
    const conRes = await commonApi.getBillNo({ bizType: formType.CON_SETTLE });
    if (conRes.code === 200) {
      billData.value.bizNo = conRes.data;
    }
  } catch (error) {
    console.error("生成编号失败:", error);
  }
};
// 清空主合同信息
const clearMainCon = () => {
  formData.value.conName = undefined;
  formData.value.conId = undefined;
  formData.value.conSysNo = undefined;
  formData.value.supId = undefined;
  formData.value.supName = undefined;
  formData.value.conTypeId = undefined;
  formData.value.conTypeName = undefined;
  formData.value.signAmt = 0;
  formData.value.addAmt = 0;
  formData.value.preSettleAmt = 0;
  formData.value.sumChangeAmt = 0;
  formData.value.sumProdVal = 0;
  formData.value.sumPayAmt = 0;
  formData.value.sumAppyAmt = 0;
  formData.value.sumPaidAmt = 0;
  formData.value.sumOwedAmt = 0;
  // 清除款项调整信息
  dedSourceTable.value = [];
  dedAggregatedTable.value = [];
}
const getSelectCostAlloc = (data: any) => {
  console.log("选中的成本分摊数据:", data);
  cstMData.value.allocAmt = data.allocAmt;
  cstMData.value.allocExclAmt = data.allocExclAmt;
  cstMData.value.allocStatus = data.allocStatus;
  cstMData.value.allocWarn = data.allocWarn;
  cstMData.value.allocDs = data?.allocDs || [];
};
// 选择项目
const changeProject = async (value: number) => {
  console.log("选择项目", value);
  clearMainCon();
};
// 切换公司 -> 清空合同
const handleCompChange = () => {
  clearMainCon();
};
// 附件上传成功
const uploadSettleApplySuccess = (file: any) => {
  settleApplyFileList.value.push(file);
}
const handleUploadSuccess = (file: any) => {
  tempFileList.value.push(file);
};
const openMainConDialog = () => {
  if (!userStore.isSuperAdmin && isDetail.value) return;
  if (!formData.value.projId) {
    ElMessage.warning(`请先选择项目！`);
    return;
  }
  mainConDialogVisible.value = true;
};
const handleMainConSelect = async (data) => {
  console.log("选择合同", data);
  if (data && data.length > 0) {
    let newData = data || [];
    await getConMainData(newData[0].id, false); // 获取合同信息，只回填合同信息，不回填项目信息
    await getConTotal(newData[0].id);
    await getConDedData(newData[0].id);
  }
};
const refreshConSumData = async () => {
  if (!formData.value.conId) return;
  await getConMainData(formData.value.conId, false); // 获取合同信息，只回填合同信息，不回填项目信息
  await getConTotal(formData.value.conId);
}
// 获取主合同信息
const getConMainData = async (inConId, isSelect = false) => {
  if (!inConId) return;
  // if (inConId === formData.value.conId) return;
  try {
    const res = await contractLedgerApi.getContractLedgerById({
      id: inConId,
    });
    if (res.code === 200 && res.data) {
      const { conMain } = res.data;
      if (isSelect) {
        if (formData.value.projId != conMain.projId) {
          await billInfoRef.value?.handleProjectChange(conMain.projId)
        }
        formData.value.projId = conMain.projId;
        formData.value.projName = conMain.projName || "";
        formData.value.segId = conMain.segId;
        formData.value.segName = conMain.segName;
        formData.value.compId = conMain.companyId;
        formData.value.compName = conMain.companyName || "";
      }

      formData.value.conName = conMain.conName;
      formData.value.conId = conMain.id;
      formData.value.conSysNo = conMain.conSysNo;
      formData.value.signAmt = conMain.signAmt;
      formData.value.supId = conMain.supId;
      formData.value.supName = conMain.supName;
      formData.value.conTypeId = conMain.conTypeId;
      formData.value.conTypeName = conMain.conTypeName;
    }
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }
};

// 查询合同累计数据
const getConTotal = async (inputConId) => {
  if (!inputConId) return;
  try {
    // 0=产值,1=应付,2=请款,3=已付,4=欠款,5=扣款,6=已扣,7=变更,8=签证,9=解锁应付,10=补充合同
    formData.value.addAmt = 0; // 补充合同金额
    formData.value.sumChangeAmt = 0; // 累计变更签证
    formData.value.sumProdVal = 0; // 累计产值
    formData.value.sumPayAmt = 0; // 累计应付
    formData.value.sumAppyAmt = 0; // 累计请款
    formData.value.sumPaidAmt = 0; // 累计实付
    formData.value.sumOwedAmt = 0; // 累计欠款

    // 类型与 formData 字段的映射，用于统一累加
    const typeToFieldMap: Record<number, keyof typeof formData.value> = {
      0: 'sumProdVal',    // 产值
      1: 'sumPayAmt',     // 应付
      2: 'sumAppyAmt',    // 请款
      3: 'sumPaidAmt',    // 已付
      4: 'sumOwedAmt',    // 欠款
      7: 'sumChangeAmt',  // 变更
      8: 'sumChangeAmt',  // 签证（与变更累加到同一字段）
      10: 'addAmt',       // 补充合同
    };

    const res = await cumulativeDataApi.getAccumData({
      conId: inputConId,
      typeList: [0, 1, 2, 3, 4, 7, 8, 10],
      excludeBillIds: billData.value.id ? [billData.value.id] : [], // 编辑时需要排除自身单据
    });
    if (res.code === 200 && res.data) {
      const list = res.data || [];
      list.forEach((item) => {
        const field: any = typeToFieldMap[item.type];
        if (!field) return; // 忽略未映射的类型

        // 归档金额 + 在途金额
        const total = toBig(item.archAmt || 0).plus(toBig(item.inTransAmt || 0));
        // 累加到对应字段
        formData.value[field] = toBig(formData.value[field]).plus(total).toNumber();
      });
    }
  } catch (error) {
    console.error("查询合同累计数据失败:", error);
  }

  // 取预结算金额
  try {
    const res = await cumulativeDataApi.getSettleData({
      conId: inputConId,
      typeList: [0, 1],
    });
    if (res.code === 200 && res.data) {
      const stMap = new Map();
      res.data.forEach((item) => {
        stMap.set(item.type, item.archAmt || 0);
      });
      const [preSettleAmt, settledAmt] = [0, 1].map((type) => stMap.get(type) || 0);
      if ((settledAmt || 0) > 0) {
        formData.value.preSettleAmt = settledAmt;
      } else {
        formData.value.preSettleAmt = preSettleAmt;
      }
    }
  } catch (error) {
    console.error("获取合同结算信息失败:", error);
  }
};

// 查询合同下的款项调整
const getConDedData = async (inputConId) => {
  if (!inputConId) return;
  try {
    const params = {
      statusList: [40],
      conId: inputConId,
    }
    const res = await paymentAdjustApi.getDedList(params);
    if (res.code === 200) {
      const list = res.data || [];
      // 这里保存全量数据，用于后续计算
      dedSourceTable.value = list.map((item) => {
        return {
          id: undefined,
          conBillId: undefined,
          dedId: undefined, // 扣款事项ID
          dedName: "", // 扣款事项
          dedAmt: item.dedAmt || 0, // 应调整金额
          dedTypeId: item.dedTypeId, // 调整类型ID
          dedAlreadyAmt: item.dedUsedAmt || 0, // 已兑现金额
          dedLeaveAmt: item.dedLeaveAmt || 0, // 未兑现金额
        }
      })
      // 汇总数据
      dedAggregatedTable.value = aggregateDedTable();
    }
  } catch (error) {
    console.error("查询合同下的款项调整失败:", error);
  }
}
/**
 * 按 dedTypeId 汇总款项调整数据
 */
const aggregateDedTable = () => {
  const groupMap = new Map<any, any>();
  (dedSourceTable.value || []).forEach((item) => {
    const key = item.dedTypeId;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        dedTypeId: item.dedTypeId,
        dedAmtList: [],
        dedAlreadyAmtList: [],
        dedLeaveAmtList: [],
        totalNum: 0,
      });
    }
    const g = groupMap.get(key);
    g.dedAmtList.push(item.dedAmt);
    g.dedAlreadyAmtList.push(item.dedAlreadyAmt);
    g.dedLeaveAmtList.push(item.dedLeaveAmt);
    g.totalNum += 1;
  });
  return Array.from(groupMap.values()).map((g) => ({
    dedTypeId: g.dedTypeId,
    dedAmt: roundBy(bigSum(g.dedAmtList), 2),
    dedAlreadyAmt: roundBy(bigSum(g.dedAlreadyAmtList), 2),
    dedLeaveAmt: roundBy(bigSum(g.dedLeaveAmtList), 2),
    totalNum: g.totalNum,
  }));
}
// 加载详情（编辑/详情模式）
const loadDetail = async () => {
  if (!settleId.value) return;
  try {
    const res = await contractSettleApi.getSettleById({ id: settleId.value, isWithFlow: true, });
    if (res.code === 200 && res.data) {
      const { bill = {}, flowBase = {}, settle = {}, annexList, flowList = {}, settleDeds, prodVals, cstM, annexApplyList, annexFinalList } = res.data;
      billData.value = { ...billData.value, ...bill };
      flowListData.value = { ...flowListData.value, ...flowList };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      cstMData.value = { ...cstMData.value, ...cstM };
      if (bill.conId) {
        await getConMainData(bill.conId, false);
        await getConTotal(bill.conId);
      }
      // 填充表单数据
      formData.value = {
        ...formData.value,
        id: settle.id,
        status: settle.status,
        conBillId: settle.conBillId,
        bizTitle: bill.bizTitle,
        segId: flowBase.segId,
        segName: flowBase.segName,
        segNo: flowBase.segNo,
        deptName: flowBase.deptName,
        mguName: flowBase.mguName,
        projId: flowBase.projId,
        projName: flowBase.projName,
        compId: flowBase.compId,
        compName: flowBase.compName,
        userName: flowBase.userName,
        createDate: settle.createDate,
        conId: bill.conId,
        // 合同
        signAmt: settle.signAmt ?? 0,
        addAmt: settle.addAmt ?? 0,
        sumChangeAmt: settle.sumChangeAmt ?? 0,
        preSettleAmt: settle.preSettleAmt ?? 0,
        sumProdVal: settle.sumProdVal ?? 0,
        sumPayAmt: settle.sumPayAmt ?? 0,
        sumAppyAmt: settle.sumAppyAmt ?? 0,
        sumPaidAmt: settle.sumPaidAmt ?? 0,
        sumOwedAmt: settle.sumOwedAmt ?? 0,
        // 结算申报
        settleType: settle.settleType,
        applySettleAmt: settle.applySettleAmt ?? 0,
        finalPaymentAmtPayDate: settle.finalPaymentAmtPayDate,
        applyDesc: settle.applyDesc ?? "",
        // 成本审核
        recvDocDate: settle.recvDocDate,
        operSignDate: settle.operSignDate,
        costSignDate: settle.costSignDate,
        costSecondAmt: settle.costSecondAmt ?? 0,
        costSecondDecAmt: settle.costSecondDecAmt ?? 0,
        costSignDesc: settle.costSignDesc ?? "",
        // 审计审核
        auditAmt: settle.auditAmt ?? 0,
        auditDecAmt: settle.auditDecAmt ?? 0,
        auditSecondSignDate: settle.auditSecondSignDate,
        auditSignDesc: settle.auditSignDesc ?? "",
        // 最终审定
        finalSettleAmt: settle.finalSettleAmt ?? 0,
        finalSettleSignDate: settle.finalSettleSignDate,
        settleDesc: settle.settleDesc ?? "",
      };
      // 款项调整数据
      dedSourceTable.value = settleDeds || [];
      // dedAggregatedTable.value = settleDeds || [];
      // 汇总数据
      dedAggregatedTable.value = aggregateDedTable();
      // 应付尾款列表
      finalPayTable.value = prodVals || [];
      // 结算申报文件
      settleApplyFileList.value = annexApplyList || [];
      // 最终审定文件
      finalSettleFileList.value = annexFinalList || [];
      // 结算相关文件
      tempFileList.value = annexList || [];
    }
  } catch (error) { }
};
// 校验失败后：滚动到第一个错误项并聚焦对应控件
const scrollToField = (el: HTMLElement) => {
  const scrollContainer = el.closest(".form-scroll-area") as HTMLElement | null;
  if (scrollContainer) {
    const containerRect = scrollContainer.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetTop =
      scrollContainer.scrollTop + (elRect.top - containerRect.top) - 16;
    scrollContainer.scrollTo({ top: targetTop, behavior: "smooth" });
  } else {
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  nextTick(() => {
    const focusable = el.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, .el-select__wrapper, .el-date-editor input, [tabindex]',
    );
    focusable?.focus({ preventScroll: true });
  });
};

const focusFirstError = (invalidFields?: Record<string, any>) => {
  const invalidProps = Object.keys(invalidFields ?? {});
  if (!invalidProps.length) return;
  const formInst = formRef.value as any;
  const field = formInst?.fields?.find((f: any) => invalidProps.includes(f.prop));
  const el = field?.$el as HTMLElement | undefined;
  if (!el) return;

  const card = el.closest("[id^='card-']") as HTMLElement | null;
  const cardKey = card?.id?.replace("card-", "");
  if (cardKey && (collapsedCards as any)[cardKey]) {
    (collapsedCards as any)[cardKey] = false;
    setTimeout(() => scrollToField(el), 300);
  } else {
    scrollToField(el);
  }
};
// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_SETTLE,
  billData,
  formData,
  isAdd,
  onSuccess: loadDetail,
});

// 构建参数
const buildParams = () => {
  let params: any = {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizNo: billData.value.bizNo || undefined,
      bizTitle: formData.value.bizTitle,
      bizItemCode: formType.CON_SETTLE,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      conId: formData.value.conId,
    },
    settle: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      status: formData.value.status,
      signAmt: formData.value.signAmt, // 合同金额
      addAmt: formData.value.addAmt, // 补充合同金额
      sumChangeAmt: formData.value.sumChangeAmt, // 累计变更签证
      preSettleAmt: formData.value.preSettleAmt, // 预结算金额
      sumProdVal: formData.value.sumProdVal, // 累计产值
      sumPayAmt: formData.value.sumPayAmt, // 累计应付
      sumAppyAmt: formData.value.sumAppyAmt, // 累计请款
      sumPaidAmt: formData.value.sumPaidAmt, // 累计实付
      sumOwedAmt: formData.value.sumOwedAmt, // 累计欠款
      // 结算申报信息
      settleType: formData.value.settleType, // 结算类型
      applySettleAmt: formData.value.applySettleAmt, // 申报结算金额
      finalPaymentAmtPayDate: formData.value.finalPaymentAmtPayDate, // 结算款计划付款日期
      applyDesc: formData.value.applyDesc, // 申报结算说明
      // 成本审核信息
      recvDocDate: formData.value.recvDocDate, // 收到资料时间
      operSignDate: formData.value.operSignDate, // 成本经办人签字日期
      costSignDate: formData.value.costSignDate, // 成本负责人签字日期
      costSecondAmt: formData.value.costSecondAmt, // 成本审核金额
      costSecondDecAmt: formData.value.costSecondDecAmt, // 成本审减金额
      costSignDesc: formData.value.costSignDesc, // 成本审核说明
      // 审计信息
      auditAmt: formData.value.auditAmt, // 审计金额
      auditDecAmt: formData.value.auditDecAmt, // 审计减金额
      auditSecondSignDate: formData.value.auditSecondSignDate, // 审计岗签字日期
      auditSignDesc: formData.value.auditSignDesc, // 审计说明
      // 最终审定
      finalSettleAmt: formData.value.finalSettleAmt, // 最终审定金额
      finalSettleSignDate: formData.value.finalSettleSignDate, // 最终审定签字日期
      settleDesc: formData.value.settleDesc, // 最终审定说明
    },
    settleDeds: dedSourceTable.value || [], // 款项调整
    prodVals: finalPayTable.value || [], // 应付尾款
    annexApplyList: settleApplyFileList.value || [], // 结算申报文件列表
    annexFinalList: finalSettleFileList.value || [], // 结算最终文件列表
    annexList: tempFileList.value || [], // 附件列表
    cstM: null, // 成本分摊
  }
  // 成本分摊
  if (isShowCostAlloc.value && cstMData.value?.allocDs && cstMData.value.allocDs?.length > 0) {
    params.cstM = {
      ...cstMData.value,
      projId: formData.value.projId,
      bizType: formType.CON_SETTLE,
    };
  }
  return params;
}

// 保存
const handleSave = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  // 校验表单
  try {
    await formRef.value.validate();
    if (settleApplyFileList.value?.length === 0) {
      ElMessage.error("请上传结算申报文件");
      return;
    }
    submitLoading.value = true;
    const params = buildParams();
    const res = await contractSettleApi.saveSettle(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      settleId.value = res.data;
      ElMessage.success("保存成功");
      await loadDetail();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
}
// 提交
const handleSubmit = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  // 校验表单
  try {
    await formRef.value.validate();
    if (settleApplyFileList.value?.length === 0) {
      ElMessage.error("请上传结算申报文件");
      return;
    }
    await getConMainData(formData.value.conId, true);
    await getConTotal(formData.value.conId);
    submitLoading.value = true;
    const params = buildParams();
    if (skipOaSubmit.value) {
      const saveRes = await contractSettleApi.saveSettle(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        settleId.value = saveRes.data;
        ElMessage.success("保存成功（测试环境不提交OA）");
        await loadDetail();
      }
      return;
    }
    const res = await contractSettleApi.submitSettle(params);
    if (res.code === 200) {
      ElMessage.success("提交成功,已发起审批！");
      await openApproval(res.data, { delay: 800, rethrow: true });
      goBack();
    }
  } catch (error) {
    focusFirstError(error as Record<string, any>);
  } finally {
    submitLoading.value = false;
  }
};
const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => contractSettleApi.delSettle(settleId.value),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
}
const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () => contractSettleApi.voidSettle(settleId.value),
    onSuccess: () => {
      goBack();
    },
    onException: (error) => console.error("删除失败:", error),
  });
}
const handleViewProcess = async () => {
  if (!flowListData.value?.wfFlowId) {
    ElMessage.warning("暂无流程信息");
    return;
  }
  await openApproval(flowListData.value.wfFlowId, {
    errorLabel: "查看流程失败",
  });
}
// 获取合同分类列表
const getConTypeList = async () => {
  try {
    const res = await conTypeApi.getConTypeList({ segIdList: [] });
    if (res.code === 200) {
      const list = res.data || [];
      conTypeOptions.value = buildTree(list);
    }
  } catch (error) {
    console.error("获取合同分类失败:", error);
  }
};

const initData = async () => {
  await loadDicts(); // 加载字典
  await getConTypeList(); // 加载合同分类
  if (isAdd.value) {
    formData.value.userName = userStore.userInfo?.empName || "";
    formData.value.createDate = dateUtil().format("YYYY-MM-DD");
    await createBillNo();
    if (props.conId) {
      // 从合同入口进入：回填项目、公司、合同全部信息
      await getConMainData(props.conId, true);
      await getConTotal(props.conId);
      await getConDedData(props.conId);
    }
  } else {
    if (settleId.value) {
      await loadDetail();
    }
  }
};

onMounted(() => {
  initData();
});
</script>

<style scoped lang="scss">
@use "mixins" as *;

.basic-form-content {
  height: 100%;
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
}

.form-scroll-area {
  @include form-scroll-area;
  padding: 15px 15px;
}

.adapt-form {
  width: 100%;
  margin: 0 auto;

  .item-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 15px 15px;
    margin-bottom: 10px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    transition:
      box-shadow 0.3s ease,
      transform 0.2s ease;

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

.paytype-name {
  display: inline-block;
  line-height: 32px;
  color: #303133;
  font-weight: 500;
}

.deduction-summary {
  margin-top: 4px;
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
</style>
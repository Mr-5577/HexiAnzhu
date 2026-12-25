<!-- 工程核价 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'工程核价审批'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving" />

    <div class="form-scroll-area">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px" class="adapt-form">
        <BillInfo ref="billInfoRef" v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" @compChange="handleCompChange" />

        <!-- 合同信息 -->
        <div class="item-card">
          <div class="section-title">
            合同信息
            <el-button type="primary" plain size="small" :disabled="isReadonly" @click.stop="updateConData">
              刷新
            </el-button>
          </div>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="合同名称" prop="conId" required>
                <PickInput v-model="formData.conName" placeholder="请选择合同" :readonly="isReadonly"
                  v-model:model-value-id="formData.conId" @pick="openMainConDialog" @clear="clearMainCon" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同编号" prop="conSysNo">
                <el-input v-model="formData.conSysNo" placeholder="" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同金额" prop="signAmt">
                <el-input-number v-model="formData.signAmt" :min="0" :precision="2" :controls="false" placeholder="合同金额"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="供应商名称" prop="supName">
                <el-input v-model="formData.supName" clearable placeholder="" disabled />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="计价方式" prop="priceType">
                <BaseEnumSelect v-model="formData.priceType" :options="PriceTypeEnum" :width="'100%'" :disabled="true"
                  placeholder="" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="合同分类" prop="conTypeName">
                <el-input v-model="formData.conTypeName" placeholder="" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 申报内容 -->
        <div class="item-card">
          <div class="section-title">申报内容</div>
          <el-row :gutter="24">
            <el-col :span="24">
              <el-form-item label="申报事项说明" prop="applyDesc">
                <el-input v-model="formData.applyDesc" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="请输入申报事项说明" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="申报金额" prop="applyAmt" required>
                <el-input-number v-model="formData.applyAmt" :precision="2" :controls="false" placeholder="请输入申报金额"
                  :disabled="isReadonly" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 成本审核 -->
        <div class="item-card">
          <div class="section-title">成本审核</div>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本审核金额" prop="costingReviewAmt" required>
                <el-input-number v-model="formData.costingReviewAmt" :min="0" :precision="2" :controls="false"
                  placeholder="" disabled style="width: 100%">
                </el-input-number>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="成本审减金额" prop="costingCutAmt" required>
                <el-input-number v-model="formData.costingCutAmt" :precision="2" :controls="false" placeholder=""
                  disabled style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="成本审减金额 = 成本审核金额 - 申报金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :span="24">
              <el-form-item label="成本审核意见" prop="costingOpinion">
                <el-input v-model="formData.costingOpinion" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 审计审核 -->
        <div class="item-card">
          <div class="section-title">审计审核</div>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="审计审核金额" prop="auditReviewAmt" required>
                <el-input-number v-model="formData.auditReviewAmt" :precision="2" :controls="false"
                  placeholder="请输入审计审核金额" disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="审计审减金额" prop="auditCutAmt" required>
                <el-input-number v-model="formData.auditCutAmt" :precision="2" :controls="false" placeholder="" disabled
                  style="width: 100%">
                  <template #suffix>
                    <span style="pointer-events: auto; cursor: help;">
                      <el-tooltip effect="dark" content="审计审核金额 = 审计审核金额 - 成本审核金额" placement="top">
                        <el-icon style="color: #909399;">
                          <QuestionFilled />
                        </el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                </el-input-number>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :span="24">
              <el-form-item label="审计审核意见" prop="auditOpinion">
                <el-input v-model="formData.auditOpinion" type="textarea" :rows="3" maxlength="500" show-word-limit
                  placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 合同附件 -->
        <div class="item-card">
          <div class="section-title">相关附件</div>
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="tempFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :unrestricted="true" :accept="''" button-text="选择文件" size="default" :disabled="isReadonly"
              @success="handleUploadSuccess" />
          </el-form-item>
        </div>
      </el-form>
    </div>

    <!-- 选择合同弹窗 -->
    <choose-contract-dialog ref="contractDialogRef" v-model="mainConDialogVisible" :selectionMode="'single'"
      :projId="formData.projId" :compId="formData.compId" @select="handleMainConSelect" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, useTemplateRef } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { engineeringPriceApi } from "@/api/cost/contract-manage/engineering-price-api";
import BaseUpload from "@/components/base/base-upload.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { dateUtil } from "@/utils/date-util";
import { PriceTypeEnum } from "@/constants/contract-manage/enums";
import { commonApi } from "@/api/cost/common-api";
import { formType } from "@/types/form/form-types";
import { useGoBack } from "@/composables/use-go-back";
import { toBig } from "@/utils/big-number";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

defineOptions({ name: "engineering-price-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  auditPriceId?: number; // 工程核价ID
  conId?: number | null; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  auditPriceId: undefined,
  conId: null,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
  (e: "cancel"): void;
}>();

const router = useRouter();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const { goBack } = useGoBack();

const mode = ref<"add" | "edit" | "detail">(props.mode);
const auditPriceId = ref<number | undefined>(props.auditPriceId);

const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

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

// 初始化表单数据
const initFormData = () => ({
  id: null as number | null,
  status: 0,
  conBillId: null,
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
  // 合同信息字段
  conId: "", // 合同ID
  conName: "", // 合同名称
  conSysNo: "", // 合同系统编号
  signAmt: 0, // 合同金额
  supId: "", // 供应商ID
  supName: "", // 供应商名称
  priceType: "", // 计价方式
  conTypeId: "", // 合同分类ID
  conTypeName: "", // 合同分类名称
  // 申报内容字段
  applyAmt: 0, // 申报金额
  applyDesc: "", // 申报事项说明
  costingReviewAmt: 0, // 成本审核金额
  costingCutAmt: 0, // 成本审减金额
  costingOpinion: "", // 成本审核意见
  auditReviewAmt: 0,  // 审计审核金额
  auditCutAmt: 0, // 审计审减金额
  auditOpinion: "", // 审计审核意见
});

const formData = ref(initFormData());
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const tempFileList = ref([]);
const mainConDialogVisible = ref(false);
const billInfoRef = ref();

// 表单校验规则
const formRules: FormRules = {
  bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
  segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
  projId: [{ required: true, message: "请选择项目", trigger: "change" }],
  compId: [{ required: true, message: "请选择公司", trigger: "change" }],
  conId: [{ required: true, message: "请选择合同", trigger: "change" }],
  applyDesc: [{ required: true, message: "请输入申报事项说明", trigger: "change" }],
  applyAmt: [
    { required: true, message: "请输入申报金额", trigger: "change" },
    {
      validator: (_rule: any, value: any, callback: any) => {
        // 空值交由 required 规则提示，这里只校验已填写的值
        if (value === null || value === undefined || value === "") {
          callback();
          return;
        }
        const amt = toBig(value);
        // 非法值兜底
        if (amt.isNaN() || !amt.isFinite()) {
          callback(new Error("申报金额格式不正确"));
          return;
        }
        // 不能为 0，允许正数与负数（负数表示冲减）
        if (amt.eq(0)) {
          callback(new Error("申报金额不能为0"));
          return;
        }
        // 不能大于合同金额（负数冲减不受此限制；合同金额 > 0 时才校验，避免未选合同时误拦）
        const signAmt = toBig(formData.value.signAmt || 0);
        if (signAmt.gt(0) && amt.gt(signAmt)) {
          callback(new Error("申报金额不能大于合同金额"));
          return;
        }
        callback();
      },
      trigger: "change",
    },
  ],
};
// 清空主合同信息
const clearMainCon = () => {
  formData.value.conName = undefined;
  formData.value.conId = undefined;
  formData.value.conSysNo = undefined;
  formData.value.signAmt = undefined;
  formData.value.supId = undefined;
  formData.value.supName = undefined;
  formData.value.conTypeId = undefined;
  formData.value.conTypeName = undefined;
  formData.value.priceType = undefined;

  // 合同被清空后重新校验申报金额
  if (formData.value.applyAmt) {
    formRef.value?.validateField("applyAmt").catch(() => { });
  }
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
const handleMainConSelect = (data) => {
  console.log("选择合同", data);
  if (data && data.length > 0) {
    let newData = data || [];
    getConMainData(newData[0].id, false); // 获取合同信息，只回填合同信息，不回填项目信息
  }
};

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
      formData.value.priceType = conMain.priceType;

      // 合同金额变化后，重新校验申报金额
      if (formData.value.applyAmt) {
        formRef.value?.validateField("applyAmt").catch(() => { });
      }
    }
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }
};
const updateConData = () => {
  if (!formData.value.conId) return;
  getConMainData(formData.value.conId, false);
}
// 加载详情（编辑/详情模式）
const loadDetail = async () => {
  if (!auditPriceId.value) return;
  try {
    const res = await engineeringPriceApi.getAuditPriceDetail({ id: auditPriceId.value, isWithFlow: true, });
    if (res.code === 200 && res.data) {
      const { bill, flowBase, auditPrice, annexList, flowList } = res.data;
      billData.value = { ...billData.value, ...bill };
      flowListData.value = { ...flowListData.value, ...flowList };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      if (bill.conId) {
        await getConMainData(bill.conId, false);
      }
      // 填充表单数据
      formData.value = {
        ...formData.value,
        id: auditPrice.id,
        status: auditPrice.status,
        conBillId: auditPrice.conBillId,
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
        createDate: auditPrice.createDate,
        conId: bill.conId,

        applyAmt: auditPrice.applyAmt,
        applyDesc: auditPrice.applyDesc,
        costingReviewAmt: auditPrice.costingReviewAmt,
        costingCutAmt: auditPrice.costingCutAmt,
        costingOpinion: auditPrice.costingOpinion,
        auditReviewAmt: auditPrice.auditReviewAmt,
        auditCutAmt: auditPrice.auditCutAmt,
        auditOpinion: auditPrice.auditOpinion,
      };
      if (annexList && annexList.length > 0) {
        tempFileList.value = annexList;
      }
    }
  } catch (error) {
    console.error("加载详情失败:", error);
    ElMessage.error("加载数据失败");
  }
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_GCHJ,
  billData,
  formData,
  isAdd,
  onSuccess: loadDetail,
});

// 构建参数
const buildParams = () => {
  const params = {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizNo: billData.value.bizNo || undefined,
      bizTitle: formData.value.bizTitle,
      bizItemCode: formType.CON_GCHJ,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      conId: formData.value.conId,
    },
    auditPrice: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      status: formData.value.status,
      signAmt: formData.value.signAmt,
      applyAmt: formData.value.applyAmt,
      applyDesc: formData.value.applyDesc,
      costingReviewAmt: formData.value.costingReviewAmt,
      costingCutAmt: formData.value.costingCutAmt,
      costingOpinion: formData.value.costingOpinion,
      auditReviewAmt: formData.value.auditReviewAmt,
      auditCutAmt: formData.value.auditCutAmt,
      auditOpinion: formData.value.auditOpinion,
    },
    annexList: tempFileList.value || [],
  }
  return params;
}
// 保存
const handleSave = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  try {
    // 校验表单
    await formRef.value.validate();
    submitLoading.value = true;
    const params = buildParams();
    const res = await engineeringPriceApi.saveAuditPrice(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      auditPriceId.value = res.data;
      ElMessage.success("保存成功");
      loadDetail();
    }
  } catch (error) {
    console.log("失败", error);
  } finally {
    submitLoading.value = false;
  }
}
// 提交
const handleSubmit = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    // 更新合同信息
    await getConMainData(formData.value.conId, false)
    submitLoading.value = true;
    const params = buildParams();
    if (skipOaSubmit.value) {
      const saveRes = await engineeringPriceApi.saveAuditPrice(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        auditPriceId.value = saveRes.data;
        ElMessage.success("保存成功（测试环境不提交OA）");
        loadDetail();
      }
      return;
    }
    const res = await engineeringPriceApi.submitAuditPrice(params);
    if (res.code === 200) {
      ElMessage.success("提交成功,已发起审批！");
      await openApproval(res.data, { delay: 800, rethrow: true });
      goBack();
    }
  } catch (error) {
    console.error("表单验证失败:", error);
  } finally {
    submitLoading.value = false;
  }
};
const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => engineeringPriceApi.delAuditPrice(auditPriceId.value),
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
    action: () => engineeringPriceApi.voidAuditPrice(auditPriceId.value),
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

// 生成单据编号
const createBillNo = async () => {
  try {
    const conRes = await commonApi.getBillNo({ bizType: formType.CON_GCHJ });
    if (conRes.code === 200) {
      billData.value.bizNo = conRes.data;
    }
  } catch (error) {
    console.error("生成编号失败:", error);
  }
};

// 初始化数据
const initData = async () => {
  if (isAdd.value) {
    formData.value.userName = userStore.userInfo?.empName || "";
    formData.value.createDate = dateUtil().format("YYYY-MM-DD");
    await createBillNo();
    if (props.conId) {
      // 从合同入口进入：回填项目、公司、合同全部信息
      await getConMainData(props.conId, true); // 获取合同信息
    }
  } else {
    if (auditPriceId.value) {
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
  padding: 0;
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

:deep(.el-textarea__inner) {
  resize: none;
}
</style>

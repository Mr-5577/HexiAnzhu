<!-- 款项调整 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'款项调整审批'" :contract-no="billData.bizNo" :submitter="formData.userName"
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
          <div class="section-title">合同信息</div>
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
              <el-form-item label="合同类型" prop="conProperty">
                <BaseEnumSelect v-model="formData.conProperty" :options="ConPropertyEnum" placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item label="供应商名称" prop="supName">
                <el-input v-model="formData.supName" clearable placeholder="" disabled />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 款项调整 -->
        <div class="item-card">
          <div class="section-title">款项调整</div>
          <el-row :gutter="24">
            <el-col :span="24">
              <el-form-item label="事项名称" prop="dedName" required>
                <el-input v-model="formData.dedName" type="textarea" :rows="2" maxlength="500" show-word-limit
                  placeholder="请输入事项名称" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="调整类型" prop="dedTypeId" required>
                <el-select v-model="formData.dedTypeId" placeholder="请选择调整类型" style="width: 100%" :disabled="isReadonly"
                  @change="changeDed">
                  <el-option v-for="item in dedTypeOptions" :key="item.id" :label="item.dicLabel" :value="item.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="扣/奖金额" prop="dedAmt" required>
                <el-input-number v-model="formData.dedAmt" :precision="2" :controls="false" placeholder="扣/奖金额"
                  style="width: 100%" :disabled="isReadonly" @change="handleDedAmtChange" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="24">
            <el-col :span="24">
              <el-form-item label="调整说明" prop="dedDesc">
                <el-input v-model="formData.dedDesc" type="textarea" :rows="4" maxlength="500" show-word-limit
                  placeholder="请输入调整说明" :disabled="isReadonly" />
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
import { dateUtil } from "@/utils/date-util.ts";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import BaseUpload from "@/components/base/base-upload.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import ChooseContractDialog from "@/components/business/choose-contract-dialog.vue";
import { ConPropertyEnum } from "@/constants/contract-manage/enums";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { commonApi } from "@/api/cost/common-api";
import { formType } from "@/types/form/form-types";
import { paymentAdjustApi } from "@/api/cost/contract-manage/payment-adjust-api";
import { useGoBack } from "@/composables/use-go-back";
import { roundToTwo, toBig } from "@/utils/big-number";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

defineOptions({ name: "payment-adjust-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  dedId?: number | undefined; // 奖罚/款项调整ID
  conId?: number | undefined; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  dedId: undefined,
  conId: undefined,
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

const dedId = ref(props.dedId);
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
const initFormData = () => ({
  id: undefined,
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
  compId: undefined,
  compName: "",
  userName: "",
  createDate: "",
  // 合同信息
  conId: "", // 合同ID
  conName: "", // 合同名称
  conSysNo: "", // 合同系统编号
  supId: "", // 供应商ID
  supName: "", // 供应商名称
  conProperty: "", // 合同类别
  // 款项调整
  dedName: "", // 事项名称
  dedTypeId: undefined, // 款项调整类型
  dedAmt: 0, // 调整金额
  dedDesc: "", // 调整说明

});
// 表单数据
const formData = ref(initFormData());
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const tempFileList = ref([]);
const mainConDialogVisible = ref(false);
const billInfoRef = ref();
// 调整类型
const dedTypeOptions = computed(() => getDictList(dictMapping.dedType))

// 表单校验规则
const formRules: FormRules = {
  bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
  segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
  projId: [{ required: true, message: "请选择项目", trigger: "change" }],
  compId: [{ required: true, message: "请选择公司", trigger: "change" }],
  conId: [{ required: true, message: "请选择合同", trigger: "change" }],
  dedTypeId: [{ required: true, message: "请选择调整类型", trigger: "change" }],
  dedAmt: [
    { required: true, message: "请输入金额", trigger: "change" },
    {
      validator: (_rule, value, callback) => {
        if (!value || toBig(value).eq(0)) {
          callback(new Error("扣/奖金额不能为0"));
        } else {
          callback();
        }
      },
      trigger: "change",
    }],
  dedName: [{ required: true, message: "请输入事项名称", trigger: "change" }],
};

// 清空主合同信息
const clearMainCon = () => {
  formData.value.conName = "";
  formData.value.conId = "";
  formData.value.conSysNo = "";
  formData.value.conProperty = "";
  formData.value.supId = "";
  formData.value.supName = "";
}
// 选择项目
const changeProject = async (value: number) => {
  console.log("选择项目", value);
  clearMainCon();
};
// 切换公司 -> 清空合同
const handleCompChange = () => {
  clearMainCon();
};
// 初始化数据字典
const { getDictList, loadDicts } = useDict([dictMapping.dedType]);

// 附件上传成功
const handleUploadSuccess = (file: any) => {
  tempFileList.value.push(file);
};
// 打开主合同弹窗
const openMainConDialog = () => {
  if (!userStore.isSuperAdmin && isDetail.value) return;
  if (!formData.value.projId) {
    ElMessage.warning(`请先选择项目！`);
    return;
  }
  mainConDialogVisible.value = true;
};
// 选择主合同
const handleMainConSelect = (data) => {
  console.log("选择合同", data);
  if (data && data.length > 0) {
    let newData = data || [];
    getConMainData(newData[0].id, false); // 获取合同信息，只回填合同信息，不回填项目信息
  }
};

// 获取主合同信息，并根据 isSelect 决定是否回填项目信息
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
      formData.value.conProperty = conMain.conProperty;
      formData.value.supId = conMain.supId;
      formData.value.supName = conMain.supName;
    }
  } catch (error) {
    console.error("获取合同信息失败:", error);
  }
};

/**
 * 调整类型变化时，根据类型强制金额符号并保留两位小数
 * dicValue == "1"  -> 奖励，必须为正数
 * dicValue == "0"  -> 扣款，必须为负数
 */
const changeDed = (value) => {
  const targetData = dedTypeOptions.value?.find((item) => item.id == value);
  if (targetData) {
    // 保留两位小数
    const amt = roundToTwo(formData.value.dedAmt ?? 0);
    if (targetData.dicValue == "1") {
      // 奖励：正数
      formData.value.dedAmt = toBig(amt).abs().toNumber();
    } else {
      // 扣款：负数
      formData.value.dedAmt = toBig(amt).abs().negated().toNumber();
    }
  } else {
    formData.value.dedAmt = 0;
  }
}
const handleDedAmtChange = (value: number | undefined) => {
  const targetData = dedTypeOptions.value?.find((item) => item.id == formData.value.dedTypeId);
  const amt = toBig(roundToTwo(value ?? 0));
  if (!targetData) {
    formData.value.dedAmt = amt.toNumber();
    return;
  }
  if (targetData.dicValue == "1") {
    formData.value.dedAmt = amt.abs().toNumber();
  } else {
    formData.value.dedAmt = amt.abs().negated().toNumber();
  }
};
// 加载详情（编辑/详情模式）
const loadDetail = async () => {
  if (!dedId.value) return;
  try {
    const res = await paymentAdjustApi.getDedDetail({ id: dedId.value, isWithFlow: true, });
    if (res.code === 200 && res.data) {
      const { bill, flowBase, rec, annexList, flowList } = res.data;
      billData.value = { ...billData.value, ...bill };
      flowListData.value = { ...flowListData.value, ...flowList };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      if (bill.conId) {
        await getConMainData(bill.conId, false);
      }
      // 填充表单数据
      formData.value = {
        ...formData.value,
        id: rec.id,
        status: rec.status,
        conBillId: rec.conBillId,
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
        createDate: rec.createDate,
        conId: bill.conId,

        dedName: rec.dedName,
        dedTypeId: rec.dedTypeId,
        dedAmt: rec.dedAmt,
        dedDesc: rec.dedDesc,
      };
      if (annexList && annexList.length > 0) {
        tempFileList.value = annexList;
      }
    }
  } catch (error) { }
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_DED,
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
      bizItemCode: formType.CON_DED,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      conId: formData.value.conId,
    },
    rec: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      status: formData.value.status,
      dedName: formData.value.dedName,
      dedTypeId: formData.value.dedTypeId,
      dedAmt: formData.value.dedAmt,
      dedDesc: formData.value.dedDesc,
    },
    annexList: tempFileList.value || [],
  }
  return params;
}

const handleSave = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  try {
    // 校验表单
    await formRef.value.validate();
    submitLoading.value = true;
    const params = buildParams();
    const res = await paymentAdjustApi.saveDed(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      dedId.value = res.data;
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
    // 校验表单
    await formRef.value.validate();
    await getConMainData(formData.value.conId, false);
    submitLoading.value = true;
    const params = buildParams();
    if (skipOaSubmit.value) {
      const saveRes = await paymentAdjustApi.saveDed(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        dedId.value = saveRes.data;
        ElMessage.success("保存成功（测试环境不提交OA）");
        loadDetail();
      }
      return;
    }
    const res = await paymentAdjustApi.submitDed(params);
    if (res.code === 200) {
      ElMessage.success("提交成功,已发起审批！");
      await openApproval(res.data, { delay: 800, rethrow: true });
      goBack();
    }
  } catch (error) {
    console.log("失败", error);
  } finally {
    submitLoading.value = false;
  }
};
const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false,
    action: () => paymentAdjustApi.delDed(dedId.value),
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
    action: () => paymentAdjustApi.voidDed(dedId.value),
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
    const conRes = await commonApi.getBillNo({ bizType: formType.CON_DED });
    if (conRes.code === 200) {
      billData.value.bizNo = conRes.data;
    }
  } catch (error) {
    console.error("生成编号失败:", error);
  }
};

const initData = async () => {
  await loadDicts();
  if (isAdd.value) {
    formData.value.userName = userStore.userInfo?.empName || "";
    formData.value.createDate = dateUtil().format("YYYY-MM-DD");
    await createBillNo();
    if (props.conId) {
      // 从合同入口进入：回填项目、公司、合同全部信息
      await getConMainData(props.conId, true); // 获取合同信息
    }
  } else if (isEdit.value || isDetail.value) {
    await loadDetail();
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
</style>

<!-- 无合同事项台账信息 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'无合同立项审批'" :contract-no="billData.bizNo" :submitter="formData.userName"
      :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
      :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
      :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
      @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving">
    </BillHeader>

    <div class="form-scroll-area">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="110px" class="adapt-form">
        <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
          @project-change="changeProject" />

        <div class="item-card">
          <div class="section-title">立项信息</div>
          <el-row :gutter="24">
            <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
              <el-form-item prop="processName" label="事项名称" required>
                <el-input v-model="formData.processName" placeholder="请输入事项名称" style="width: 100%"
                  :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item prop="processAmt" label="事项计划金额" required>
                <el-input-number v-model="formData.processAmt" :min="0" :max="999999999" :precision="2"
                  :controls="false" placeholder="请输入事项计划金额" style="width: 100%" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="费用类型" prop="finaTypeId" required>
                <BaseEnumCascader v-model="formData.finaTypeId" :options="feeTypeOptions" value-key="id"
                  label-key="finaTypeName" placeholder="请选择费用类型" :width="'100%'" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
            <!-- 预估税率、预估税额：仅费用类型所属大类为建安类时显示 -->
            <template v-if="isJianAnFeeType">
              <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                <el-form-item prop="taxRate" label="预估税率(%)" required>
                  <el-input-number v-model="formData.taxRate" :min="0" :max="100" :precision="2" :step="0.01"
                    :controls="false" placeholder="请输入0-100之间的数字" style="width: 100%" :disabled="isReadonly" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                <el-form-item prop="taxAmt" label="预估税额" required>
                  <el-input-number v-model="formData.taxAmt" :min="0" :precision="2" :controls="false" placeholder=""
                    style="width: 100%" disabled />
                </el-form-item>
              </el-col>
            </template>
            <el-col :span="24">
              <el-form-item label="事项说明" prop="remark">
                <el-input v-model="formData.remark" type="textarea" :rows="4" maxlength="500" show-word-limit
                  placeholder="请输入事项说明" :disabled="isReadonly" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <!-- 成本分摊  费用类型所属大类为建安类 时显示 -->
        <CostAllocCard v-if="menuStore.hasExactPermission(PERMISSIONS.COST_ALLOC_NCON_PROC)" :visible="isShowCostAlloc"
          :allocation-status="cstMData.allocStatus" :warning-status="cstMData.allocWarn" :bizType="formType.NCON_PROC"
          :bizBillId="processData.nconBillId" @selectData="getSelectCostAllocation" />

        <!-- 相关附件 -->
        <div class="item-card">
          <div class="section-title">相关附件</div>
          <el-form-item label="上传附件">
            <base-upload v-model:file-list="annexFileList" :limit="9" :multiple="false" :showIcon="true" :showTip="true"
              :unrestricted="true" :accept="''" button-text="选择文件" size="default" :disabled="isReadonly"
              @success="handleUploadSuccess"></base-upload>
          </el-form-item>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, useTemplateRef } from "vue";
import {
  ElMessage,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import { useTagsStore } from "@/stores/tags-store";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { commonApi } from "@/api/cost/common-api";
import BaseUpload from "@/components/base/base-upload.vue";
import { cstProcessApi } from "@/api/cost/non-contract-manage/cst-process-api";
import { dateUtil } from "@/utils/date-util";
import { buildTree } from "@/utils/tree";
import { toBig, roundToTwo } from "@/utils/big-number";
import { confirmAction } from "@/utils/confirm-action";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import CostAllocCard from "@/views/cost/cost-allocation/cost-alloc-card.vue";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission";
import { useGoBack } from "@/composables/use-go-back";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
import { formType } from "@/types/form/form-types";

defineOptions({ name: "cst-process-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  cstProcessId?: number; // 非合同建安立项ID
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  cstProcessId: undefined,
});

const emit = defineEmits<{
  (e: "success", data: any): void;
  (e: "cancel"): void;
}>();

const menuStore = useMenuStore();
const router = useRouter();
const userStore = useUserStore();
const { skipOaSubmit } = useOaSubmit();
const tagsStore = useTagsStore();
const { goBack } = useGoBack();
const { openApproval } = useOaApproval();

const mode = ref<"add" | "edit" | "detail">(props.mode);

const isDetail = computed(() => mode.value === "detail");
const isEdit = computed(() => mode.value === "edit");
const isAdd = computed(() => mode.value === "add");

const initFormData = () => ({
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
  // ================================
  processName: "", // 事项名称
  processNo: "", // 事项编号
  processAmt: 0, // 事项计划金额
  finaTypeId: "", // 费用类型
  taxRate: null as number | null, // 预估税率(%)，仅建安类必填
  taxAmt: null as number | null, // 预估税额，含税金额按预估税率价税分离计算
  remark: "", // 事项说明
});
// 表单数据
const formData = ref(initFormData());
// 详情回显期间为 true：跳过预估税额的自动重算/清空，保留后端已保存的值
const isBackfilling = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const feeTypeFlatOptions = ref([]);
const feeTypeOptions = ref([]);
const annexFileList = ref([]);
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
const billData = ref({
  id: undefined,
  bizTitle: "",
  bizNo: "",
  status: 0,
  bizItemCode: formType.NCON_PROC,
});
const processData = ref({
  id: undefined,
  segId: undefined,
  projId: undefined,
  processNo: "",
  processName: "",
  processAmt: 0,
  remark: "",
  nconBillId: undefined,
  status: 0,
});
const finaDsList = ref([]);
const flowBaseData = ref(null);
const flowListData = ref({
  bizItemCode: "", // 业务编码
  wfFlowId: null, // 流程ID
  wfStatus: 0, // 审批状态；0=草稿，10=审批中，40=已审批，80=作废，99=其他
  wfTitle: "", // 流程标题
}); // 流程数据

const isReadonly = computed(() => {
  if (userStore.isSuperAdmin) return false;
  return isDetail.value || !!billData.value.status
});

// 费用类型所属大类是不是建安类
const isJianAnFeeType = computed(() => {
  // 如果没有选择费用类型，直接返回 false
  if (!formData.value.finaTypeId) return false;
  const id = Number(formData.value.finaTypeId);
  // 找到选择的费用类型
  const targetData = feeTypeFlatOptions.value.find(
    (item) => Number(item.id) === id,
  );
  if (!targetData) return false;
  // 找到费用类型所属大类
  const largeData = feeTypeFlatOptions.value.find(
    (item) => Number(item.id) === Number(targetData.pid),
  );
  // 如果大类存在且 finaTypeCode === '03'（建安类）
  return !!(largeData && largeData.finaTypeCode === "03");
});

// 表单校验规则（保存、提交共用）：只有建安类才加入预估税率/预估税额的校验
const formRules = computed<FormRules>(() => {
  const rules: FormRules = {
    bizTitle: [{ required: true, message: "请输入标题", trigger: "change" }],
    segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
    processName: [
      { required: true, message: "请输入事项名称", trigger: "change" },
    ],
    finaTypeId: [
      { required: true, message: "请选择费用类型", trigger: "change" },
    ],
    processAmt: [
      { required: true, message: "请输入事项计划金额", trigger: "change" },
      {
        type: "number",
        message: "请输入有效的数字",
        trigger: "change",
      },
      {
        validator: (_rule, value, callback) => {
          if (value < 0) {
            callback(new Error("事项计划金额不能小于0"));
          } else {
            callback();
          }
        },
        trigger: "change",
      },
    ],
    remark: [{ max: 500, message: "说明不能超过500个字符", trigger: "blur" }],
  };

  if (isJianAnFeeType.value) {
    rules.taxRate = [
      { required: true, message: "请输入预估税率", trigger: "change" },
      {
        validator: (_rule, value, callback) => {
          if (value === null || value === undefined || value === "") {
            callback(new Error("请输入预估税率"));
            return;
          }
          const num = Number(value);
          if (!Number.isFinite(num)) {
            callback(new Error("预估税率只能输入数字"));
            return;
          }
          if (num < 0 || num > 100) {
            callback(new Error("预估税率必须在0-100之间"));
            return;
          }
          if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
            callback(new Error("预估税率最多保留两位小数"));
            return;
          }
          callback();
        },
        trigger: "change",
      },
    ];
    rules.taxAmt = [
      {
        required: true,
        message: "通过事项计划金额和预估税率计算",
        trigger: "change",
      },
    ];
  }
  return rules;
});
// 费用类型是否需要成本分摊
const isNeedCostAlloc = computed(() => {
  if (!formData.value.finaTypeId) return false;
  const targetData = feeTypeFlatOptions.value.find(
    (item) => item.id === formData.value.finaTypeId,
  );
  if (!targetData) return false;
  return !!targetData.isNeedCost;
})

// 成本分摊：费用类型标记为使用成本分摊 且 非新增 
const isShowCostAlloc = computed(() => !isAdd.value && isNeedCostAlloc.value);

// 建安类：事项计划金额为含税金额，按价税分离计算预估税额（与成本分摊口径一致）
//   不含税金额 = 含税金额 ÷ (1 + 预估税率 ÷ 100)
//   预估税额   = 含税金额 - 不含税金额（四舍五入保留两位小数）
// 非建安类：隐藏字段并清空两个值，避免把脏数据带到保存/提交参数里
watch(
  () =>
    [
      isJianAnFeeType.value,
      formData.value.processAmt,
      formData.value.taxRate,
    ] as const,
  () => {
    // 编辑/详情回显期间不重算、不清空，保留后端已保存的预估税率与预估税额
    if (isBackfilling.value) return;
    // 非建安类隐藏字段并清空两个值，避免把脏数据带到保存/提交参数里
    if (!isJianAnFeeType.value) {
      formData.value.taxRate = null;
      formData.value.taxAmt = null;
      formRef.value?.clearValidate(["taxRate", "taxAmt"]);
      return;
    }
    // 税率未填写时不生成税额，保持空值以触发必填校验
    if (formData.value.taxRate == null) {
      formData.value.taxAmt = null;
      return;
    }
    // 预估税额 = 含税金额 ÷ (1 + 税率/100) × 税率/100
    const amtIncl = toBig(Number(formData.value.processAmt) || 0); // 含税金额
    const rate = toBig(formData.value.taxRate).dividedBy(100); // 税率，10 -> 0.1
    const amtExcl = amtIncl.dividedBy(toBig(1).plus(rate));
    formData.value.taxAmt = roundToTwo(amtIncl.minus(amtExcl));
    formRef.value?.clearValidate("taxAmt");
  },
  { immediate: true },
);

const getSelectCostAllocation = (data: any) => {
  console.log("选中的成本分摊数据:", data);
  cstMData.value.allocAmt = data.allocAmt;
  cstMData.value.allocExclAmt = data.allocExclAmt;
  cstMData.value.allocStatus = data.allocStatus;
  cstMData.value.allocWarn = data.allocWarn;
  cstMData.value.allocDs = data?.allocDs || [];
};

// 选择项目
const changeProject = async (value: number) => {
  // 清空费用类型相关字段数据
  formData.value.finaTypeId = "";
  feeTypeFlatOptions.value = [];
  feeTypeOptions.value = [];
  // 根据业务板块查询费用类型
  if (value && formData.value.segId) {
    getpayTypeOptions(formData.value.segId);
  }
};
// 查询费用类型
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
// 附件上传成功
const handleUploadSuccess = (file: any) => {
  console.log("当前上传成功文件", file);
  annexFileList.value.push(file);
  console.log("文件列表", annexFileList.value);
};

// 加载合同详情（编辑/详情模式）
const loadDetail = async () => {
  if (!props.cstProcessId) return;
  isBackfilling.value = true;
  try {
    const res = await cstProcessApi.getCstProcessDetail({
      id: props.cstProcessId,
      isWithFlow: true,
    });
    console.log("合同详情", res);
    if (res.code === 200 && res.data) {
      const { bill, process, flowBase, finaDs, annexList, flowList, cstM } =
        res.data;
      billData.value = { ...billData.value, ...bill };
      cstMData.value = { ...cstMData.value, ...cstM }; // 动态成本分摊数据
      processData.value = { ...processData.value, ...process };
      finaDsList.value = finaDs || [];
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      flowListData.value = { ...flowListData.value, ...flowList };
      // 通过业务板块查询费用类型
      if (process.segId) {
        await getpayTypeOptions(process.segId);
      }
      formData.value.bizTitle = bill.bizTitle || "";
      formData.value.segId = process.segId || undefined;
      formData.value.segNo = flowBase?.segNo || undefined;
      formData.value.segName = flowBase?.segName || undefined;
      formData.value.projId = process?.projId || undefined;
      formData.value.projName = process?.projName || "";
      formData.value.compId = process?.compId || flowBase?.compId || undefined;
      formData.value.compName = flowBase?.compName || "";
      formData.value.processName = process.processName || "";
      formData.value.processNo = process.processNo || "";
      formData.value.processAmt = process.processAmt || "";
      formData.value.finaTypeId = process.finaTypeId || undefined;

      formData.value.taxRate = process.taxRate ? roundToTwo(process.taxRate) : null; // 预估税率(%)
      formData.value.taxAmt = process.taxAmt ?? null; // 预估税额（回显期间不重算，保留后端值）
      formData.value.remark = process.remark || "";

      formData.value.deptName = flowBase?.deptName || "";
      formData.value.mguName = flowBase?.mguName || "";
      formData.value.userName = flowBase?.userName || "";
      formData.value.createDate = bill.createDate || "";

      if (annexList && annexList.length > 0) {
        annexFileList.value = annexList.map((item: any) => ({
          ...item,
          name: item.annexName,
          url: item.annexPath,
        }));
      }
    }
  } catch (error) { }
  finally {
    // 等本轮响应式更新（含 watch 回调）执行完，再解除回显保护
    await nextTick();
    isBackfilling.value = false;
  }
};
// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.NCON_PROC,
  billData,
  formData,
  bizIdSource: processData,
  isAdd,
  onSuccess: loadDetail,
});

const buildSaveParams = () => {
  let params = {
    bill: {
      ...billData.value,
      id: billData.value.id || undefined,
      bizTitle: formData.value.bizTitle, // 业务标题
      bizItemCode: formType.NCON_PROC, // 业务类型编码, NCON_PROC-非合同立项；NCON_CST-非合同建安支付； NCON_FEE-非合同费用支付
      segId: formData.value.segId, // 板块ID
      segName: formData.value.segName, // 板块名称
      segNo: formData.value.segNo, // 板块编号
      projId: formData.value.projId, // 项目ID
      projName: formData.value.projName, // 项目名称
    },
    process: {
      id: processData.value.id || undefined,
      bizTitle: formData.value.bizTitle, // 业务标题
      segId: formData.value.segId, // 板块ID
      projId: formData.value.projId, // 项目ID
      processNo: formData.value.processNo, // 事项编号
      processName: formData.value.processName, // 事项名称
      processAmt: formData.value.processAmt, // 事项计划金额
      finaTypeId: formData.value.finaTypeId, // 费用类型
      taxRate: formData.value.taxRate, // 预估税率(%)，非建安类为 null
      taxAmt: formData.value.taxAmt, // 预估税额（自动计算），非建安类为 null
      remark: formData.value.remark, // 事项说明
      status: processData.value.status || 0,
      nconBillId: processData.value.nconBillId || undefined,
      compId: formData.value.compId, // 公司ID
      compName: formData.value.compName, // 公司名称
    },
    annexList: annexFileList.value || [], // 附件列表
    cstM: null, // 成本分摊数据
  };
  if (cstMData.value?.allocDs && cstMData.value.allocDs?.length > 0) {
    params.cstM = {
      ...cstMData.value,
      projId: formData.value.projId,
      bizType: formType.NCON_PROC,
    };
  }
  return params;
};
// 保存
const handleSave = async () => {
  console.log("保存表单", formData.value);
  if (submitLoading.value) return
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    submitLoading.value = true;

    const params = buildSaveParams();
    const res = await cstProcessApi.saveCstProcess(params);
    if (res.code === 200 && res.data) {
      // res.data返回的是业务ID
      processData.value.id = res.data;
      ElMessage.success("保存成功");
    }
  } catch (error) {
  } finally {
    submitLoading.value = false;
  }
};
// 提交
const handleSubmit = async () => {
  if (submitLoading.value) return;
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    submitLoading.value = true;

    const params = buildSaveParams();
    if (skipOaSubmit.value) {
      const saveRes = await cstProcessApi.saveCstProcess(params);
      if (saveRes.code === 200 && saveRes.data) {
        processData.value.id = saveRes.data;
        ElMessage.success("保存成功（测试环境不提交OA）");
        await loadDetail();
      }
      return;
    }
    const submitRes = await cstProcessApi.submitCstProcess(params);
    if (submitRes.code === 200 && submitRes.data) {
      ElMessage.success("提交成功,已发起审批！");
      // 生成OA审批页面重定向地址并延迟打开（等待当前页面返回）
      await openApproval(submitRes.data, { delay: 800, rethrow: true });
      // 提交成功后，关闭当前页面，跳转到单据列表页面
      goBack();
    }
  } catch (error) {
  } finally {
    submitLoading.value = false;
  }
};
// 删除
const handleDelete = async () => {
  await confirmAction({
    message: "确定要删除吗？",
    successMessage: "删除成功",
    errorMessage: false, // 保持原逻辑：业务失败不弹提示，仅异常时打印日志
    action: () => cstProcessApi.delCstProcess({ id: props.cstProcessId }),
    onSuccess: () => goBack(),
    onException: (error) => console.error("删除失败:", error),
  });
};
// 作废
const handleCancel = async () => {
  await confirmAction({
    message: "确定要作废吗？",
    successMessage: "作废成功",
    errorMessage: false,
    action: () => cstProcessApi.voidCstProcess({ id: props.cstProcessId }),
    onSuccess: () => goBack(),
    onException: (error) => console.error("作废失败:", error),
  });
};
// 查看流程
const handleViewProcess = async () => {
  if (!flowListData.value?.wfFlowId) {
    ElMessage.warning("暂无流程信息");
    return;
  }
  await openApproval(flowListData.value.wfFlowId, {
    errorLabel: "查看流程失败",
  });
};
// 生成事项编号
const generateProcessNo = async () => {
  try {
    const res = await commonApi.getBillNo({ bizType: formType.NCON_PROC });
    if (res.code === 200) {
      formData.value.processNo = res.data;
      billData.value.bizNo = res.data;
    }
  } catch (error) {
    console.error("生成单号失败:", error);
  }
};
const initData = async () => {
  formData.value.userName = userStore.userInfo?.empName || "";
  formData.value.createDate = dateUtil().format("YYYY-MM-DD");
  if (isAdd.value) {
    initFormData();
    generateProcessNo();
  } else {
    await loadDetail();
  }
};

onMounted(() => {
  initData();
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

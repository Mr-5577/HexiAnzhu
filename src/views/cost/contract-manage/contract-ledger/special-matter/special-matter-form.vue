<!-- 特殊事项/争议审核 -->
<template>
  <div class="basic-form-content">
    <BillHeader :title="'争议审核'" :contract-no="billData.bizNo" :submitter="formData.userName"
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
                <el-input v-model="formData.conSysNo" placeholder="合同系统编号" disabled style="width: 100%" />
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
            <!-- <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="预结算合同金额" prop="preSettleAmt">
                <el-input-number v-model="formData.preSettleAmt" placeholder="履约金额" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col> -->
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
              <el-form-item label="累计已付" prop="sumPaidAmt">
                <el-input-number v-model="formData.sumPaidAmt" placeholder="累计已付" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
              <el-form-item label="累计欠款" prop="sumOwedAmt">
                <el-input-number v-model="formData.sumOwedAmt" placeholder="累计欠款" :precision="2" :controls="false"
                  disabled style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="争议内容" prop="specialDesc" required>
                <el-input v-model="formData.specialDesc" type="textarea" :rows="4" maxlength="500" show-word-limit
                  placeholder="请输入争议内容" :disabled="isReadonly" />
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
import { commonApi } from "@/api/cost/common-api";
import BaseUpload from "@/components/base/base-upload.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { dateUtil } from "@/utils/date-util";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { toBig } from "@/utils/big-number";
import { useGoBack } from "@/composables/use-go-back";
import { formType } from "@/types/form/form-types";
import { specialMatterApi } from "@/api/cost/contract-manage/special-matter-api";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

defineOptions({ name: "special-matter-form" });

interface Props {
  mode: "add" | "edit" | "detail";
  specialId?: number; // 特殊事项ID
  conId?: number | undefined; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
  mode: "add",
  specialId: undefined,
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

const specialId = ref(props.specialId);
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
  conId: "", // 合同ID
  conName: "", // 合同名称
  conSysNo: "", // 合同系统编号
  supId: "", // 供应商ID
  supName: "", // 供应商名称
  signAmt: 0, // 合同金额
  addAmt: 0, // 补充合同金额
  preSettleAmt: 0, // 预结算合同金额
  sumChangeAmt: 0, // 累计变更签证
  sumProdVal: 0, // 累计产值
  sumPayAmt: 0, // 累计应付
  sumAppyAmt: 0, // 累计请款
  sumPaidAmt: 0, // 累计实付
  sumOwedAmt: 0, // 累计欠款

  specialDesc: "", // 争议内容
});
// 表单数据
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
  specialDesc: [{ required: true, message: "请输入争议内容", trigger: "change" }],
};

// 生成单据编号
const createBillNo = async () => {
  try {
    const conRes = await commonApi.getBillNo({ bizType: formType.CON_TSSX });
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
  formData.value.signAmt = 0;
  formData.value.addAmt = 0;
  formData.value.preSettleAmt = 0;
  formData.value.sumChangeAmt = 0;
  formData.value.sumProdVal = 0;
  formData.value.sumPayAmt = 0;
  formData.value.sumAppyAmt = 0;
  formData.value.sumPaidAmt = 0;
  formData.value.sumOwedAmt = 0;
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
const handleMainConSelect = async (data) => {
  console.log("选择合同", data);
  if (data && data.length > 0) {
    let newData = data || [];
    await getConMainData(newData[0].id, false); // 获取合同信息，只回填合同信息，不回填项目信息
    await getConTotal(newData[0].id);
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
    formData.value.sumProdVal = 0; // 累计产值
    formData.value.sumPayAmt = 0; // 累计应付
    formData.value.sumChangeAmt = 0; // 累计变更签证
    formData.value.addAmt = 0; // 补充合同金额
    formData.value.sumPaidAmt = 0; // 累计已付
    formData.value.sumOwedAmt = 0; // 累计欠款

    // 类型与 formData 字段的映射，用于统一累加
    const typeToFieldMap: Record<number, keyof typeof formData.value> = {
      0: 'sumProdVal',    // 产值
      1: 'sumPayAmt',     // 应付
      3: 'sumPaidAmt',    // 已付
      4: 'sumOwedAmt',    // 欠款
      7: 'sumChangeAmt',  // 变更
      8: 'sumChangeAmt',  // 签证（与变更累加到同一字段）
      10: 'addAmt',       // 补充合同
    };

    const res = await cumulativeDataApi.getAccumData({
      conId: inputConId,
      typeList: [0, 1, 3, 4, 7, 8, 10],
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
const updateConData = async () => {
  if (!formData.value?.conId) return;
  await getConMainData(formData.value.conId, false); // 获取合同信息，只回填合同信息，不回填项目信息
  await getConTotal(formData.value.conId); // 查询合同累计数据
}
// 加载详情（编辑/详情模式）
const loadDetail = async () => {
  if (!specialId.value) return;
  try {
    const res = await specialMatterApi.getSpecialDetail({ id: specialId.value, isWithFlow: true, });
    if (res.code === 200 && res.data) {
      const { bill, flowBase, special, annexList, flowList } = res.data;
      billData.value = { ...billData.value, ...bill };
      flowListData.value = { ...flowListData.value, ...flowList };
      flowBaseData.value = { ...flowBaseData.value, ...flowBase };
      if (bill.conId) {
        await getConMainData(bill.conId, false);
        await getConTotal(bill.conId);
      }
      // 填充表单数据
      formData.value = {
        ...formData.value,
        id: special.id,
        status: special.status,
        conBillId: special.conBillId,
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
        createDate: special.createDate,
        conId: bill.conId,

        signAmt: special.signAmt, // 合同金额
        sumProdVal: special.totalProdVal, // 累计产值
        sumPayAmt: special.totalPayable, // 累计应付
        sumAppyAmt: special.totalAppyAmt, // 累计请款
        sumPaidAmt: special.totalPaid, // 累计已付
        sumOwedAmt: special.totalOwed, // 累计欠款
        specialDesc: special.specialDesc,
      };
      if (annexList && annexList.length > 0) {
        tempFileList.value = annexList;
      }
    }
  } catch (error) { }
};

// 归档（测试环境超管专用）
const { handleArchiving } = useBillArchive({
  bizItemCode: formType.CON_TSSX,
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
      bizItemCode: formType.CON_TSSX,
      segId: formData.value.segId,
      segName: formData.value.segName,
      segNo: formData.value.segNo,
      projId: formData.value.projId,
      compId: formData.value.compId,
      compName: formData.value.compName,
      conId: formData.value.conId,
    },
    special: {
      id: formData.value.id,
      conBillId: formData.value.conBillId,
      status: formData.value.status,
      signAmt: formData.value.signAmt, // 合同金额
      totalProdVal: formData.value.sumProdVal, // 累计产值
      totalPayable: formData.value.sumPayAmt, // 累计应付
      totalPaid: formData.value.sumPaidAmt, // 累计已付
      totalOwed: formData.value.sumOwedAmt, // 累计欠款
      specialDesc: formData.value.specialDesc,
    },
    annexList: tempFileList.value || [],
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
    submitLoading.value = true;
    const params = buildParams();
    const res = await specialMatterApi.saveSpecial(params);
    if (res.code === 200 && res.data) {
      formData.value.id = res.data;
      specialId.value = res.data;
      ElMessage.success("保存成功");
      await loadDetail();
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
    await getConMainData(formData.value.conId, true);
    await getConTotal(formData.value.conId);
    submitLoading.value = true;
    const params = buildParams();
    if (skipOaSubmit.value) {
      const saveRes = await specialMatterApi.saveSpecial(params);
      if (saveRes.code === 200 && saveRes.data) {
        formData.value.id = saveRes.data;
        specialId.value = saveRes.data;
        ElMessage.success("保存成功（测试环境不提交OA）");
        await loadDetail();
      }
      return;
    }
    const res = await specialMatterApi.submitSpecial(params);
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
    action: () => specialMatterApi.delSpecial(specialId.value),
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
    action: () => specialMatterApi.voidSpecial(specialId.value),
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

const initData = async () => {
  if (isAdd.value) {
    formData.value.userName = userStore.userInfo?.empName || "";
    formData.value.createDate = dateUtil().format("YYYY-MM-DD");
    await createBillNo();
    if (props.conId) {
      // 从合同入口进入：回填项目、公司、合同全部信息
      await getConMainData(props.conId, true);
      await getConTotal(props.conId);
    }
  } else {
    if (specialId.value) {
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
</style>

<!-- 保证金退还 -->
<template>
    <div class="basic-form-content">
        <BillHeader :title="'保证金退还'" :contract-no="billData.bizNo || ''" :submitter="formData.userName || ''"
            :submit-time="formData.createDate || ''" :status="billData.status || 0" :show-status="true"
            :button-loading="submitLoading" :save-disabled="isReadonly" :submit-disabled="isReadonly"
            :delete-disabled="isReadonly || isAdd" :void-disabled="isReadonly || isAdd" :view-disabled="isAdd"
            @save="handleSave" @submit="handleSubmit" @delete="handleDelete" @void="handleCancel"
            @viewFlow="handleViewProcess" />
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
                                    v-model:model-value-id="formData.conId" @pick="openMainConDialog"
                                    @clear="clearMainCon" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="合同编号" prop="conSysNo">
                                <el-input v-model="formData.conSysNo" placeholder="" disabled style="width: 100%" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="合同类型" prop="conProperty">
                                <BaseEnumSelect v-model="formData.conProperty" :options="ConPropertyEnum" placeholder=""
                                    disabled />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
                            <el-form-item label="供应商名称" prop="supName">
                                <el-input v-model="formData.supName" clearable placeholder="" disabled />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="签约合同金额" prop="signAmt">
                                <el-input-number v-model="formData.signAmt" :min="0" :precision="2" :controls="false"
                                    placeholder="合同金额" disabled style="width: 100%" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="累计产值" prop="sumProdVal">
                                <el-input-number v-model="formData.sumProdVal" placeholder="累计产值" :precision="2"
                                    :controls="false" disabled style="width: 100%" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="累计请款" prop="sumAppyAmt">
                                <el-input-number v-model="formData.sumAppyAmt" :precision="2" :controls="false"
                                    style="width: 100%" disabled>
                                </el-input-number>
                            </el-form-item>
                        </el-col>
                    </el-row>
                </div>

                <!-- 缴纳信息 -->
                <div class="item-card">
                    <div class="section-title">缴纳信息</div>
                    <el-row :gutter="24">
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="退还供应商" prop="refundSupplier" required>
                                <el-input v-model="formData.refundSupplier" placeholder="请输入退还供应商"
                                    :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="退还方式" prop="refundTypeId" required>
                                <el-input v-model="formData.refundTypeId" placeholder="请输入退还方式"
                                    :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="退还金额" prop="refundAmt">
                                <el-input-number v-model="formData.refundAmt" :precision="2" :controls="false"
                                    style="width: 100%" disabled>
                                </el-input-number>
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="经办人" prop="handlerName" required>
                                <el-input v-model="formData.handlerName" placeholder="请输入经办人" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="退还日期" prop="refundDate" required>
                                <el-date-picker v-model="formData.refundDate" type="date" placeholder="请选择退还日期"
                                    value-format="YYYY-MM-DD" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                    </el-row>
                </div>

                <!-- 合同附件 -->
                <div class="item-card">
                    <div class="section-title">相关附件</div>
                    <el-form-item label="上传附件">
                        <base-upload v-model:file-list="tempFileList" :limit="9" :multiple="false" :showIcon="true"
                            :showTip="true" :unrestricted="true" :accept="''" button-text="选择文件" size="default"
                            :disabled="isReadonly" @success="handleUploadSuccess" />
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
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import { dateUtil } from "@/utils/date-util.ts";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import BaseUpload from "@/components/base/base-upload.vue";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import ChooseContractDialog from "@/components/business/choose-contract-dialog.vue";
import { ConPropertyEnum } from "@/constants/contract-manage/enums";
import { contractLedgerApi } from "@/api/cost/contract-manage/contract-ledger-api";
import { commonApi } from "@/api/cost/common-api";
import { formType } from "@/types/form/form-types";
import { paymentAdjustApi } from "@/api/cost/contract-manage/payment-adjust-api";
import { useGoBack } from "@/composables/use-go-back";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { toBig } from "@/utils/big-number";
import { contractVoidApi } from "@/api/cost/contract-manage/contract-void-api";

defineOptions({ name: "bond-recv-form" });

interface Props {
    mode: "add" | "edit" | "detail";
    refundId?: number | undefined; // 保证金退还ID
    conId?: number | undefined; // 合同ID
}

const props = withDefaults(defineProps<Props>(), {
    mode: "add",
    refundId: undefined,
    conId: undefined,
});

const emit = defineEmits<{
    (e: "success", data: any): void;
    (e: "cancel"): void;
}>();

const router = useRouter();
const userStore = useUserStore();
const { goBack } = useGoBack();

const mode = ref<"add" | "edit" | "detail">(props.mode);

const refundId = ref(props.refundId);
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
    signAmt: 0, // 签约合同金额
    sumProdVal: 0, // 累计产值
    sumAppyAmt: 0, // 累计请款
    // 缴纳信息
    refundSupplier: "",
    refundTypeId: undefined,
    refundAmt: 0,
    handlerName: "",
    refundDate: undefined,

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
    handlerName: [{ required: true, message: "请输入事项名称", trigger: "change" }],
};

// 清空主合同信息
const clearMainCon = () => {
    formData.value.conName = "";
    formData.value.conId = "";
    formData.value.conSysNo = "";
    formData.value.conProperty = "";
    formData.value.supId = "";
    formData.value.supName = "";
    formData.value.signAmt = 0;
    formData.value.sumProdVal = 0;
    formData.value.sumAppyAmt = 0;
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
// 打开主合同弹窗
const openMainConDialog = () => {
    if (!userStore.isSuperAdmin) {
        if (isDetail.value) return;
    }
    if (!formData.value.projId) {
        ElMessage.warning(`请先选择项目！`);
        return;
    }
    mainConDialogVisible.value = true;
};
// 选择主合同
const handleMainConSelect = async (data) => {
    console.log("选择合同", data);
    if (data && data.length > 0) {
        let newData = data || [];
        await (newData[0].id, false); // 获取合同信息，只回填合同信息，不回填项目信息
        await getConTotal(newData[0].id);
    }
};

// 获取主合同信息，并根据 isSelect 决定是否回填项目信息
const getConMainData = async (inConId, isSelect = false) => {
    if (!inConId) return;
    if (inConId === formData.value.conId) return;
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
            formData.value.signAmt = conMain.signAmt; // 签约合同金额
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
        formData.value.sumAppyAmt = 0; // 累计请款

        // 类型与 formData 字段的映射，用于统一累加
        const typeToFieldMap: Record<number, keyof typeof formData.value> = {
            0: 'sumProdVal',    // 产值
            2: 'sumAppyAmt',    // 请款
        };

        const res = await cumulativeDataApi.getAccumData({
            conId: inputConId,
            typeList: [0, 2,],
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
};

// 加载详情（编辑/详情模式）
const loadDetail = async () => {
    if (!refundId.value) return;
    try {
        const res = await paymentAdjustApi.getDedDetail({ id: refundId.value, isWithFlow: true, });
        if (res.code === 200 && res.data) {
            const { bill, flowBase, rec, annexList, flowList } = res.data;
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
            };
            if (annexList && annexList.length > 0) {
                tempFileList.value = annexList;
            }
        }
    } catch (error) { }
};

// 构建参数
const buildParams = () => {
    const params = {
        bill: {
            ...billData.value,
            id: billData.value.id || undefined,
            bizNo: billData.value.bizNo || undefined,
            bizTitle: formData.value.bizTitle,
            bizItemCode: formType.CON_LV_RECV,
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
            handlerName: formData.value.handlerName,
            refundDate: formData.value.refundDate,
        },
        annexList: tempFileList.value || [],
    }
    return params;
}

const handleSave = async () => {
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (submitLoading.value) return;
    if (!formRef.value) return;
    try {
        // 校验表单
        await formRef.value.validate();
        submitLoading.value = true;
        const params = buildParams();
        const res = await contractVoidApi.saveVoid(params);
        if (res.code === 200 && res.data) {
            formData.value.id = res.data;
            refundId.value = res.data;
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
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (submitLoading.value) return;
    if (!formRef.value) return;
    try {
        // 校验表单
        await formRef.value.validate();
        submitLoading.value = true;
        const params = buildParams();
        const res = await contractVoidApi.submitVoid(params);
        if (res.code === 200) {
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
    } catch (error) {
        console.log("失败", error);
    } finally {
        submitLoading.value = false;
    }
};
const handleDelete = async () => {
    ElMessageBox.confirm("确定要删除吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
    }).then(async () => {
        try {
            const res = await contractVoidApi.delVoid({ id: refundId.value });
            if (res.code === 200) {
                ElMessage.success("删除成功");
                goBack();
            }
        } catch (error) {
            console.error("删除失败:", error);
        }
    });
}
const handleCancel = async () => {
    ElMessageBox.confirm("确定要作废吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
    }).then(async () => {
        try {
            const res = await contractVoidApi.voidVoid({ id: refundId.value });
            if (res.code === 200) {
                ElMessage.success("作废成功");
                goBack();
            }
        } catch (error) {
            console.error("删除失败:", error);
        }
    });
}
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
}

// 生成单据编号
const createBillNo = async () => {
    try {
        const conRes = await commonApi.getBillNo({ bizType: formType.CON_LV_RECV });
        if (conRes.code === 200) {
            billData.value.bizNo = conRes.data;
        }
    } catch (error) {
        console.error("生成编号失败:", error);
    }
};

const initData = async () => {
    if (isAdd.value) {
        formData.value.userName = userStore.userInfo?.empName || "";
        formData.value.createDate = dateUtil().format("YYYY-MM-DD");
        await createBillNo();
        if (props.conId) {
            // 从合同入口进入：回填项目、公司、合同全部信息
            await getConMainData(props.conId, true); // 获取合同信息
            await getConTotal(props.conId); // 获取合同总金额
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
    height: 100%; flex: 1; min-height: 0;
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

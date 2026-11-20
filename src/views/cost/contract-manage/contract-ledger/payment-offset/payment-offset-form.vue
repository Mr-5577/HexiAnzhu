<!-- 请款冲销 表单 -->
<template>
    <div class="basic-form-content">
        <!-- ============ 顶部操作栏 ============ -->
        <BillHeader :title="'请款冲销'" :contract-no="billData.bizNo || ''" :submitter="formData.userName || ''"
            :submit-time="formData.createDate || ''" :status="billData.status || 0" :show-status="true"
            :button-loading="submitLoading" :save-disabled="isReadonly" :submit-disabled="isReadonly"
            :delete-disabled="isReadonly || isAdd" :void-disabled="isReadonly || isAdd" :view-disabled="isAdd"
            @save="handleSave" @submit="handleSubmit" @delete="handleDelete" @void="handleCancel"
            @viewFlow="handleViewProcess" />

        <div class="form-scroll-area">
            <el-form ref="formRef" :disabled="isReadonly" :model="formData" :rules="formRules" label-width="120px"
                class="adapt-form">
                <!-- ====== 卡片：单据信息 ====== -->
                <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
                    @project-change="changeProject" />

                <!-- ====== 卡片：请款冲销事项 ====== -->
                <FormCard id="card-writeoff" icon="🧾" title="请款冲销事项" v-model:collapsed="collapsedCards.writeoff">
                    <el-row :gutter="24">
                        <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
                            <el-form-item prop="srcPaymentId" label="选择冲销请款单" required>
                                <PickInput v-model="formData.srcBizTitle" placeholder="请选择冲销请款单" :readonly="isReadonly"
                                    v-model:model-value-id="formData.srcPaymentId" @pick="openOffsetDialog"
                                    @clear="clearOffset" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="srcBizNo" label="请款单号">
                                <el-input v-model="formData.srcBizNo" placeholder="" disabled />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="offsetDate" label="所属月份" required>
                                <el-date-picker v-model="formData.offsetDate" type="month" value-format="YYYY-MM"
                                    placeholder="请选择所属月份" style="width: 100%" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="feeType" label="费用类型" required>
                                <BaseEnumCascader v-model="formData.feeType" :options="feeTypeOptions" value-key="id"
                                    label-key="finaTypeName" children-key="children" placeholder="请选择费用类型"
                                    :disabled="isReadonly" width="100%" />
                            </el-form-item>
                        </el-col>

                        <el-col :span="24">
                            <el-form-item prop="offsetReason" label="冲销说明">
                                <el-input v-model="formData.offsetReason" type="textarea" :rows="3" maxlength="500"
                                    show-word-limit placeholder="请输入冲销说明" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                    </el-row>
                </FormCard>

                <!-- ====== 卡片：冲销明细 ====== -->
                <FormCard id="card-detail" icon="📋" title="冲销明细" v-model:collapsed="collapsedCards.detail">
                    <div class="detail-toolbar">
                        <el-button type="primary" size="small"
                            v-if="!isAdd && menuStore.hasExactPermission(PERMISSIONS.FINA_ALLOC_NCON_CST)"
                            @click="handleFinaAlloc">
                            财务分摊
                        </el-button>
                    </div>
                    <vxe-editable-table ref="detailTableRef" v-model="regsTable" :columns="detailColumns"
                        :rowKey="'uuid'" :readonly="isReadonly" :show-footer="true" :pagination="false"
                        :minHeight="'200px'" :maxHeight="'300px'" />
                </FormCard>

                <!-- ====== 卡片：相关附件 ====== -->
                <FormCard id="card-annex" icon="📎" title="相关附件" v-model:collapsed="collapsedCards.annex">
                    <el-form-item label="相关附件">
                        <base-upload v-model:file-list="annexFileList" :limit="9" :multiple="false" :showIcon="true"
                            :showTip="true" :unrestricted="true" :accept="''" button-text="选择文件" size="default"
                            :disabled="isReadonly" @success="handleFileSuccess" />
                    </el-form-item>
                </FormCard>
            </el-form>
        </div>

        <!-- ============ 悬浮定位栏 ============ -->
        <FloatNav :items="NAV_CARDS" />
        <!-- 财务分摊 -->
        <FinanceAllocationDialog ref="financeAllocationDialogRef" v-model="financeAllocVisible"
            :bizType="formType.CON_PAY" :bizBillId="billData?.id" :bizId="offsetData?.id" @updateData="loadDetail">
        </FinanceAllocationDialog>
        <!-- 选择可请款冲销列表数据 -->
        <ChoosePayOffsetDialog v-model="payOffsetVisibleDialog" :projId="formData?.projId" :segId="formData?.segId"
            :conId="props.conId" @select="getSelectData"></ChoosePayOffsetDialog>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch, nextTick } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { FormInstance } from "element-plus";
import { v4 as uuidv4 } from "uuid";
import dayjs from "dayjs";
import FloatNav from "@/components/base/base-float-nav.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import FormCard from "@/components/base/base-form-card.vue";
import BaseUpload from "@/components/base/base-upload.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { useUserStore } from "@/stores/user-store";
import { useMenuStore } from "@/stores/menu-store";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { buildTree } from "@/utils/tree";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { formType } from "@/types/form/form-types";
import FinanceAllocationDialog from "@/views/cost/finance-allocation/finance-allocation-dialog.vue";
import ChoosePayOffsetDialog from "@/components/business/choose-payOffset-dialog.vue";
import { PERMISSIONS } from "@/constants/permission";
import { commonApi } from "@/api/cost/common-api";
import { paymentOffsetApi } from "@/api/cost/contract-manage/payment-offset-api";
import { useGoBack } from "@/composables/use-go-back";

defineOptions({ name: "payment-write-off-form" });

interface Props {
    mode?: "add" | "edit" | "detail";
    conId?: number;
    offsetId?: number;
}
const props = withDefaults(defineProps<Props>(), {
    mode: "add",
    conId: undefined,
    offsetId: undefined,
});

const userStore = useUserStore();
const menuStore = useMenuStore();
const { goBack } = useGoBack();
const mode = ref<"add" | "edit" | "detail">(props.mode);
const isAdd = computed(() => mode.value === "add");
const isDetail = computed(() => mode.value === "detail");

const isReadonly = computed(() => {
    if (userStore.isSuperAdmin) return false;
    return isDetail.value || !!billData.value.status;
});

const submitLoading = ref(false);
const payOffsetVisibleDialog = ref(false);
// 表单布局折叠状态
const collapsedCards = reactive({
    writeoff: false,
    detail: false,
    annex: false,
});
// ============ 悬浮导航卡片配置 ============
const NAV_CARDS = [
    { id: "card-writeoff", icon: "🧾", label: "请款冲销事项" },
    { id: "card-detail", icon: "📋", label: "冲销明细" },
    { id: "card-annex", icon: "📎", label: "相关附件" },
];

const billData = ref({
    id: undefined,
    bizTitle: "",
    bizNo: "",
    status: 0,
    bizItemCode: "",
});
const flowBaseData = ref(null);
const flowListData = ref({
    bizItemCode: "",
    wfFlowId: null,
    wfStatus: 0,
    wfTitle: "",
});
const offsetData = ref({
    id: undefined,
    bizType: formType.CON_PAY,
    status: 0,
    bizBillId: undefined, // 冲销单单据ID
    srcPaymentId: undefined, // 被冲销的请款单主表ID
    srcBillId: undefined, // 被冲销的请款单据ID
    offsetAmt: 0, // 冲抵金额合计
    offsetReason: "", // 冲抵说明
    offsetDate: "", // 冲抵日期
})
const financeAllocVisible = ref(false);
const payWaysTable = ref([]); // 支付方式
const regsTable = ref([]); //  实付冲抵明细
const annexFileList = ref([]); // 附件列表
const initFormData = () => ({
    id: undefined,
    status: 0,
    bizTitle: "",
    segId: undefined,
    segName: "",
    segNo: "",
    projId: undefined,
    projName: "",
    compId: undefined,
    compName: "",
    userName: userStore.userInfo?.empName || "",
    createDate: dayjs().format("YYYY-MM-DD"),
    deptName: userStore.userInfo?.deptName || "",
    mguName: userStore.userInfo?.mguName || "",
    // 请款冲销事项
    offsetDate: dayjs().format("YYYY-MM-DD"),          // 所属月份
    feeType: undefined,       // 费用类型
    bizBillId: undefined, // 冲销单单据ID
    srcPaymentId: undefined,         // 被冲销请款单ID
    srcBillId: undefined,         // 被冲销的请款单据ID
    srcBizTitle: "",             // 被冲销请款单的单据标题
    srcBizNo: "",                // 被冲销请款单的单据编号
    offsetReason: "",         // 冲销说明
});
const formData = ref(initFormData());
const formRef = ref<FormInstance>();
const formRules = ref({
    bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
    offsetDate: [{ required: true, message: "请选择所属月份", trigger: "change" }],
    feeType: [{ required: true, message: "请选择费用类型", trigger: "change" }],
    srcPaymentId: [{ required: true, message: "请选择冲销请款单", trigger: "change" }],
});

const feeTypeOptions = ref([])
// 请款类型（冲销信息可编辑列）
const writeOffTypeOptions = [
    { label: "来票冲账", value: 1 },
    { label: "预付款冲账", value: 2 },
    { label: "其他冲账", value: 3 },
];

// 冲销明细列
const detailColumns: any[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    {
        label: "原请款及支付信息",
        children: [
            { prop: "finaSubDesc", label: "摘要", minWidth: 300, editable: false },
            { prop: "finaOrgName", label: "所属组织", minWidth: 150, editable: false },
            { prop: "finaSubName", label: "科目名称", minWidth: 150, editable: false },
            {
                prop: "payAmt", label: "实际请款金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "paidAmt", label: "已付金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "unpaidAmt", label: "未付金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
        ],
    },
    {
        label: "冲销信息",
        children: [
            {
                prop: "writeOffType", label: "冲销类型", minWidth: 150, editable: true, editType: "select",
                optionLabelField: "label", optionValueField: "value", options: writeOffTypeOptions,
            },
            {
                prop: "writeOffAmt", label: "冲销付款金额", minWidth: 150, editable: true, editType: "number",
                min: 0, showSummary: true, formatter: (val: any) => formatThousandWithPlaces(val),
            },
            { prop: "writeOffDate", label: "冲销日期", minWidth: 150, editable: true, editType: "date" },
        ],
    },
];

const handleFileSuccess = (file: any) => {
    annexFileList.value.push(file);
};
// 查询费用类型
const getPayTypeOptions = async (segId: number) => {
    if (!segId) return
    try {
        const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: [segId] });
        if (res.code === 200) {
            feeTypeOptions.value = buildTree(res.data || []);
        }
    } catch (error) {
        console.log(error);
    }
};
const changeProject = (_value: number) => {
    // 清除费用类型相关信息
    formData.value.feeType = undefined;
    feeTypeOptions.value = [];
    clearOffset();
};
const clearOffset = () => {
    formData.value.bizBillId = undefined;
    formData.value.srcPaymentId = undefined;
    formData.value.srcBillId = undefined;
    formData.value.srcBizTitle = "";
    formData.value.srcBizNo = "";
    payWaysTable.value = [];
    regsTable.value = [];
}
const openOffsetDialog = () => {
    // 非超级管理员在详情页不可操作
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (!formData.value.projId) {
        ElMessage.warning("请先选择项目！");
        return;
    }
    payOffsetVisibleDialog.value = true;
};
// 获取选中的数据
const getSelectData = async (data) => {
    if (data && data.length > 0) {
        const [firstData] = data
        formData.value.bizBillId = firstData?.conBillId
        formData.value.srcPaymentId = firstData?.id
        formData.value.srcBizTitle = firstData?.bizTitle
        formData.value.srcBizNo = firstData?.bizNo
        // 获取冲销明细
        getPayOffsetDetail(formData.value.srcPaymentId);
    }
}
// 获取选中的冲销明细数据
const getPayOffsetDetail = async (srcPaymentId: number) => {
    if (!srcPaymentId) return;
    try {
        const res = await paymentOffsetApi.getPayableDetail(srcPaymentId);
        console.log(res, '冲销明细');
        if (res.code === 200 && res.data) {
            const { payWays, payment, regs } = res.data
            payWaysTable.value = payWays || [];
            regsTable.value = regs || [];
        }
    } catch (error) {
        console.log(error);
    }
}
const handleFinaAlloc = () => {
    if (!formData.value.segId) {
        ElMessage.error("请先选择项目");
        return;
    }
    financeAllocVisible.value = true;
};

const loadDetail = async () => {

}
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
const buildParams = () => {
    const params = {
        bill: {
            ...billData.value,
            id: billData.value.id || undefined,
            bizNo: billData.value.bizNo || undefined,
            bizTitle: formData.value.bizTitle,
            bizItemCode: formType.CON_PAY,
            segId: formData.value.segId,
            segName: formData.value.segName,
            segNo: formData.value.segNo,
            projId: formData.value.projId,
            compId: formData.value.compId,
            compName: formData.value.compName,
        },
        offset: {
            id: formData.value.id,
            bizType: formType.CON_PAY,
            status: formData.value.status,
            bizBillId: formData.value.bizBillId,
            srcPaymentId: formData.value.srcPaymentId,
            srcBillId: formData.value.srcBillId,
            offsetDate: formData.value.offsetDate,
            feeType: formData.value.feeType,
            offsetReason: formData.value.offsetReason,
        },
        payWays: payWaysTable.value || [],
        regs: regsTable.value || [],
        annexList: annexFileList.value || [],
    }
    return params;
}
const handleSave = async () => {
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (submitLoading.value) return;
    if (!formRef.value) return;
    try {
        await formRef.value?.validate();
        submitLoading.value = true;
        const params = buildParams();
        console.log('params', params);
    } catch (error) {
        focusFirstError(error as Record<string, any>);
    } finally {
        submitLoading.value = false;
    }
};
const handleSubmit = async () => {
    ElMessage.info("提交（待接入接口）");
};
const handleDelete = async () => {
    ElMessageBox.confirm("确定要删除吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
    }).then(async () => {
        try {
            const res = await paymentOffsetApi.delPayOffset(props.offsetId);
            if (res.code === 200) {
                ElMessage.success("删除成功");
                goBack();
            }
        } catch (error) {
            console.error("删除失败:", error);
        }
    });
};
const handleCancel = async () => {
    ElMessageBox.confirm("确定要作废吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
    }).then(async () => {
        try {
            const res = await paymentOffsetApi.voidPayOffset(props.offsetId);
            if (res.code === 200) {
                ElMessage.success("作废成功");
                goBack();
            }
        } catch (error) {
            console.error("删除失败:", error);
        }
    });
};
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
watch(
    () => formData.value.segId,
    () => {
        if (formData.value.segId) {
            getPayTypeOptions(formData.value.segId);
        }
    },
    { immediate: false },
);
onMounted(async () => {
    if (props.mode === "add") {
        formData.value = initFormData();
        formData.value.userName = userStore.userInfo?.empName || "";
        formData.value.createDate = dayjs().format("YYYY-MM-DD");
        formData.value.offsetDate = dayjs().format("YYYY-MM-DD");
    } else {
        await loadDetail();
    }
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
    padding: 16px 15px;
}

.adapt-form {
    width: 100%;
    margin: 0 auto;

    :deep(.el-form-item) {
        margin-bottom: 16px;
    }
}

.detail-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 10px;
}
</style>
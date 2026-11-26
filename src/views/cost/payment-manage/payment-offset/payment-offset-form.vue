<!-- 请款冲销 表单 -->
<template>
    <div class="basic-form-content">
        <!-- ============ 顶部操作栏 ============ -->
        <BillHeader :title="'请款冲销'" :contract-no="billData.bizNo" :submitter="formData.userName"
            :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
            :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
            :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
            @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" />

        <div class="form-scroll-area">
            <el-form ref="formRef" :disabled="isReadonly" :model="formData" :rules="formRules" label-width="120px"
                class="adapt-form">
                <!-- ====== 卡片：单据信息 ====== -->
                <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
                    @project-change="changeProject" />

                <!-- ====== 卡片：请款冲销事项 ====== -->
                <FormCard id="card-writeoff" icon="🧾" title="请款冲销事项" v-model:collapsed="collapsedCards.writeoff">
                    <el-row :gutter="24">
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="冲销单据类型" prop="bizType">
                                <BaseEnumSelect v-model="formData.bizType" :options="payOffsetTypeEnum" :width="'200px'"
                                    :clearable="false" @change="changeBizType" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="offsetDate" label="所属月份" required>
                                <el-date-picker v-model="formData.offsetDate" type="month" value-format="YYYY-MM"
                                    placeholder="请选择所属月份" style="width: 100%" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                    </el-row>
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
                            <el-form-item prop="finaTypeName" label="费用类型">
                                <el-input v-model="formData.finaTypeName" disabled style="width: 100%" />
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
                    <vxe-editable-table ref="detailTableRef" v-model="detailTable" :columns="detailColumns"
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

        <!-- 选择可请款冲销列表数据 -->
        <ChoosePayOffsetDialog v-model="payOffsetVisibleDialog" :projId="formData?.projId" :segId="formData?.segId"
            :bizType="formData.bizType" @select="getSelectData"></ChoosePayOffsetDialog>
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
import { formatThousandWithPlaces, toBig } from "@/utils/big-number";
import { useUserStore } from "@/stores/user-store";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { formType } from "@/types/form/form-types";
import ChoosePayOffsetDialog from "@/components/business/choose-payOffset-dialog.vue";
import { commonApi } from "@/api/cost/common-api";
import { paymentOffsetApi } from "@/api/cost/payment-manage/payment-offset-api";
import { useGoBack } from "@/composables/use-go-back";
import { offsetTypeEnum, payOffsetTypeEnum } from "@/constants/contract-manage/enums";
import { paymentRequestApi } from "@/api/cost/contract-manage/payment-application-api";
import { cstPaymentApi } from "@/api/cost/non-contract-manage/cst-payment-api";
import { feePaymentApi } from "@/api/cost/non-contract-manage/fee-payment-api";

defineOptions({ name: "payment-write-off-form" });

interface Props {
    mode?: "add" | "edit" | "detail";
    offsetId?: number;
}
const props = withDefaults(defineProps<Props>(), {
    mode: "add",
    offsetId: undefined,
});

const userStore = useUserStore();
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
    conId: undefined,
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
    bizType: "",
    status: 0,
    bizBillId: undefined, // 冲销单单据ID
    srcPaymentId: undefined, // 被冲销的请款单主表ID
    srcBillId: undefined, // 被冲销的请款单据ID
    offsetAmt: 0, // 冲抵金额合计
    offsetReason: "", // 冲抵说明
    offsetDate: "", // 冲抵日期
})
const payWaysTable = ref([]); // 支付方式（保存底稿，与 payWays 结构一致）
const annexFileList = ref([]); // 附件列表
const initFormData = () => ({
    id: undefined,
    status: 0,
    bizType: "", // bizType 为来源类型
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
    bizBillId: undefined, // 冲销单单据ID
    srcPaymentId: undefined,         // 被冲销请款单ID
    srcBillId: undefined,         // 被冲销的请款单据ID
    srcBizTitle: "",             // 被冲销请款单的单据标题
    srcBizNo: "",                // 被冲销请款单的单据编号
    offsetReason: "",         // 冲销说明
    finaTypeName: undefined,       // 费用类型
});
const formData = ref(initFormData());
const formRef = ref<FormInstance>();
const formRules = ref({
    bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
    offsetDate: [{ required: true, message: "请选择所属月份", trigger: "change" }],
    srcPaymentId: [{ required: true, message: "请选择冲销请款单", trigger: "change" }],
});

const detailTable = ref([]); //  冲销明细
const detailTableRef = ref<any>(); // 冲销明细表格实例（用于保存前校验）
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
                prop: "finaSubAmt", label: "请款/应付金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "regPayAmtSum", label: "已付金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                // 计算字段，未付金额 = 请款/应付金额 - 已付金额
                prop: "unpaidAmt", label: "未付金额", minWidth: 150, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
        ],
    },
    {
        label: "冲销信息",
        children: [
            {
                prop: "offsetPaidType", label: "冲销类型", minWidth: 150, editable: true, editType: "select",
                optionLabelField: "label", optionValueField: "value", options: offsetTypeEnum,
                editRules: [{ required: true, message: "请选择冲销类型" }],
            },
            {
                prop: "offsetAmt", label: "冲销付款金额", minWidth: 150, editable: true, editType: "number",
                min: 0, showSummary: true, formatter: (val: any) => formatThousandWithPlaces(val),
                editRules: [
                    { required: true, message: "请输入冲销付款金额" },
                    {
                        validator: ({ cellValue, row }: any) => {
                            const amt = toBig(cellValue);
                            if (!amt.gt(0)) return new Error("金额必须大于 0");
                            if (amt.gt(toBig(row.finaSubAmt))) {
                                return new Error("不能大于请款/应付金额");
                            }
                            return null;
                        },
                    },
                ],
            },
            {
                prop: "offsetDate", label: "冲销日期", minWidth: 150, editable: true, editType: "date",
                editRules: [{ required: true, message: "请选择冲销日期" }],
            },
        ],
    },
];

const handleFileSuccess = (file: any) => {
    annexFileList.value.push(file);
};
// 清除相关信息
const clearOffset = () => {
    // 清除关联的冲销单
    formData.value.finaTypeName = undefined;
    formData.value.srcPaymentId = undefined;
    formData.value.srcBillId = undefined;
    formData.value.srcBizTitle = "";
    formData.value.srcBizNo = "";
    // 清除冲销明细
    payWaysTable.value = [];
    detailTable.value = [];
}
const changeProject = (_value: number) => {
    clearOffset();
};
const changeBizType = () => {
    clearOffset();
}
const openOffsetDialog = () => {
    // 非超级管理员在详情页不可操作
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (!formData.value.projId) {
        ElMessage.warning("请先选择项目！");
        return;
    }
    if (!formData.value.bizType) {
        ElMessage.warning("请先选择冲销类型！");
        return;
    }
    payOffsetVisibleDialog.value = true;
};
// 获取选中的数据
const getSelectData = async (data) => {
    if (data && data.length > 0) {
        const [firstData] = data
        formData.value.srcBillId = firstData?.srcBillId
        formData.value.srcPaymentId = firstData?.id
        formData.value.srcBizTitle = firstData?.bizTitle
        formData.value.srcBizNo = firstData?.bizNo
        formData.value.finaTypeName = firstData?.finaTypeName
        // 获取冲销明细
        const params = {
            id: firstData?.id || undefined,
            srcType: firstData?.srcType || undefined,
        }
        getSrcOffsetDetail(params);
    }
}
// 拍平：一行 = 一个 finaDs；展开原字段携带 pmWayId/id 用于回写，unpaidAmt 是计算字段
const flattenToDetailRows = (payWays: any[] = []) => {
    const rows: any[] = [];
    payWays.forEach((item: any) => {
        (item.finaDs || []).forEach((fi: any) => {
            rows.push({
                ...fi,
                unpaidAmt: toBig(fi.finaSubAmt || 0).minus(toBig(fi.regPayAmtSum || 0)).toNumber(),
                offsetPaidType: fi.offsetPaidType ?? null,
                offsetAmt: fi.offsetAmt ?? 0,
                offsetDate: fi.offsetDate ?? dayjs().format("YYYY-MM-DD"),
                uuid: uuidv4(),
            });
        });
    });
    return rows;
};

// 回写：按 pmWayId 找到 payWay、再按 fina id 找到明细，写回三个编辑字段
const writeBackToPayWays = () => {
    detailTable.value.forEach((row: any) => {
        const payWay = payWaysTable.value.find((pw: any) => pw.id === row.pmWayId);
        const fina = payWay?.finaDs?.find((f: any) => f.id === row.id);
        if (!fina) return;
        fina.offsetPaidType = row.offsetPaidType;
        fina.offsetAmt = row.offsetAmt;
        fina.offsetDate = row.offsetDate;
    });
};
// 来源类型 → 明细数组字段名
const PAY_WAYS_FIELD_MAP: Record<string, string> = {
    CON_PAY: "conPayWays",   // 合同请款
    NCON_CST: "nconPayWays", // 非合同请款
    NCON_FEE: "nconPayWays", // 费用报销
};
// 获取选中的冲销明细数据
const getSrcOffsetDetail = async (params: { id: number, srcType: string }) => {
    try {
        const res = await paymentOffsetApi.getSrcPayDetail(params);
        if (res.code === 200 && res.data) {
            const field = PAY_WAYS_FIELD_MAP[params.srcType || ""];
            const payWays = field ? (res.data[field] || []) : [];
            payWaysTable.value = payWays;       // 保存底稿，结构保持不变
            detailTable.value = flattenToDetailRows(payWays); // 明细表可编辑视图
        }
    } catch (error) {
        console.log(error);
    }
}
// 获取详情数据
const loadDetail = async () => {
    if (!props.offsetId) return;
    try {
        const res = await paymentOffsetApi.getPayOffsetDetail({
            id: props.offsetId,
            isWithFlow: true,
        });
        if (res.code === 200 && res.data) {
            await backfillData(res.data);
        }
    } finally {
        // 等本轮响应式更新
        await nextTick();
    }
}
const backfillData = async (data) => {
    const { offset, flowBase, flowList, annexList } = data;
    offsetData.value = { ...offsetData.value, ...offset };
    flowBaseData.value = { ...flowBaseData.value, ...flowBase };
    flowListData.value = { ...flowListData.value, ...flowList };
    // 合同请款用 conBill/conPayWays；非合同请款与费用报销用 nconBill/nconPayWays
    const isConPay = offset.bizType === "CON_PAY";
    const isCstPay = offset.bizType === "NCON_CST";
    const isFeePay = offset.bizType === "NCON_FEE";
    billData.value = { ...billData.value, ...(isConPay ? data.conBill : data.nconBill) };
    payWaysTable.value = isConPay ? data.conPayWays || [] : data.nconPayWays || [];
    detailTable.value = flattenToDetailRows(payWaysTable.value)
    if (isConPay) {
        formData.value.finaTypeName = data.conPayment?.finaTypeName;
    }
    if (isCstPay) {
        formData.value.finaTypeName = data.nconCstPayment?.finaTypeName;
    }
    if (isFeePay) {
        formData.value.finaTypeName = data.nconFeePayment?.finaTypeName;
    }
    formData.value.status = billData.value.status;
    formData.value.bizTitle = billData.value.bizTitle;
    formData.value.segId = flowBase.segId;
    formData.value.segName = flowBase.segName;
    formData.value.segNo = flowBase.segNo;
    formData.value.projId = flowBase.projId;
    formData.value.projName = flowBase.projName;
    formData.value.compId = flowBase.compId;
    formData.value.deptName = flowBase.deptName;
    formData.value.mguName = flowBase.mguName;
    formData.value.userName = flowBase.userName;
    formData.value.createDate = offset.createDate || "";

    formData.value.id = offset.id;
    formData.value.bizBillId = offset.bizBillId;
    formData.value.srcPaymentId = offset.srcPaymentId;
    formData.value.srcBillId = offset.srcBillId;
    formData.value.offsetReason = offset.offsetReason;
    formData.value.offsetDate = offset.offsetDate;
    formData.value.bizType = offset.bizType;

    annexFileList.value = annexList || [];

    // 1. 映射表：bizType -> 请求函数
    const fetchDetailMap: Record<string, (id: number) => Promise<any>> = {
        CON_PAY: (id) => paymentRequestApi.getPayDetail({ id, isWithFlow: false }), // 合同请款详情
        NCON_CST: (id) => cstPaymentApi.getCstPaymentDetail({ id, isWithFlow: false }), // 非合同请款详情
        NCON_FEE: (id) => feePaymentApi.geFeePaymentDetail({ id, isWithFlow: false }), // 费用报销详情
    };
    const fetchDetail = fetchDetailMap[offset.bizType];
    if (fetchDetail) {
        const res = await fetchDetail(offset.srcPaymentId);
        if (res.code === 200 && res.data) {
            const { bill, payment } = res.data;
            formData.value.srcBizTitle = bill.bizTitle;
            formData.value.srcBizNo = bill.bizNo;
        }
    }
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
    // 保存前把明细表编辑值回写到 payWays 结构
    writeBackToPayWays();
    const bill = {
        ...billData.value,
        bizTitle: formData.value.bizTitle,
        bizItemCode: formType.PAY_OFFSET,
        segId: formData.value.segId,
        segName: formData.value.segName,
        segNo: formData.value.segNo,
        projId: formData.value.projId,
        compId: formData.value.compId,
        compName: formData.value.compName,
    }
    const offset = {
        id: formData.value.id,
        bizType: formData.value.bizType,
        status: formData.value.status || 0,
        bizBillId: formData.value.bizBillId,
        srcPaymentId: formData.value.srcPaymentId,
        srcBillId: formData.value.srcBillId,
        offsetDate: dayjs(formData.value.offsetDate).format("YYYY-MM-DD"),
        offsetReason: formData.value.offsetReason,
        srcBizNo: formData.value.srcBizNo,
        srcBizTitle: formData.value.srcBizTitle,
    }
    // 合同请款用 conBill/conPayWays；非合同请款与费用报销用 nconBill/nconPayWays
    const isConPay = formData.value.bizType === "CON_PAY";
    const params = {
        ...(isConPay ? { conBill: bill } : { nconBill: bill }),
        [isConPay ? "conPayWays" : "nconPayWays"]: payWaysTable.value || [],
        offset: offset,
        annexList: annexFileList.value || [],
        regs: [],
    }
    return params;
}
// 统一校验：表单 + 冲销明细表，全部通过返回 true
const validateAll = async () => {
    if (submitLoading.value) return false;
    if (!formRef.value) return false;
    try {
        await formRef.value.validate();
    } catch (error) {
        focusFirstError(error as Record<string, any>);
        return false;
    }
    if (detailTable.value.length === 0) {
        ElMessage.error("暂无冲销明细数据！");
        return false;
    }
    const errMap = await detailTableRef.value?.validate?.(true);
    if (errMap) {
        ElMessage.error("请检查冲销明细的必填项与金额");
        return false;
    }
    return true;
};
const handleSave = async () => {
    if (submitLoading.value) return;
    if (!(await validateAll())) return;
    try {
        submitLoading.value = true;
        const params = buildParams();
        console.log("保存参数", params);
        try {
            const res = await paymentOffsetApi.savePayOffset(params);
            if (res.code === 200 && res.data) {
                formData.value.id = res.data;
                ElMessage.success("保存成功");
            }
        } catch (error) {
            console.error("保存失败:", error);
        } finally {
            submitLoading.value = false;
        }
    } finally {
        submitLoading.value = false;
    }
};
const handleSubmit = async () => {
    if (submitLoading.value) return;
    if (!(await validateAll())) return;
    try {
        submitLoading.value = true;
        const params = buildParams();
        console.log('提交', params);
        const res = await paymentOffsetApi.submitPayOffset(params);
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
// 生成单据编号
const createBillNo = async () => {
    try {
        const conRes = await commonApi.getBillNo({ bizType: formType.PAY_OFFSET });
        if (conRes.code === 200) {
            billData.value.bizNo = conRes.data;
        }
    } catch (error) {
        console.error("生成合同编号失败:", error);
    }
};

onMounted(async () => {
    if (props.mode === "add") {
        await createBillNo();
        formData.value = initFormData();
        formData.value.userName = userStore.userInfo?.empName || "";
        formData.value.createDate = dayjs().format("YYYY-MM-DD");
        formData.value.offsetDate = dayjs().format("YYYY-MM");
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
</style>
<!-- 请款冲销 表单 -->
<template>
    <div class="basic-form-content">
        <!-- ============ 顶部操作栏 ============ -->
        <BillHeader :title="'请款冲销'" :contract-no="billData.bizNo" :submitter="formData.userName"
            :submit-time="formData.createDate" :status="billData.status" :button-loading="submitLoading"
            :save-disabled="isReadonly" :submit-disabled="isReadonly" :delete-disabled="isReadonly || isAdd"
            :void-disabled="isReadonly || isAdd" :view-disabled="isAdd" @save="handleSave" @submit="handleSubmit"
            @delete="handleDelete" @void="handleCancel" @viewFlow="handleViewProcess" @archiving="handleArchiving" />

        <div class="form-scroll-area">
            <el-form ref="formRef" :disabled="isReadonly" :model="formData" :rules="formRules" label-width="120px"
                class="adapt-form">
                <!-- ====== 卡片：单据信息 ====== -->
                <BillInfo v-model="formData" :status="billData?.status || 0" :disabled="isReadonly"
                    @project-change="changeProject" />

                <!-- ====== 卡片：请款冲销事项 ====== -->
                <FormCard id="card-writeoff" icon="🧾" title="请款冲销事项" v-model:collapsed="collapsedCards.writeoff">
                    <template #header-action>
                        <el-button type="primary" plain size="small" :loading="refreshing" @click.stop="refreshSrcData">
                            刷新
                        </el-button>
                    </template>
                    <el-row :gutter="24">
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item label="冲销单据类型" prop="srcBizType" required>
                                <BaseEnumSelect v-model="formData.srcBizType" :options="payOffsetTypeEnum"
                                    :width="'100%'" :clearable="false" :filterable="false" :disabled="isReadonly"
                                    @change="changeBizType" />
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
                            <el-form-item prop="srcFinaTypeName" label="费用类型">
                                <el-input v-model="formData.srcFinaTypeName" disabled style="width: 100%" />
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
                        :rowKey="'id'" :readonly="isReadonly" :show-footer="true" :pagination="false"
                        :minHeight="'200px'" :maxHeight="'300px'">
                        <template #actions="{ row }">
                            <el-button link type="danger" :disabled="isReadonly"
                                @click="handleRemoveDetail(row)">移除</el-button>
                        </template>
                    </vxe-editable-table>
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
            :srcBizType="formData.srcBizType" @select="getSelectData"></ChoosePayOffsetDialog>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch, nextTick } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import type { FormInstance } from "element-plus";
import dayjs from "dayjs";
import FloatNav from "@/components/base/base-float-nav.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import FormCard from "@/components/base/base-form-card.vue";
import BaseUpload from "@/components/base/base-upload.vue";
import { formatThousandWithPlaces, toBig } from "@/utils/big-number";
import { useUserStore } from "@/stores/user-store";
import { useOaSubmit } from "@/composables/use-oa-submit";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { formType } from "@/types/form/form-types";
import ChoosePayOffsetDialog from "@/components/business/choose-payOffset-dialog.vue";
import { commonApi } from "@/api/cost/common-api";
import { paymentOffsetApi } from "@/api/cost/payment-manage/payment-offset-api";
import { useGoBack } from "@/composables/use-go-back";
import { offsetTypeEnum, payOffsetTypeEnum } from "@/constants/contract-manage/enums";
import { useOaApproval } from "@/composables/use-oa-approval";
import { useBillArchive } from "@/composables/use-bill-archive";
const { openApproval } = useOaApproval();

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
const { skipOaSubmit } = useOaSubmit();
const { goBack } = useGoBack();
const mode = ref<"add" | "edit" | "detail">(props.mode);
const isAdd = computed(() => mode.value === "add");
const isDetail = computed(() => mode.value === "detail");

const isReadonly = computed(() => {
    if (userStore.isSuperAdmin) return false;
    return isDetail.value || !!billData.value.status;
});

const submitLoading = ref(false);
const refreshing = ref(false); // 刷新源请款单数据中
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
    bizItemCode: formType.PAY_OFFSET,
});
const flowBaseData = ref(null);
const flowListData = ref({
    bizItemCode: "",
    wfFlowId: null,
    wfStatus: 0,
    wfTitle: "",
});
const payWaysTable = ref([]); // 支付方式（保存底稿，与 payWays 结构一致）
const annexFileList = ref([]); // 附件列表
const initFormData = () => ({
    id: undefined,
    status: 0,
    srcBizType: "", // srcBizType 为来源类型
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
    srcFinaTypeId: undefined,        // 费用类型ID
    srcFinaTypeName: undefined,       // 费用类型
});
const formData = ref(initFormData());
const formRef = ref<FormInstance>();
const formRules = ref({
    bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
    srcBizType: [{ required: true, message: "请选择冲销类型", trigger: "change" }],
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
                prop: "payableAmt", label: "请款金额", minWidth: 150, editable: false, showSummary: true,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "paidAmt", label: "已付金额", minWidth: 150, editable: false, showSummary: true,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "unpaidAmt", label: "未付金额", minWidth: 150, editable: false, showSummary: true,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
        ],
    },
    {
        label: "冲销信息",
        children: [
            {
                prop: "offsetPaidType", label: "冲销类型", minWidth: 150, editable: true, editType: "select", filterable: false,
                optionLabelField: "label", optionValueField: "value", options: offsetTypeEnum, placeholder: "请选择冲销类型",
                editRules: [{ required: true, message: "请选择冲销类型" }],
            },
            {
                prop: "offsetAmt", label: "冲销金额", minWidth: 150, editable: true, editType: "number",
                showSummary: true, formatter: (val: any) => formatThousandWithPlaces(val),
                editRules: [
                    { required: true, message: "请输入冲销金额" },
                    {
                        validator: ({ cellValue, row }: any) => {
                            // 空值交给 required 提示，避免重复报错
                            if (cellValue === null || cellValue === undefined || cellValue === "") return null;
                            const amt = toBig(cellValue);
                            // if (!amt.gt(0)) return new Error("金额必须大于 0");
                            if (amt.isNaN()) return new Error("请输入正确的冲销金额");
                            // 不能为 0，允许负数
                            if (amt.eq(0)) return new Error("冲销金额不能为 0");
                            // 按冲销类型校验上限：0-请款及付款冲销，1-请款冲销，2-付款冲销
                            const paidType = Number(row.offsetPaidType);
                            // 上限一律取「可再冲销额度」：
                            // offsetableAmt = 分摊金额 − 其他单已生效应付冲销
                            // regOffsetableAmt = 实付毛额 − 其他单已生效实付冲销
                            // 未付上限 = 两者之差
                            const offsetable = toBig(
                                row.offsetableAmt ?? row.payableAmt ?? row.finaSubAmt ?? 0,
                            );
                            const regOffsetable = toBig(row.regOffsetableAmt ?? 0);
                            const unpaidOffsetable = offsetable.minus(regOffsetable);
                            if (paidType === 2) {
                                if (amt.gt(regOffsetable)) return new Error("冲销金额不能大于可冲销实付金额");
                            } else if (paidType === 1) {
                                if (amt.gt(unpaidOffsetable)) return new Error("冲销金额不能大于可冲销未付金额");
                            } else if (paidType === 0) {
                                // 应付部分同样受限于可再冲销应付，用请款金额会放过已被其他冲销单冲销的部分
                                if (amt.gt(offsetable)) return new Error("冲销金额不能大于剩余可冲销金额");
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
    { label: "操作", width: 90, fixed: "right", slots: { default: "actions" }, editable: false },
];

const handleFileSuccess = (file: any) => {
    annexFileList.value.push(file);
};
// 清除相关信息
const clearOffset = () => {
    // 清除关联的冲销单
    formData.value.srcFinaTypeId = undefined;
    formData.value.srcFinaTypeName = undefined;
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
    if (!formData.value.srcBizType) {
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
        formData.value.srcFinaTypeId = firstData?.finaTypeId
        formData.value.srcFinaTypeName = firstData?.finaTypeName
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
                // 请款金额 = 应付净额快照（后端 payableAmt，失效时已回退实时）；老接口无该字段时回退毛分摊金额
                payableAmt: fi.payableAmt ?? fi.finaSubAmt ?? 0,
                // 已付金额 = 已付净额快照（后端 paidAmt）；老接口无该字段时回退实付累计
                paidAmt: fi.paidAmt ?? fi.regPayAmtSum ?? 0,
                // 未付后端口径：应付净额 − 已付净额；后端已返回 unpaidAmt，这里只做老接口兜底
                unpaidAmt: fi.unpaidAmt ?? toBig(fi.payableAmt ?? fi.finaSubAmt ?? 0)
                    .minus(toBig(fi.paidAmt ?? fi.regPayAmtSum ?? 0))
                    .toNumber(),
                offsetPaidType: fi.offsetPaidType ?? undefined,
                offsetAmt: fi.offsetAmt ?? 0,
                offsetDate: fi.offsetDate ?? dayjs().format("YYYY-MM-DD"),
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

/**
 * 移除冲销明细：展示表与底稿同步剔除，保证该行既不显示也不提交
 * 行身份统一用 pmWayId（payWay.id）+ fina.id，与 rowKey、writeBackToPayWays 一致
 */
const handleRemoveDetail = async (row: any) => {
    try {
        await ElMessageBox.confirm(
            `确定移除该条冲销明细？`,
            "移除确认",
            { type: "warning", confirmButtonText: "确定", cancelButtonText: "取消" },
        );
    } catch {
        return;
    }

    // 展示表：重新赋值触发 vxe 刷新（组件 watch 的是数组引用，splice 不生效）
    detailTable.value = detailTable.value.filter((item: any) => item.id !== row.id);

    // 底稿：摘掉对应 finaDs；该支付方式下没有明细了，整条剔除，避免提交空壳对象
    payWaysTable.value = payWaysTable.value
        .map((pw: any) =>
            pw.id === row.pmWayId
                ? { ...pw, finaDs: (pw.finaDs || []).filter((f: any) => f.id !== row.id) }
                : pw,
        )
        .filter((pw: any) => (pw.finaDs || []).length > 0);
};
// 来源类型 → 明细数组字段名
const PAY_WAYS_FIELD_MAP: Record<string, string> = {
    CON_PAY: "conPayWays",   // 合同请款
    NCON_CST: "nconPayWays", // 非合同请款
    NCON_FEE: "nconPayWays", // 费用报销
};
/**
 * 判断分摊行是否还有可冲销额度
 * - offsetableAmt    = 分摊金额 − 其他单已生效应付冲销（还能冲多少应付）
 * - regOffsetableAmt = 实付毛额 − 其他单已生效实付冲销（还能冲多少实付）
 * 两者同时为 0，说明该分摊行已被冲销完毕，不再展示给用户
 */
const hasOffsetable = (fi: any): boolean => {
    // 老接口不返回可冲额度字段时，回退到应付净额 / 分摊金额
    const offsetable = toBig(fi.offsetableAmt ?? fi.payableAmt ?? fi.finaSubAmt ?? 0);
    const regOffsetable = toBig(fi.regOffsetableAmt ?? 0);
    return !(offsetable.isZero() && regOffsetable.isZero());
};

/**
 * 过滤掉已冲销完毕的分摊行
 * - 明细层：按可冲销额度过滤 finaDs
 * - 支付方式层：finaDs 被清空的 payWay 整条剔除，避免提交 finaDs: [] 的空壳对象
 * 返回值同时用于展示（detailTable）和底稿（payWaysTable），保证「看到的 = 提交的」
 */
const filterOffsetablePayWays = (payWays: any[] = []) =>
    payWays
        .map((pw: any) => ({
            ...pw,
            finaDs: (pw.finaDs || []).filter(hasOffsetable),
        }))
        .filter((pw: any) => (pw.finaDs || []).length > 0);

// 获取选中的冲销明细数据
const getSrcOffsetDetail = async (params: { id: number, srcType: string }) => {
    try {
        const res = await paymentOffsetApi.getSrcPayDetail(params);
        if (res.code === 200 && res.data) {
            const field = PAY_WAYS_FIELD_MAP[params.srcType || ""];
            const payWays = field ? (res.data[field] || []) : [];
            // 把 finaDs 里已冲销完毕（无剩余可冲销额度）的数据过滤掉，底稿与展示共用同一份
            const filterPayWays = filterOffsetablePayWays(payWays);
            payWaysTable.value = filterPayWays;       // 保存底稿（已过滤，结构保持不变）
            detailTable.value = flattenToDetailRows(filterPayWays); // 明细表可编辑视图
            // 过滤后无可冲销明细：明确提示，避免用户误以为选单失败
            if (!detailTable.value.length) {
                ElMessage.warning("无可冲销数据！");
            }
            // 原单分摊金额被重新分摊后「请款金额」快照失效：后端已回退实时值并打标，这里提示财务核对
            if (filterPayWays.some((pw: any) => (pw.finaDs || []).some((f: any) => f.snapshotStale))) {
                ElMessage.warning("原请款单的分摊金额已调整，请款金额已按最新分摊回显，请核对冲销金额");
            }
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
    const { bill, flowBase, flowList, annexList } = data;
    billData.value = { ...billData.value, ...bill };
    flowBaseData.value = { ...flowBaseData.value, ...flowBase };
    flowListData.value = { ...flowListData.value, ...flowList };
    // 合同请款用 conBill/conPayWays；非合同请款与费用报销用 nconBill/nconPayWays
    const isConPay = bill.srcBizType === "CON_PAY";
    const isCstPay = bill.srcBizType === "NCON_CST";
    const isFeePay = bill.srcBizType === "NCON_FEE";
    payWaysTable.value = isConPay ? data.conPayWays || [] : data.nconPayWays || [];
    detailTable.value = flattenToDetailRows(payWaysTable.value)

    formData.value.id = bill.id;
    formData.value.status = bill.status;
    formData.value.bizTitle = bill.bizTitle;
    formData.value.createDate = bill.createDate || "";
    formData.value.segId = flowBase.segId;
    formData.value.segName = flowBase.segName;
    formData.value.segNo = flowBase.segNo;
    formData.value.projId = flowBase.projId;
    formData.value.projName = flowBase.projName;
    formData.value.compId = flowBase.compId;
    formData.value.deptName = flowBase.deptName;
    formData.value.mguName = flowBase.mguName;
    formData.value.userName = flowBase.userName;

    formData.value.srcBizType = bill.srcBizType;
    formData.value.srcPaymentId = bill.srcPaymentId;
    formData.value.srcBillId = bill.srcBillId;
    formData.value.srcBizNo = bill.srcBizNo;
    formData.value.srcBizTitle = bill.srcBizTitle;
    formData.value.srcFinaTypeId = bill.srcFinaTypeId;
    formData.value.srcFinaTypeName = bill.srcFinaTypeName;
    formData.value.offsetReason = bill.offsetReason;
    formData.value.offsetDate = bill.offsetDate;

    annexFileList.value = annexList || [];

}
// ===== 刷新源请款单：服务端字段用最新值，用户已填的冲销类型/金额/日期保留 =====
// 行身份用「支付方式id + 明细id」，刷新前后靠它把新旧两边的行对上
const detailRowKey = (row: any) => `${row?.pmWayId}|${row?.id}`;

const refreshSrcData = async () => {
    const { srcPaymentId, srcBizType } = formData.value;
    if (!srcPaymentId || !srcBizType) {
        ElMessage.warning("请先选择冲销请款单！");
        return;
    }
    refreshing.value = true;
    try {
        const res = await paymentOffsetApi.getSrcPayDetail({
            id: srcPaymentId,
            srcType: srcBizType,
        });
        if (res.code !== 200 || !res.data) {
            ElMessage.error("获取最新请款单数据失败，请稍后重试");
            return;
        }
        // 获取最新的对应支付方式明细数组（同步过滤已冲销完毕的分摊行，刷新后不再冒出来）
        const payWays = filterOffsetablePayWays(res.data[PAY_WAYS_FIELD_MAP[srcBizType]] || []);
        // 旧行按行身份建映射，供下面把用户填过的冲销信息搬回来
        const oldRows = new Map(
            detailTable.value.map((row: any) => [detailRowKey(row), row]),
        );

        payWaysTable.value = payWays;
        detailTable.value = flattenToDetailRows(payWays).map((row: any) => {
            const old: any = oldRows.get(detailRowKey(row));
            // 请款金额/已付金额等以最新数据为准；冲销三要素沿用旧行
            // 匹配不到 = 源单新增的明细，冲销信息留空待填
            return old
                ? {
                    ...row,
                    offsetPaidType: old.offsetPaidType,
                    offsetAmt: old.offsetAmt,
                    offsetDate: old.offsetDate,
                }
                : row;
        });
        writeBackToPayWays(); // 保留的冲销信息同步回底稿，保证保存/提交取到同一份数据
    } catch (error) {
        console.error("获取源请款详情失败:", error);
    } finally {
        refreshing.value = false;
    }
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
    bizItemCode: formType.PAY_OFFSET,
    billData,
    formData,
    isAdd,
    onSuccess: loadDetail,
});

const buildParams = () => {
    // 保存前把明细表编辑值回写到 payWays 结构
    writeBackToPayWays();
    const bill = {
        ...billData.value,
        id: formData.value.id || undefined,
        bizItemCode: formType.PAY_OFFSET,
        bizTitle: formData.value.bizTitle,
        segId: formData.value.segId,
        segName: formData.value.segName,
        segNo: formData.value.segNo,
        projId: formData.value.projId,
        compId: formData.value.compId,

        srcBizType: formData.value.srcBizType,
        srcPaymentId: formData.value.srcPaymentId,
        srcBillId: formData.value.srcBillId,
        srcBizNo: formData.value.srcBizNo,
        srcBizTitle: formData.value.srcBizTitle,
        srcFinaTypeId: formData.value.srcFinaTypeId,
        srcFinaTypeName: formData.value.srcFinaTypeName,
        offsetReason: formData.value.offsetReason,
        offsetDate: dayjs(formData.value.offsetDate).format("YYYY-MM-DD"),
    }
    // 合同请款用 conBill/conPayWays；非合同请款与费用报销用 nconBill/nconPayWays
    const isConPay = formData.value.srcBizType === "CON_PAY";
    const params = {
        bill: bill,
        [isConPay ? "conPayWays" : "nconPayWays"]: payWaysTable.value || [],
        annexList: annexFileList.value || [],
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
    // 更新冲销明细表
    // await refreshSrcData();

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
        if (skipOaSubmit.value) {
            const saveRes = await paymentOffsetApi.savePayOffset(params);
            if (saveRes.code === 200 && saveRes.data) {
                formData.value.id = saveRes.data;
                ElMessage.success("保存成功（测试环境不提交OA）");
                await loadDetail();
            }
            return;
        }
        const res = await paymentOffsetApi.submitPayOffset(params);
        if (res.code === 200 && res.data) {
            ElMessage.success("提交成功,已发起审批！");
            await openApproval(res.data, { delay: 800, rethrow: true });
            goBack();
        }
    } finally {
        submitLoading.value = false;
    }
};
const handleDelete = async () => {
    await confirmAction({
        message: "确定要删除吗？",
        successMessage: "删除成功",
        errorMessage: false,
        action: () => paymentOffsetApi.delPayOffset(props.offsetId),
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
        action: () => paymentOffsetApi.voidPayOffset(props.offsetId),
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
<!-- 非合同请款-请款冲销 表单 -->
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
                            <el-form-item prop="payId" label="选择冲销请款单" required>
                                <PickInput v-model="formData.payTitle" placeholder="请选择付款合同" :readonly="isReadonly"
                                    v-model:model-value-id="formData.payId" @pick="openMainConDialog" />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="payNo" label="请款单号">
                                <el-input v-model="formData.payNo" placeholder="" disabled />
                            </el-form-item>
                        </el-col>
                        <el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6">
                            <el-form-item prop="belongMonth" label="所属月份" required>
                                <el-date-picker v-model="formData.belongMonth" type="month" value-format="YYYY-MM"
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
                            <el-form-item prop="writeOffDesc" label="冲销说明">
                                <el-input v-model="formData.writeOffDesc" type="textarea" :rows="3" maxlength="500"
                                    show-word-limit placeholder="请输入冲销说明" :disabled="isReadonly" />
                            </el-form-item>
                        </el-col>
                    </el-row>
                </FormCard>

                <!-- ====== 卡片：冲销明细 ====== -->
                <FormCard id="card-detail" icon="📋" title="冲销明细" v-model:collapsed="collapsedCards.detail">
                    <div class="detail-toolbar">
                        <el-button type="primary" size="small" :disabled="isReadonly" @click="handleCostAlloc">
                            财务分摊
                        </el-button>
                    </div>
                    <vxe-editable-table ref="detailTableRef" v-model="detailList" :columns="detailColumns"
                        :rowKey="'uuid'" :readonly="isReadonly" :show-footer="true" :pagination="false"
                        :minHeight="'150px'" :maxHeight="'400px'" />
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
    </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance } from "element-plus";
import { v4 as uuidv4 } from "uuid";
import FloatNav from "@/components/base/base-float-nav.vue";
import BillHeader from "@/components/business/bill-components/bill-header.vue";
import BillInfo from "@/components/business/bill-components/bill-info.vue";
import FormCard from "@/components/base/base-form-card.vue";
import BaseUpload from "@/components/base/base-upload.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { useUserStore } from "@/stores/user-store";
import { dateUtil } from "@/utils/date-util";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { buildTree } from "@/utils/tree";
import PickInput from "@/components/base/base-pick-input.vue";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";
import { watch } from "vue";

defineOptions({ name: "cstpayment-offset-form" });

interface Props {
    mode?: "add" | "edit" | "detail";
    offsetId?: number;
}
const props = withDefaults(defineProps<Props>(), {
    mode: "add",
    offsetId: undefined,
});

const userStore = useUserStore();

const mode = ref<"add" | "edit" | "detail">(props.mode);
const isAdd = computed(() => mode.value === "add");
const isDetail = computed(() => mode.value === "detail");

const isReadonly = computed(() => {
    if (userStore.isSuperAdmin) return false;
    return isDetail.value || !!billData.value.status;
});

const submitLoading = ref(false);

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
    createDate: dateUtil().format("YYYY-MM-DD"),
    deptName: userStore.userInfo?.deptName || "",
    mguName: userStore.userInfo?.mguName || "",
    // 请款冲销事项
    belongMonth: "",          // 所属月份
    feeType: undefined,       // 费用类型
    payId: undefined,         // 冲销请款单ID
    payTitle: "",             // 冲销请款单标题（展示用）
    payNo: "",                // 请款单号
    writeOffDesc: "",         // 冲销说明
});
const formData = ref(initFormData());

const formRef = ref<FormInstance>();
const formRules = ref({
    bizTitle: [{ required: true, message: "请输入标题", trigger: "blur" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    compId: [{ required: true, message: "请选择公司", trigger: "change" }],
    belongMonth: [{ required: true, message: "请选择所属月份", trigger: "change" }],
    feeType: [{ required: true, message: "请选择费用类型", trigger: "change" }],
    payId: [{ required: true, message: "请选择冲销请款单", trigger: "change" }],
});

const feeTypeOptions = ref([])
// 请款类型（冲销信息可编辑列）
const writeOffTypeOptions = [
    { label: "来票冲账", value: 1 },
    { label: "预付款冲账", value: 2 },
    { label: "其他冲账", value: 3 },
];

// 冲销明细列表
const detailTableRef = ref();
const detailList = ref([]);
const detailColumns: any[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    {
        label: "原请款及支付信息",
        children: [
            { prop: "payDesc", label: "摘要", minWidth: 300, editable: false },
            { prop: "orgName", label: "所属组织", width: 150, editable: false },
            { prop: "subjectName", label: "科目名称", width: 150, editable: false },
            {
                prop: "payAmt", label: "实际请款金额", width: 130, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "paidAmt", label: "已付金额", width: 130, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
            {
                prop: "unpaidAmt", label: "未付金额", width: 130, editable: false,
                formatter: (val: any) => formatThousandWithPlaces(val),
            },
        ],
    },
    {
        label: "冲销信息",
        children: [
            {
                prop: "writeOffType", label: "冲销类型", width: 140, editable: true,
                editType: "select",
                options: writeOffTypeOptions,
                optionLabelField: "label",
                optionValueField: "value",
            },
            {
                prop: "writeOffAmt", label: "冲销付款金额", width: 150, editable: true, editType: "number",
                min: 0, showSummary: true, formatter: (val: any) => formatThousandWithPlaces(val),
            },
            { prop: "writeOffDate", label: "冲销日期", width: 150, editable: true, editType: "date" },
        ],
    },
];

const annexFileList = ref<any[]>([]);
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
};

const openPayDialog = () => {
    // 实际：打开「选择请款单」弹窗
    ElMessage.info("打开选择请款单弹窗（待接入）");
};
const openMainConDialog = () => {
    // 非超级管理员在详情页不可操作
    if (!userStore.isSuperAdmin && isDetail.value) return;
    if (!formData.value.projId) {
        ElMessage.warning("请先选择项目！");
        return;
    }
    // mainConDialogVisible.value = true;
};

const handleCostAlloc = () => {
    // 实际：打开财务分摊弹窗
    ElMessage.info("打开财务分摊弹窗（待接入）");
};

const loadDetail = async () => {

}

const handleSave = async () => {
    try {
        await formRef.value?.validate();
        ElMessage.success("保存成功（待接入接口）");
    } catch {
        /* 校验失败 */
    }
};
const handleSubmit = async () => {
    ElMessage.info("提交（待接入接口）");
};
const handleDelete = async () => {
    ElMessage.info("删除（待接入接口）");
};
const handleCancel = async () => {
    ElMessage.info("作废（待接入接口）");
};
const handleViewProcess = async () => {
    ElMessage.info("查看流程（待接入接口）");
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
    formData.value.userName = userStore.userInfo?.empName || "";
    formData.value.createDate = dateUtil().format("YYYY-MM-DD");
    formData.value.belongMonth = dateUtil().format("YYYY-MM-DD");
    if (props.mode === "add") {
        initFormData();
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
<!-- 新增/编辑 代理 -->
<template>
    <base-modal v-model="dialogVisible" :title="dialogTitle" width="1000px" :top="'10vh'"
        :confirm-loading="submitLoading" @confirm="handleSubmit" @cancel="handleClose">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px" class="agent-form">
            <el-row :gutter="24">
                <el-col :span="12">
                    <el-form-item prop="principalId" label="被代理人" required>
                        <EmpCascader v-model="formData.principalId" :isIncludeLeave="true" placeholder="请选择被代理人"
                            @change="handleChangeEmp" />
                    </el-form-item>
                </el-col>

                <el-col :span="12">
                    <el-form-item prop="agentId" label="代理人" required>
                        <EmpCascader v-model="formData.agentId" placeholder="请选择代理人" />
                    </el-form-item>
                </el-col>

                <el-col :span="12">
                    <el-form-item prop="isEnable" label="是否启用">
                        <el-radio-group v-model="formData.isEnable">
                            <el-radio :value="true">启用</el-radio>
                            <el-radio :value="false">停用</el-radio>
                        </el-radio-group>
                    </el-form-item>
                </el-col>

                <el-col :span="12">
                    <el-form-item prop="proxyScope" label="代理范围" required>
                        <el-radio-group v-model="formData.proxyScope">
                            <el-radio :value="1">全部单据</el-radio>
                            <el-radio :value="2">指定单据</el-radio>
                        </el-radio-group>
                    </el-form-item>
                </el-col>

                <el-col :span="12">
                    <el-form-item prop="beginTime" label="开始时间">
                        <el-date-picker v-model="formData.beginTime" type="datetime" placeholder="不填则不限制开始时间"
                            value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
                    </el-form-item>
                </el-col>

                <el-col :span="12">
                    <el-form-item prop="endTime" label="结束时间">
                        <el-date-picker v-model="formData.endTime" type="datetime" placeholder="不填则不限制结束时间"
                            value-format="YYYY-MM-DD HH:mm:ss" :default-time="defaultEndTime" style="width: 100%" />
                    </el-form-item>
                </el-col>

                <el-col :span="24">
                    <el-form-item prop="remark" label="备注">
                        <el-input v-model="formData.remark" type="textarea" :rows="3" maxlength="200" show-word-limit
                            placeholder="请输入备注" />
                    </el-form-item>
                </el-col>

                <!-- 代理单据明细：仅"指定单据"时显示 -->
                <el-col v-if="formData.proxyScope === 2" :span="24">
                    <el-form-item label="代理单据" required>
                        <div class="bills-wrapper">
                            <div class="bills-toolbar">
                                <span class="bills-tip">代理范围选择「指定单据」时需至少添加一条单据</span>
                                <el-button type="primary" size="small" :disabled="!formData.principalId"
                                    @click="handleOpenBillDialog">
                                    选择单据
                                </el-button>
                            </div>
                            <vxe-editable-table v-model="billTable" :columns="billColumns" :row-key="'billId'"
                                :height="'240px'" :readonly="true">
                                <template #billAction="{ row }">
                                    <el-button link type="danger" @click="handleRemoveBill(row)">
                                        删除
                                    </el-button>
                                </template>
                            </vxe-editable-table>
                        </div>
                    </el-form-item>
                </el-col>
            </el-row>
        </el-form>
    </base-modal>

    <!-- 选择代理单据 -->
    <choose-proxy-bill-dialog v-model="billDialogVisible" :principal-id="formData.principalId" selection-mode="multiple"
        @select="handleBillSelect" />
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";
import ChooseProxyBillDialog from "./choose-proxyBill-dialog.vue";
import EmpCascader from "@/components/business/emp-cascader.vue";
import { useAuthUserStore } from "@/stores/auth-user-store";

const props = defineProps<{
    modelValue: boolean;
    editData?: any | null;
}>();

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();
// Element Plus 要求 default-time 必须是 Date 对象，日期部分会被忽略，只取时分秒
const defaultEndTime = new Date(2000, 1, 1, 23, 59, 59)

const authUserStore = useAuthUserStore();

const dialogVisible = ref(props.modelValue);
const formRef = ref<FormInstance>();
const submitLoading = ref(false);
const billTable = ref([]);
const billDialogVisible = ref(false);

const isEditMode = computed(() => !!props.editData?.id);
const dialogTitle = computed(() => (isEditMode.value ? "编辑代理" : "新增代理"));

const billColumns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90 },
    { prop: "projName", label: "项目名称", width: 130 },
    { prop: "bizTitle", label: "标题", minWidth: 180 },
    { prop: "bizNo", label: "单据编号", width: 220 },
    // { prop: "createName", label: "创建人", width: 100 },
    // { prop: "createDate", label: "创建日期", width: 150 },
    { label: "操作", width: 80, slots: { default: "billAction" }, fixed: "right" },
];

const defaultFormData = () => ({
    id: undefined,
    principalId: undefined,
    agentId: undefined,
    isEnable: true,
    proxyScope: 1,
    beginTime: undefined,
    endTime: undefined,
    remark: "",
    bills: [],
});

const formData = ref(defaultFormData());
const formRules: FormRules = {
    principalId: [{ required: true, message: "请选择被代理人", trigger: "change" }],
    agentId: [{ required: true, message: "请选择代理人", trigger: "change" }],
    proxyScope: [{ required: true, message: "请选择代理范围", trigger: "change" }],
    endTime: [
        {
            validator: (_rule, value, callback) => {
                if (
                    value &&
                    formData.value.beginTime &&
                    new Date(value).getTime() <
                    new Date(formData.value.beginTime).getTime()
                ) {
                    callback(new Error("结束时间不能早于开始时间"));
                } else {
                    callback();
                }
            },
            trigger: "change",
        },
    ],
};

// 选择被代理人
const handleChangeEmp = () => {
    billTable.value = [];
}
// 打开单据选择弹窗：需先选择被代理人，弹窗内按该人员查询其名下单据
const handleOpenBillDialog = () => {
    if (!formData.value.principalId) {
        ElMessage.warning("请先选择被代理人");
        return;
    }
    billDialogVisible.value = true;
};

// 选择弹窗确认后回填明细，已存在的单据自动跳过
const handleBillSelect = (data: any[]) => {
    if (!data || !data.length) return
    // 当前明细中已存在的 billId 集合
    const existIds = new Set(billTable.value.map((item) => item.billId))
    // 过滤出未存在的单据（billId 为空的不参与去重判断，一般也直接忽略）
    const newRows = data.filter(
        (row) => row.billId != null && !existIds.has(row.billId)
    )
    // 全部已存在则提示并返回
    if (!newRows.length) {
        ElMessage.info('所选单据均已存在，未新增')
        return
    }
    billTable.value = [...billTable.value, ...newRows]
    ElMessage.success(`已添加 ${newRows.length} 条单据`)
};
// 删除单据
const handleRemoveBill = (row: any) => {
    billTable.value = billTable.value.filter((item) => item.billId !== row.billId);
};
// 关闭弹窗
const handleClose = () => {
    billDialogVisible.value = false;
    dialogVisible.value = false;
};
// 提交表单
const handleSubmit = async () => {
    try {
        await formRef.value?.validate();
    } catch {
        return; // 表单校验失败，Element 已高亮
    }

    // scope=2 时校验 billTable 列表
    if (formData.value.proxyScope === 2) {
        if (!billTable.value?.length) {
            ElMessage.warning("代理范围为「指定单据」时请至少添加一条代理单据");
            return;
        }
    }
    try {
        submitLoading.value = true;
        // scope=1（全部单据）时不能传 bills，后端会直接报错
        const submitBills = billTable.value?.map((b) => ({ bizType: b.bizType, billId: b.billId, id: b.id || undefined }));
        const params = {
            ...formData.value,
            bills: formData.value.proxyScope === 1 ? [] : submitBills,
        }
        const interfaceApi = isEditMode.value ? userProxyApi.editUserProxy : userProxyApi.addUserProxy;
        const res = await interfaceApi(params);
        if (res.code == 200) {
            ElMessage.success(dialogTitle.value + "成功");
            dialogVisible.value = false;
            // 保存成功后，重新加载被代理人列表
            authUserStore.ensureLoaded(); // 加载可编辑人员列表（代理关系）
            emit("success");
        }
    } finally {
        submitLoading.value = false;
    }
};
// 获取代理单据列表
const getBillTable = async () => {
    if (!props.editData.id) return
    try {
        const res = await userProxyApi.getBillListById({ proxyId: props.editData.id });
        if (res.code === 200) {
            const list = res.data || [];
            billTable.value = list.map((item: any) => ({
                ...item,
                bizNo: item.billNo
            }))
        }
    } catch (error) {
        console.log(error);
    }
}
// 初始化编辑数据
const initData = async () => {
    formData.value = {
        id: props.editData.id,
        principalId: props.editData.principalId,
        agentId: props.editData.agentId,
        isEnable: props.editData.isEnable ?? true,
        proxyScope: props.editData.proxyScope ?? 1,
        beginTime: props.editData.beginTime || undefined,
        endTime: props.editData.endTime || undefined,
        remark: props.editData.remark || "",
        bills: [],
    };
    await getBillTable();
}

watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        billTable.value = [];
        if (!val) return;
        if (isEditMode.value && props.editData) {
            initData();
        } else {
            formData.value = defaultFormData();
        }
        formRef.value?.clearValidate?.();
    },
);

watch(dialogVisible, (val) => emit("update:modelValue", val));


</script>

<style lang="scss" scoped>
.agent-form {
    padding: 0 20px;
    box-sizing: border-box;
}

.bills-wrapper {
    width: 100%;

    .bills-toolbar {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
        margin-bottom: 8px;

        .bills-tip {
            font-size: 13px;
            color: #909399;
        }
    }
}
</style>
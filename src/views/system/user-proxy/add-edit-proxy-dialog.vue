<!-- 新增/编辑 代理 -->
<template>
    <base-modal v-model="dialogVisible" :title="dialogTitle" width="1000px" :top="'10vh'"
        :confirm-loading="submitLoading" @confirm="handleSubmit" @cancel="handleClose">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px" class="agent-form">
            <el-row :gutter="24">
                <el-col :span="12">
                    <el-form-item prop="principalId" label="被代理人" required>
                        <EmpCascader v-model="formData.principalId" :isIncludeLeave="true" placeholder="请选择被代理人"
                            @change="changePrincipal" />
                    </el-form-item>
                </el-col>
                <el-col :span="12">
                    <el-form-item prop="agentId" label="代理人" required>
                        <EmpCascader v-model="formData.agentId" placeholder="请选择代理人" @change="changeAgent" />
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
                <el-col :span="12">
                    <el-form-item prop="isEnable" label="是否启用">
                        <el-radio-group v-model="formData.isEnable">
                            <el-radio :value="true">启用</el-radio>
                            <el-radio :value="false">停用</el-radio>
                        </el-radio-group>
                    </el-form-item>
                </el-col>
                <el-col :span="24">
                    <el-form-item prop="remark" label="备注">
                        <el-input v-model="formData.remark" type="textarea" :rows="3" maxlength="200" show-word-limit
                            placeholder="请输入备注" />
                    </el-form-item>
                </el-col>

                <!-- 账号代理详情：按板块匹配双方账号后生成，范围在行内设置 -->
                <el-col :span="24">
                    <el-form-item label="账号代理">
                        <div class="account-proxy-wrapper">
                            <span class="account-proxy-tip">{{ accountProxyTip }}</span>
                            <vxe-editable-table v-model="accountProxyRows" :columns="accountProxyColumns"
                                :rowKey="'uuid'" :height="'180px'" :readonly="false" @data-change="handleProxyChange">
                                <template #proxyAction="{ row }">
                                    <el-button link type="danger" @click="handleRemoveProxyRow(row)">
                                        删除
                                    </el-button>
                                    <!-- 全部单据时不可选择单据 -->
                                    <el-button link type="primary" :disabled="row.proxyScope === 1"
                                        @click="handleOpenBillDialog(row)">
                                        选择单据
                                    </el-button>
                                </template>
                            </vxe-editable-table>
                        </div>
                    </el-form-item>
                </el-col>
            </el-row>
        </el-form>
    </base-modal>

    <!-- 选择代理单据：板块锁定当前行，避免跨板块选单 -->
    <choose-proxy-bill-dialog v-model="billDialogVisible" :principalId="currentSubRow?.principalId"
        :segId="currentSubRow?.principalSegId" selection-mode="multiple" @select="handleBillSelect" />
    <!-- 代理单据列表 -->
    <agent-bill-dialog v-model="agentBillDialogVisible" :list="agentBillTable" @success="handleAgentBillSuccess" />
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";
import ChooseProxyBillDialog from "./choose-proxyBill-dialog.vue";
import EmpCascader from "@/components/business/emp-cascader.vue";
import { useAuthUserStore } from "@/stores/auth-user-store";
import { userApi } from "@/api/system/user-api.ts";
import { v4 as uuidv4 } from "uuid";
import { proxyScopeEnum } from "./enums.ts";
import AgentBillDialog from "./agent-bill-dialog.vue";

const props = defineProps<{
    modelValue: boolean;
    proxyId?: number | null; // 编辑态只传代理定义id，详情与明细由接口获取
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
const billDialogVisible = ref(false); // 选择代理单据弹窗显示状态
const currentSubRow = ref<any>(null); // 当前操作的账号行（选单据 / 查看单据）
const principalSegData = ref([]); // 被代理人板块账号信息
const agentSegData = ref([]); // 代理人板块账号信息
const savedSubRows = ref<any[]>([]); // 后端已保存的账号代理明细（编辑态回填用）
const accountProxyRows = ref([]); // 账号代理详情（按板块匹配双方账号生成）
const agentBillDialogVisible = ref(false); // 代理单据列表弹窗显示状态
const agentBillTable = ref([]); // 代理单据列表数据

/** 代理人下拉选项：该代理人的全部板块账号，label 带板块便于区分同名账号 */
const agentAccountOptions = computed(() =>
    (agentSegData.value as any[]).map((item) => ({
        label: `${item.userName}(${item.segName})`,
        value: item.userId,
    }))
);

/** 账号代理详情列：代理人可编辑，改选后回填其所属板块 */
const accountProxyColumns = computed<TableColumnItem[]>(() => [
    { type: "index", label: "序号", width: 55, fixed: "left" },
    { prop: "principalSegName", label: "被代理人板块", minWidth: 110, editable: false },
    { prop: "principalName", label: "被代理人", minWidth: 120, editable: false },
    { prop: "agentSegName", label: "代理人板块", minWidth: 100, editable: false },
    {
        prop: "agentId", label: "代理人", minWidth: 120, editable: true, editType: "select", filterable: true,
        optionLabelField: "label", optionValueField: "value", options: agentAccountOptions.value,
        placeholder: "请选择代理人",
        // 只读态只显示账号名，板块由左侧列单独展示
        formatter: (_val: any, row: any) => row?.agentName || "",
        editRules: [{ required: true, message: "请选择代理人" }],
    },
    {
        prop: "proxyScope", label: "代理范围", minWidth: 110, editable: true, editType: "select", filterable: false,
        optionLabelField: "label", optionValueField: "value", options: proxyScopeEnum, placeholder: "请选择代理范围",
        editRules: [{ required: true, message: "请选择代理范围" }]
    },
    {
        prop: "billCount", label: "代理单数", minWidth: 90, editable: false,
        // 单数唯一来源是 bills；全部单据时不显示数量
        formatter: (_val: any, row: any) => {
            // 全部单据时不显示数量，避免误导用户以为可以点开查看
            if (Number(row?.proxyScope) === 1) return "";
            return Array.isArray(row?.bills) ? row.bills.length : 0;
        },
        clickable: true,
        onClick: (row) => {
            viewAgentBill(row)
        },
    },
    { slots: { default: "proxyAction" }, label: "操作", width: 140, fixed: "right", editable: false },
]);

const isEditMode = computed(() => !!props.proxyId);
const dialogTitle = computed(() => (isEditMode.value ? "编辑代理" : "新增代理"));

const defaultFormData = () => ({
    id: undefined,
    principalId: undefined, // 被代理人ID
    agentId: undefined, // 代理人ID
    isEnable: true, // 是否启用
    beginTime: null, // 开始时间
    endTime: null, // 结束时间
    remark: "",
});

const formData = ref(defaultFormData());
const formRules: FormRules = {
    principalId: [{ required: true, message: "请选择被代理人", trigger: "change" }],
    agentId: [{ required: true, message: "请选择代理人", trigger: "change" }],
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

/** 单据统一结构：兼容选择弹窗与后端返回的字段差异 */
const normalizeBill = (bill: any, row?: any) => ({
    id: bill.id || undefined,
    subProxyId: bill.subProxyId || row?.id || undefined,
    bizType: bill.bizType,
    billId: bill.billId,
    billNo: bill.billNo || "",
    bizTitle: bill.bizTitle || "",
    segId: bill.segId || '',
    segName: bill.segName || "",
    projId: bill.projId,
    projName: bill.projName || "",
});

/** 单据数量统一以 bills 为准 */
const syncRowBills = (row: any) => {
    if (!Array.isArray(row.bills)) row.bills = [];
    row.billCount = row.bills.length;
};

/** 账号代理详情顶部提示 */
const accountProxyTip = computed(() => {
    if (!formData.value.principalId || !formData.value.agentId) {
        return "请先选择被代理人和代理人，默认按同名板块匹配代理人账号";
    }
    if (!principalSegData.value.length) {
        return "被代理人暂无板块账号，请确认是否已开通板块账号";
    }
    if (!agentSegData.value.length) {
        return "代理人暂无板块账号，无法匹配，请更换代理人";
    }
    if (!accountProxyRows.value.length) {
        return "未生成可代理的板块，请确认双方账号";
    }
    const noAgent = accountProxyRows.value.filter((row) => !row.agentId).length;
    if (noAgent) {
        return `共 ${accountProxyRows.value.length} 个板块，其中 ${noAgent} 个板块没有同名板块的代理人账号，请手动选择代理人`;
    }
    return `共 ${accountProxyRows.value.length} 个板块，代理人可按需调整为其他板块的账号`;
});

const handleProxyChange = (params: any) => {
    const { field, row, newValue } = params;
    if (field === 'proxyScope') {
        row.proxyScope = Number(newValue);
        // 切回「全部单据」时清空该行已选单据，避免残留脏数据
        if (row.proxyScope === 1) {
            row.bills = [];
            syncRowBills(row);
        }
    }
    if (field === 'agentId') {
        // 变更代理人：回填该账号所属板块；本行单据作废，需重新勾选
        const account = (agentSegData.value as any[]).find(
            (item) => String(item.userId) === String(newValue)
        );
        row.agentId = account?.userId;
        row.agentName = account?.userName || "";
        row.agentSegId = account?.segId ?? "";
        row.agentSegName = account?.segName || "";
        row.bills = [];
        syncRowBills(row);
    }
}
// 删除代理行
const handleRemoveProxyRow = (row: any) => {
    accountProxyRows.value = accountProxyRows.value.filter((item) => item.uuid !== row.uuid);
};
// 获取用户的全部账号
const fetchUserAccounts = async (userId: any): Promise<any[]> => {
    if (!userId) return [];
    try {
        const res = await userApi.getUserAllAccount({ userId });
        return res.code === 200 ? (res.data ?? []) : [];
    } catch (error) {
        console.error('获取用户账号信息失败:', error);
        return [];
    }
};

// 选择被代理人（手动切换人员时丢弃已保存明细）
const changePrincipal = async (id: any, preserveSaved = false) => {
    if (!preserveSaved) savedSubRows.value = [];
    principalSegData.value = [];
    if (id) {
        principalSegData.value = await fetchUserAccounts(id);
    }
}
// 选择代理人
const changeAgent = async (id: any, preserveSaved = false) => {
    if (!preserveSaved) savedSubRows.value = [];
    agentSegData.value = [];
    if (id) {
        agentSegData.value = await fetchUserAccounts(id);
    }
}
// 打开单据选择弹窗：锁定当前行的板块与被代理账号
const handleOpenBillDialog = (row: any) => {
    if (!row?.principalId) {
        ElMessage.warning("该板块暂无被代理人账号，请先补建账号");
        return;
    }
    currentSubRow.value = row;
    billDialogVisible.value = true;
};

// 选择弹窗确认后回填明细：只接受与当前行板块一致的单据，已存在的自动跳过
const handleBillSelect = (data: any[]) => {
    const row = currentSubRow.value;
    if (!row || !data?.length) return;
    const matched = data.filter(
        (item) => !item.segId || !row.principalSegId || String(item.segId) === String(row.principalSegId)
    );
    if (!matched.length) {
        ElMessage.warning("所选单据与当前板块不一致，未添加");
        return;
    }
    const existIds = new Set((row.bills || []).map((item) => item.billId));
    const newBills = matched.filter((item) => item.billId != null && !existIds.has(item.billId));
    if (!newBills.length) {
        ElMessage.info("所选单据均已存在，未新增");
        return;
    }
    row.bills = [...(row.bills || []), ...newBills.map((item) => normalizeBill(item, row))];
    syncRowBills(row);
    ElMessage.success(`已添加 ${newBills.length} 条单据`);
};

// 查看当前行的代理单据列表
const viewAgentBill = (row) => {
    if (!row?.principalId) {
        ElMessage.warning("该板块暂无被代理人账号，请先补建账号");
        return;
    }
    // 全部单据无需查看明细
    if (Number(row.proxyScope) === 1) return;
    currentSubRow.value = row;
    agentBillTable.value = row?.bills || [];
    agentBillDialogVisible.value = true;
};

// 代理单据列表弹窗确认后回填明细
const handleAgentBillSuccess = (data) => {
    const row = currentSubRow.value;
    if (!row) return;
    row.bills = (data || []).map((item) => normalizeBill(item, row));
    syncRowBills(row);
};
// 关闭弹窗
const handleClose = () => {
    billDialogVisible.value = false;
    dialogVisible.value = false;
};
/** 组装保存参数：主定义 + 账号代理行 + 每行单据 */
const buildSubmitParams = () => {
    const { id, principalId, agentId, beginTime, endTime, isEnable, remark } = formData.value;
    const userProxy = { id, principalId, agentId, beginTime, endTime, isEnable, remark };
    const subList = accountProxyRows.value.map((row) => {
        const bills = Array.isArray(row.bills) ? row.bills : [];
        const proxyScope = Number(row.proxyScope);
        return {
            id: row.id || undefined,
            proxyId: formData.value.id || row.proxyId || undefined,
            principalId: row.principalId, // 被代理人账号id
            principalName: row.principalName,
            principalSegId: row.principalSegId,
            principalSegName: row.principalSegName,
            agentId: row.agentId, // 代理人账号id
            agentName: row.agentName,
            agentSegId: row.agentSegId,
            agentSegName: row.agentSegName,
            proxyScope,
            billCount: bills.length,
            bills: proxyScope === 2 ? bills.map((item) => normalizeBill(item, row)) : [],
            beginTime, // 子行未单独维护，沿用主表
            endTime,
            isEnable,
            remark,
        };
    });
    return { userProxy, subList };
};

// 提交表单
const handleSubmit = async () => {
    try {
        await formRef.value?.validate();
    } catch {
        return; // 表单校验失败，Element 已高亮
    }

    if (!accountProxyRows.value.length) {
        ElMessage.warning("未生成可代理的板块，请先确认被代理人是否已开通板块账号");
        return;
    }
    // 被代理人账号缺失的行无法建立代理关系
    const noPrincipalRows = accountProxyRows.value.filter((row) => !row.principalId);
    if (noPrincipalRows.length) {
        const names = noPrincipalRows.map((row) => row.principalSegName).filter(Boolean).join("、");
        ElMessage.warning(`${names}板块未匹配到被代理人账号，需先补建后才能保存`);
        return;
    }
    // 代理人可单独调整，但每一行都必须有代理人
    const noAgentRows = accountProxyRows.value.filter((row) => !row.agentId);
    if (noAgentRows.length) {
        const names = noAgentRows.map((row) => row.principalSegName).filter(Boolean).join("、");
        ElMessage.warning(`请为以下板块选择代理人：${names}`);
        return;
    }
    // 指定单据的行至少要有一条单据
    const emptyRows = accountProxyRows.value.filter(
        (row) => Number(row.proxyScope) === 2 && !(row.bills || []).length
    );
    if (emptyRows.length) {
        // const names = emptyRows.map((row) => row.principalSegName).filter(Boolean).join("、");
        ElMessage.warning(`代理范围为「指定单据」时需至少选择一条单据！`);
        return;
    }
    // 编辑态未取到已保存明细时明确告知，避免无声覆盖
    if (isEditMode.value && !savedSubRows.value.length) {
        try {
            await ElMessageBox.confirm(
                "未获取到已保存的板块明细，保存将重置所有板块的代理范围与单据，是否继续？",
                "提示",
                { type: "warning", confirmButtonText: "继续保存", cancelButtonText: "取消" }
            );
        } catch {
            return;
        }
    }

    try {
        submitLoading.value = true;
        const res = await userProxyApi.saveUserProxy(buildSubmitParams());
        if (res.code == 200) {
            ElMessage.success(dialogTitle.value + "成功");
            dialogVisible.value = false;
            // 代理关系已变更：ensureLoaded 在布局初始化时已加载过，会直接命中缓存返回，
            // 这里必须强制刷新，否则行级按钮权限要等刷新页面才生效
            authUserStore.refreshAuthUserStore();
            emit("success");
        }
    } finally {
        submitLoading.value = false;
    }
};
/** 按代理定义id拉取详情（含账号明细与单据） */
const loadProxyDetail = async (proxyId: number | null | undefined) => {
    if (!proxyId) return { subList: [], userProxy: null, loaded: false };
    try {
        const res = await userProxyApi.getUserProxyInfo({ proxyId });
        if (res.code === 200 && res.data) {
            return {
                subList: res.data.subList || [],
                userProxy: res.data.userProxy || null,
                loaded: true,
            };
        }
    } catch (error) {
        console.warn("[user-proxy] 获取代理详情失败", error);
    }
    return { subList: [], userProxy: null, loaded: false };
};

// 初始化编辑数据：详情接口返回什么就回显什么
const initData = async () => {
    const { subList, userProxy, loaded } = await loadProxyDetail(props.proxyId);
    if (!loaded) {
        ElMessage.error("获取代理详情失败，请关闭后重试");
    }
    // 缓存已保存明细，避免被后续的板块匹配覆盖
    savedSubRows.value = subList;
    // 编辑态回显主表数据，新增态按默认值初始化
    formData.value = {
        id: userProxy?.id ?? props.proxyId ?? undefined,
        principalId: userProxy?.principalId ?? undefined,
        agentId: userProxy?.agentId ?? undefined,
        isEnable: userProxy?.isEnable ?? true,
        beginTime: userProxy?.beginTime || null,
        endTime: userProxy?.endTime || null,
        remark: userProxy?.remark ?? "",
    };
    if (formData.value.principalId) await changePrincipal(formData.value.principalId, true);
    if (formData.value.agentId) await changeAgent(formData.value.agentId, true);
}
/**
 * 生成账号代理详情行
 * 行只按被代理人板块生成（代理人独有板块不出行），代理人默认取同名板块的账号，可被管理员改选
 * 编辑态按被代理人板块回填已保存的代理人、范围与单据
 */
const buildAccountProxyRows = () => {
    // 行只按被代理人板块生成；代理人账号仅用于默认匹配与下拉数据源
    // 双方账号都未就绪时不建行，避免出现空下拉；编辑态有已保存明细则直接回显
    const ready = principalSegData.value.length > 0 && agentSegData.value.length > 0;
    if (!ready && !savedSubRows.value.length) {
        accountProxyRows.value = [];
        return;
    }
    const principalMap: Map<number, any> = new Map();
    (principalSegData.value as any[]).forEach((item) => principalMap.set(item.segId, item));
    // 同名板块的代理人账号：仅作为该行的默认值
    const agentMap: Map<number, any> = new Map();
    (agentSegData.value as any[]).forEach((item) => agentMap.set(item.segId, item));

    // 已保存明细按被代理人板块索引
    const savedMap: Map<string, any> = new Map();
    (savedSubRows.value as any[]).forEach((item) => {
        const key = item.principalSegId ?? item.agentSegId;
        if (key !== null && key !== undefined && key !== "") {
            savedMap.set(String(key), item);
        }
    });
    const savedSegIds = (savedSubRows.value as any[])
        .map((item) => Number(item.principalSegId ?? item.agentSegId))
        .filter((id) => !Number.isNaN(id));

    // 板块只取被代理人账号 + 已保存板块，代理人独有板块不出行
    const segIds = Array.from(new Set<number>([...principalMap.keys(), ...savedSegIds]));
    accountProxyRows.value = segIds.map((segId) => {
        const principal = principalMap.get(segId);
        const saved = savedMap.get(String(segId));
        const defaultAgent = agentMap.get(segId);
        const bills = Array.isArray(saved?.bills) ? saved.bills : [];
        return {
            uuid: uuidv4(),
            id: saved?.id, // 已保存的账号行id，编辑态回传后端
            proxyId: saved?.proxyId ?? formData.value.id,
            principalSegId: principal?.segId ?? saved?.principalSegId ?? "",
            principalSegName: principal?.segName || saved?.principalSegName || "",
            principalId: principal?.userId ?? saved?.principalId,
            principalName: principal?.userName || saved?.principalName || "",
            // 编辑态保留已保存的代理人；新增/换人时按同名板块默认，没有则留空等用户选
            agentId: saved?.agentId ?? defaultAgent?.userId,
            agentName: saved?.agentName || defaultAgent?.userName || "",
            agentSegId: saved?.agentSegId ?? defaultAgent?.segId ?? "",
            agentSegName: saved?.agentSegName || defaultAgent?.segName || "",
            proxyScope: saved ? Number(saved.proxyScope) || 1 : 1, // 1=全部单据；2=指定单据
            billCount: bills.length,
            bills,
        };
    });
};

// 任一方账号数据变化后重新匹配板块
watch([principalSegData, agentSegData], buildAccountProxyRows);

watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        currentSubRow.value = null;
        principalSegData.value = [];
        agentSegData.value = [];
        savedSubRows.value = [];
        accountProxyRows.value = [];
        if (!val) return;
        if (isEditMode.value) {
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

.account-proxy-wrapper {
    width: 100%;

    .account-proxy-tip {
        display: block;
        margin-bottom: 8px;
        font-size: 13px;
        color: #909399;
    }
}
</style>
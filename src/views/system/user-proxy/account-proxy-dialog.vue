<!-- 账号代理列表（按板块拆分的代理行，只读查看） -->
<template>
    <base-modal v-model="dialogVisible" title="账号代理详情" width="1000px" :top="'12vh'" :showConfirmButton="false"
        :showCancelButton="false" @cancel="handleClose">
        <div class="account-proxy-list-wrapper">
            <vxe-editable-table v-model="tableData" :columns="columns" :rowKey="'id'" :height="'420px'" :readonly="true"
                :loading="loading">
                <template #proxyScope="{ row }">
                    {{ getEnumLabel(proxyScopeEnum, row.proxyScope) }}
                </template>
                <template #billCount="{ row }">
                    <el-button v-if="Number(row.proxyScope) === 2 && row.billCount > 0" link type="primary"
                        @click="handleOpenBill(row)">
                        {{ row.billCount }}
                    </el-button>
                    <span v-else>-</span>
                </template>
            </vxe-editable-table>
        </div>
    </base-modal>

    <!-- 当前行的代理单据 -->
    <agent-bill-dialog v-model="agentBillDialogVisible" :list="agentBillTable" :readonly="true" />
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";
import { getEnumLabel } from "@/utils/enum";
import { proxyScopeEnum } from "./enums.ts";
import AgentBillDialog from "./agent-bill-dialog.vue";

defineOptions({ name: "account-proxy-list" });

const props = defineProps<{
    modelValue: boolean;
    proxyId?: number | null;
}>();

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
}>();

const dialogVisible = ref(props.modelValue);
const loading = ref(false);
const tableData = ref<any[]>([]);
const agentBillDialogVisible = ref(false);
const agentBillTable = ref<any[]>([]);

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "principalSegName", label: "被代理人板块", minWidth: 120 },
    { prop: "principalName", label: "被代理人", minWidth: 140 },
    { prop: "agentSegName", label: "代理人板块", minWidth: 120 },
    { prop: "agentName", label: "代理人", minWidth: 140 },
    { slots: { default: "proxyScope" }, label: "代理范围", width: 120 },
    { slots: { default: "billCount" }, label: "代理单数", width: 110 },
];

// 获取账号代理明细
const getDetail = async () => {
    if (!props.proxyId) {
        tableData.value = [];
        return;
    }
    try {
        loading.value = true;
        const res = await userProxyApi.getUserProxyInfo({ proxyId: props.proxyId });
        if (res.code === 200) {
            const list = res.data?.subList || [];
            // 单数以 bills 为准，避免接口 billCount 与明细不一致
            tableData.value = list.map((item: any) => ({
                ...item,
                billCount: Array.isArray(item.bills) ? item.bills.length : Number(item.billCount) || 0,
            }));
        }
    } catch (error) {
        console.error("获取账号代理明细失败:", error);
    } finally {
        loading.value = false;
    }
};

// 打开当前行的代理单据
const handleOpenBill = (row: any) => {
    if (!row?.billCount) return;
    agentBillTable.value = row.bills || [];
    agentBillDialogVisible.value = true;
};

const handleClose = () => {
    dialogVisible.value = false;
};

watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        tableData.value = [];
        if (!val) return;
        await getDetail();
    },
);

watch(dialogVisible, (val) => emit("update:modelValue", val));
</script>

<style lang="scss" scoped>
.account-proxy-list-wrapper {
    padding: 0 20px;
    box-sizing: border-box;
}
</style>

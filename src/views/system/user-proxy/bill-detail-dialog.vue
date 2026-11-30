<!-- 查看代理单据列表 -->
<template>
    <base-modal v-model="dialogVisible" :title="dialogTitle" width="900px" :top="'15vh'" :showConfirmButton="false"
        :showCancelButton="false" @confirm="handleClose" @cancel="handleClose">
        <div class="bill-list-wrapper">
            <vxe-editable-table v-model="billTable" :columns="billColumns" :row-key="'billId'" :height="'420px'"
                :readonly="true" />
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";

const props = defineProps<{
    modelValue: boolean;
    proxyId: number | undefined;
}>();

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const dialogVisible = ref(props.modelValue);
const billTable = ref([]);

const dialogTitle = computed(() => "查看代理单据");

// 纯展示列
const billColumns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90 },
    { prop: "projName", label: "项目名称", width: 130 },
    { prop: "bizTitle", label: "标题", minWidth: 180 },
    { prop: "bizNo", label: "单据编号", width: 220 },
];

// 获取代理单据列表
const getBillTable = async () => {
    if (!props?.proxyId) return;
    try {
        const res = await userProxyApi.getBillListById({
            proxyId: props.proxyId,
        });
        if (res.code === 200) {
            const list = res.data || [];
            billTable.value = list.map((item: any) => ({
                ...item,
                bizNo: item.billNo,
            }));
        }
    } catch (error) {
        console.log(error);
    }
};

// 关闭弹窗
const handleClose = () => {
    billTable.value = [];
    dialogVisible.value = false;
};

watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        billTable.value = [];
        if (!val) return;
        await getBillTable();
    }
);

watch(dialogVisible, (val) => emit("update:modelValue", val));
</script>

<style lang="scss" scoped>
.bill-list-wrapper {
    padding: 0 20px;
    box-sizing: border-box;
}
</style>
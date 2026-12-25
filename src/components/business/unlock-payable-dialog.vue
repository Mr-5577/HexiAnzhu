<!-- 解锁应付明细 -->
<template>
    <base-modal v-model="dialogVisible" title="已解锁应付明细" width="900px" top="20vh" :confirm-loading="confirmLoading"
        confirm-text="确定" :showConfirmButton="false" :showCancelButton="false" @close="handleClose">
        <div class="table-wrapper">
            <vxe-editable-table ref="tableRef" v-model="tableData" :columns="columns" row-key="id" :height="'300px'"
                :loading="tableLoading" :readonly="true" :showFooter="true" :pagination="false">
            </vxe-editable-table>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { cumulativeDataApi } from "@/api/cost/contract-manage/cumulative-data-api";
import { BigNumber, formatThousandWithPlaces, toBig } from "@/utils/big-number";
import { safeFormatDate } from "@/utils/date-util";

// Props
interface Props {
    modelValue: boolean;
    conId?: number | null; // 主合同ID
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    conId: null,
});

// Emits
const emit = defineEmits<{
    "update:modelValue": [value: boolean];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据
const tableData = ref([]);

// 表格列
const columns = [
    { type: "index", label: "序号", width: 60 },
    { prop: "payTypeName", label: "款项类型", width: 90 },
    { prop: "payAmt", label: "累计应付金额", showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "unlockPayAmt", label: "解锁应付金额", showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "unlockDate", label: "解锁时间", formatter: (val) => safeFormatDate(val) },
    { prop: "reqAmt", label: "累计请款金额", showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "paidAmt", label: "已付金额", showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "unlockLastAmt", label: "解锁应付余额", showSummary: true, formatter: (val) => formatThousandWithPlaces(val) },

]

// 获取数据
const getDataList = async () => {
    if (!props.conId) {
        ElMessage.error("请先选择主合同");
        return;
    }
    try {
        tableLoading.value = true;
        tableData.value = [];
        const res = await cumulativeDataApi.getPaidAmtData({
            conId: props.conId
        });
        if (res.code === 200) {
            const list = res.data || [];
            tableData.value = list.map((item: any) => {
                const unlock = toBig(item.unlockPayAmt ?? 0); // 解锁应付金额
                const sumAppy = toBig(item.reqAmt ?? 0);
                return {
                    ...item,
                    unlockLastAmt: unlock.minus(sumAppy).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber(),
                }
            })
        }
    } catch (error) {
        ElMessage.error("加载列表失败");
    } finally {
        tableLoading.value = false;
    }
};

// 关闭弹窗
const handleClose = () => {
    tableData.value = [];
    dialogVisible.value = false;
};

// 监听 modelValue
watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        if (val) {
            getDataList();
        } else {
            tableData.value = [];
        }
    },
);

watch(dialogVisible, (val) => {
    emit("update:modelValue", val);
});

// 暴露方法供父组件调用
defineExpose({
    open: () => {
        dialogVisible.value = true;
    },
    close: () => {
        handleClose();
    },
});
</script>

<style lang="scss" scoped></style>
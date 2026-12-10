<!-- 已冲销应付明细列表 弹窗 -->
<template>
    <base-modal v-model="dialogVisible" :title="'应付冲销明细'" width="1100px" :showCancelButton="false"
        :showConfirmButton="false">
        <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
            <el-form-item label="状态" prop="statusList">
                <BaseEnumSelect v-model="queryParams.statusList" :options="conBillStatusEnum" multiple
                    placeholder="请选择状态" :width="'220px'" />
            </el-form-item>
            <el-form-item label="">
                <el-button type="primary" :loading="tableLoading" @click="handleSearch">
                    <el-icon>
                        <Search />
                    </el-icon>
                    搜索
                </el-button>
            </el-form-item>
        </el-form>
        <vxe-editable-table ref="tableRef" v-model="tableData" :row-key="'id'" :readonly="true" :columns="tableColumns"
            :pagination="false" :height="'500px'" :loading="tableLoading">
            <template #status="{ row }">
                <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.status || 0)">
                    {{ getEnumLabel(conBillStatusEnum, row?.status || 0) }}
                </el-tag>
            </template>
        </vxe-editable-table>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { EditableColumn } from "@/components/base/vxe-editable-table.vue";
import { payRegisterApi } from "@/api/cost/payment-manage/payment-register-api";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";

interface Props {
    modelValue: boolean;
    currentRow?: any;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    currentRow: null,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [];
}>();

const queryParams = ref({
    statusList: [40],
});
const dialogVisible = ref(props.modelValue);
const tableLoading = ref(false);
// 表格数据
const tableData = ref([]);

const tableColumns = computed<EditableColumn[]>(() => [
    { type: "index", label: "序号", width: 60 },
    { prop: "offsetNo", label: "冲销单号", width: 200 },
    { prop: "bizTitle", label: "冲销单标题", minWidth: 200 },
    { prop: "offsetPaidTypeName", label: "冲销类型", width: 120 },
    { prop: "offsetAmt", label: "冲销金额", width: 100, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "belongMonth", label: " 归属月份", width: 110 },
    { prop: "offsetDate", label: "冲销日期", width: 120 },
    { slots: { default: "status" }, label: "状态", width: 90 },
    { prop: "createName", label: "冲销单创建人", width: 110 },
    { prop: "createDate", label: "冲销单创建时间", width: 120 },
]);

// 获取明细数据
const getDetailList = async () => {
    if (!props.currentRow?.finaAllocId) {
        tableData.value = [];
        return;
    };
    try {
        tableLoading.value = true;
        tableData.value = [];
        const params = {
            finaAllocId: props.currentRow.finaAllocId,
            bizType: props.currentRow.bizType,
            statusList: queryParams.value.statusList
        };
        const res = await payRegisterApi.getAllocOffsetList(params);
        if (res.code === 200) {
            tableData.value = res.data || []
        }
    } catch (error) {
        console.error("获取应付冲销明细失败:", error);
    } finally {
        tableLoading.value = false;
    }
};
const handleSearch = () => {
    getDetailList();
}
// 关闭弹窗
const handleClose = () => {
    dialogVisible.value = false;
};

// 监听外部传入的显示状态
watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        if (val) {
            queryParams.value.statusList = [40];
            await getDetailList();
        }
    },
);

// 监听内部显示状态变化
watch(dialogVisible, (val) => {
    emit("update:modelValue", val);
});
</script>

<style lang="scss" scoped></style>

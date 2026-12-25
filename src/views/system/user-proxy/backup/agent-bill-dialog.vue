<!-- 代理单据列表 备份，只能查看指定单据 -->
<template>
    <base-modal v-model="dialogVisible" :title="'代理单据'" width="900px" :top="'15vh'" :showConfirmButton="!readonly"
        :showCancelButton="readonly" :cancelText="'关闭'" @confirm="handleConfirm" @cancel="handleClose">
        <div class="bill-list-wrapper">
            <vxe-editable-table v-model="billTable" :columns="billColumns" :row-key="'billId'" :height="'420px'"
                :readonly="true">
                <template #action="{ row }">
                    <el-button link type="danger" @click="handleRemoveRow(row)">
                        删除
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";

const props = withDefaults(defineProps<{
    modelValue: boolean;
    list: any[]; // 代理单据列表
    readonly?: boolean; // 只读查看：不显示删除与确认按钮
}>(), {
    list: () => [],
    readonly: false,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [billTable: any[]];
}>();

const dialogVisible = ref(props.modelValue);
const billTable = ref(props.list || []); // 代理单据列表

// 纯展示列
const billColumns = computed<TableColumnItem[]>(() => {
    const cols: TableColumnItem[] = [
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "segName", label: "业务板块", width: 90 },
        { prop: "projName", label: "项目名称", width: 130 },
        { prop: "bizTitle", label: "标题", minWidth: 180 },
        { prop: "billNo", label: "单据编号", width: 220 },
    ];
    if (!props.readonly) {
        cols.push({ slots: { default: "action" }, label: "操作", width: 100, fixed: "right" });
    }
    return cols;
});
const handleRemoveRow = (row) => {
    billTable.value = billTable.value.filter((item) => item.billId !== row.billId);
};
const handleConfirm = () => {
    emit("success", billTable.value);
    dialogVisible.value = false;
};
// 关闭弹窗
const handleClose = () => {
    dialogVisible.value = false;
};

watch(
    () => props.modelValue,
    async (val) => {
        dialogVisible.value = val;
        if (val) {
            billTable.value = props.list || [];
        }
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
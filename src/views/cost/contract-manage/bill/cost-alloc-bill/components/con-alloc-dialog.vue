<!-- 合同分摊 弹窗 -->
<template>
    <base-modal v-model="dialogVisible" title="合同分摊" width="1100px" :showConfirmButton="false" :showCancelButton="false"
        @close="handleClose">
        <div class="table-content">
            <!-- 操作按钮 -->
            <div class="table-header">
                <el-button type="primary" plain>选择分摊科目</el-button>
                <el-button type="primary">自动分摊</el-button>
            </div>
            <vxe-editable-table v-model="tableList" :columns="conAllocColumns" :loading="tableLoading" :readonly="true"
                :pagination="false" :height="'400px'">
            </vxe-editable-table>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { conAllocColumns } from "../columns";

interface Props {
    modelValue: boolean;
    conId?: number | undefined;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    conId: undefined,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
}>();

const dialogVisible = computed({
    get: () => props.modelValue,
    set: (val) => emit("update:modelValue", val),
});

const tableLoading = ref(false);
const tableList = ref<any[]>([]);

const getDataList = async () => {
    if (!props?.conId) return;
    try {
        tableLoading.value = true;
        tableList.value = [];

    } catch (error) {
        console.error("获取信息失败:", error);
    } finally {
        tableLoading.value = false;
    }
};

const handleClose = () => {
    dialogVisible.value = false;
};

watch(
    () => props.modelValue,
    (val) => {
        if (val) {
            getDataList();
        } else {
            tableList.value = [];
        }
    },
);
</script>

<style lang="scss" scoped>
.table-header {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 10px;
}
</style>
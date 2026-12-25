<!-- 合同分摊 弹窗 -->
<template>
    <base-modal v-model="dialogVisible" title="合同分摊" width="1100px" :showConfirmButton="false" :showCancelButton="false"
        @close="handleClose">
        <div class="table-content">
            <!-- 操作按钮 -->
            <div class="table-header">
                <el-button type="primary" plain :disabled="tableList.length == 0" @click="handleChooseSub">
                    {{ isHasSelectSub ? '重新选择分摊科目' : '选择分摊科目' }}
                </el-button>
                <el-button type="primary" :disabled="selectedRows.length == 0" :loading="allocLoading"
                    @click="handleAutoAlloc">自动分摊</el-button>
            </div>
            <vxe-editable-table v-model="tableList" :columns="conAllocColumns" :loading="tableLoading" :readonly="true"
                :pagination="false" :height="'400px'" @selection-change="handleSelectionChange">
            </vxe-editable-table>
        </div>
        <!-- 选择分摊科目弹窗   -->
        <ChooseSubnDialog v-model="chooseSubVisible" :projectId="props?.currentRowData?.projId"
            :segId="props?.currentRowData?.segId" :selectedSubjects="selectedSubjects" :isShowAllocRatio="true"
            @select="getSelectData" />
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { conAllocColumns } from "../columns";
import ChooseSubnDialog from "@/views/cost/cost-allocation/choose-sub-dialog.vue";
import { costAllocationApi } from "@/api/cost/contract-manage/cost-allocation-api";
import { CON_BIZ_TYPES, NCON_BIZ_TYPES } from "@/constants/contract-manage/enums";
import { ElMessage } from "element-plus";

interface Props {
    modelValue: boolean;
    currentRowData?: any;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    currentRowData: null,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    "success": [value: boolean];
}>();

const dialogVisible = computed({
    get: () => props.modelValue,
    set: (val) => emit("update:modelValue", val),
});
// 是否有选中分摊科目
const isHasSelectSub = computed(() => {
    return selectedSubjects.value?.length > 0;
});

// 合同/非合同-成本分摊类型
const ALL_ALLOC_BIZ_TYPES = new Set([...CON_BIZ_TYPES, ...NCON_BIZ_TYPES]);
const chooseSubVisible = ref(false);
const selectedSubjects = ref([]);
const tableLoading = ref(false);
const tableList = ref([]);
const selectedRows = ref([]);
const allocLoading = ref(false);

const getDataList = async () => {
    console.log("props.currentRowData", props.currentRowData)
    const { ownerId, ownerType, segId, projId } = props.currentRowData;
    if (!ownerId || !ownerType || !segId || !projId) return;
    try {
        tableLoading.value = true;
        tableList.value = [];
        const params = {
            ownerId,
            ownerType,
            segIdList: [segId],
            projIdList: [projId]
        }
        const res = await costAllocationApi.getAllocDetail(params);
        if (res.code === 200) {
            tableList.value = res.data || [];
        }
    } catch (error) {
        console.error("获取信息失败:", error);
    } finally {
        tableLoading.value = false;
    }
};

const handleClose = () => {
    selectedSubjects.value = [];
    tableList.value = [];
    selectedRows.value = [];
    dialogVisible.value = false;
};
// 表格勾选变化
const handleSelectionChange = (params: any) => {
    if (Array.isArray(params)) {
        selectedRows.value = params;
    } else if (params && Array.isArray(params.records)) {
        selectedRows.value = params.records;
    }
};
// 选择分摊科目
const handleChooseSub = () => {
    // if (!projId.value || !segId.value) return;
    chooseSubVisible.value = true;
}
/**
 * 取出树形结构中所有叶子节点，组合成扁平数组
 */
const getLeafNodes = (treeData: any[]): any[] => {
    const result: any[] = [];
    const walk = (nodes: any[]) => {
        for (const node of nodes) {
            if (node.children?.length) {
                walk(node.children);
            } else {
                result.push({
                    subId: node.id,
                    ratio: node.allocRatio,
                });
            }
        }
    };
    walk(treeData);
    return result;
};
// 自动分摊
const handleAutoAlloc = async () => {
    // 判断选择的数据里面的 bizType 类型是不是 合同/非合同-成本分摊类型
    if (selectedRows.value.some((item: any) => !ALL_ALLOC_BIZ_TYPES.has(item.bizType))) {
        ElMessage.warning("请选择合同/非合同-成本分摊类型的数据进行分摊");
        return;
    }
    // 判断是否有分摊科目
    if (selectedSubjects.value.length == 0) {
        ElMessage.warning("请选择分摊科目");
        return;
    }
    console.log("自动分摊", selectedRows.value, selectedSubjects.value);
    try {
        allocLoading.value = true;
        const params = {
            ownerType: props.currentRowData.ownerType,
            ownerId: props.currentRowData.ownerId,
            billList: selectedRows.value.map((item: any) => {
                return {
                    bizType: item.bizType,
                    bizBillId: item.bizBillId,
                    bizKeyId: item.bizKeyId,
                }
            }),
            subList: getLeafNodes(selectedSubjects.value),
            bldIds: [], // 楼栋ID，不传取全部楼栋
        }
        const res = await costAllocationApi.batchAutoAlloc(params);
        if (res.code === 200) {
            ElMessage.success("分摊成功");
            emit("success", true);
            handleClose();
        }
    } catch (error) {
        console.error("分摊失败:", error);
    } finally {
        allocLoading.value = false;
    }
}

// 接收选择的科目数据
const getSelectData = (treeData: any, goalCostDetailList: any) => {
    console.log("接收选择的科目数据:", treeData, goalCostDetailList);
    selectedSubjects.value = treeData;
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
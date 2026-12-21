<!-- 代理单据列表 -->
<template>
    <base-modal v-model="dialogVisible" :title="'代理单据'" width="1100px" :top="'10vh'" :showConfirmButton="!readonly"
        :showCancelButton="readonly" :cancelText="'关闭'" @confirm="handleConfirm" @cancel="handleClose">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="80px">
                    <el-form-item label="业务板块" prop="segId">
                        <SegSelector v-model="queryParams.segId" :width="'220px'" disabled clearable />
                    </el-form-item>
                    <el-form-item label="所属项目" prop="projId">
                        <ProjectSelector v-model="queryParams.projId" :width="'220px'" :link-seg="true"
                            :seg-ids="queryParams.segId ? [queryParams.segId] : []" clearable />
                    </el-form-item>
                    <el-form-item label="创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="单据类型" prop="bizTypes">
                        <BaseEnumSelect v-model="queryParams.bizTypes" :options="allBizTypeEnum" multiple
                            placeholder="请选择单据类型" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIds">
                        <ConTypeSelector v-model="queryParams.conTypeIds" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="queryParams.segId" />
                    </el-form-item>
                    <el-form-item label="费用类型" prop="finaTypeIds">
                        <FeeTypeCascader v-model="queryParams.finaTypeIds" :seg-ids="feeTypeSegIds" width="220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、单据编号" width="616px" />
                <el-button type="primary" @click="handleQuery">查询</el-button>
                <el-button @click="handleReset">重置</el-button>
            </template>
        </BaseSearchCard>

        <div class="bill-list-wrapper">
            <vxe-editable-table v-model="billTable" :columns="billColumns" :row-key="'billNo'" :height="'420px'"
                :readonly="true" :virtualScroll="true" :virtualThreshold="50">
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
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseInput from "@/components/base/base-input.vue";
import FeeTypeCascader from "@/components/business/fee-type-cascader.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { allBizTypeEnum } from "@/constants/contract-manage/enums";

const props = withDefaults(defineProps<{
    modelValue: boolean;
    list: any[]; // 代理单据列表
    readonly?: boolean; // 只读查看：不显示删除与确认按钮
    segId?: number | string; // 业务板块
}>(), {
    list: () => [],
    readonly: false,
    segId: undefined,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [billTable: any[]];
}>();

const queryParams = ref({
    segId: props.segId ?? undefined,
    projId: undefined as number | string | undefined,
    conTypeIds: [] as number[],
    finaTypeIds: [] as number[],
    bizTypes: [] as number[],
    keyWord: undefined as string | undefined,
    createDate: [] as string[],
});
const feeTypeSegIds = computed<number[]>(() => {
    const segId = queryParams.value.segId;
    if (segId === undefined || segId === null || segId === "") return [];
    const id = Number(segId);
    return Number.isNaN(id) ? [] : [id];
});

const dialogVisible = ref(props.modelValue);
const sourceList = ref<any[]>([...(props.list || [])]); // 全量单据，删除与回填都以它为准
const billTable = ref<any[]>([...(props.list || [])]); // 过滤后的视图，仅用于表格渲染

// 纯展示列
const billColumns = computed<TableColumnItem[]>(() => {
    const cols: TableColumnItem[] = [
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "segName", label: "业务板块", width: 90 },
        { prop: "projName", label: "项目名称", width: 130 },
        { prop: "bizTitle", label: "标题", minWidth: 180 },
        { prop: "billNo", label: "单据编号", width: 220 },
        {
            prop: "bizType", label: "单据类型", width: 130,
            formatter: (val) => {
                return allBizTypeEnum.find(item => item.value === val)?.label || '-'
            }
        },
    ];
    if (!props.readonly) {
        cols.push({ slots: { default: "action" }, label: "操作", width: 90, fixed: "right" });
    }
    return cols;
});

const isEmptyArr = (val: any) => !Array.isArray(val) || val.length === 0;

/**
 * 本地过滤：
 */
const matchBill = (item: any, query: any) => {
    // 板块过滤
    if (query.segId && String(item.segId) !== String(query.segId)) return false;
    // 项目过滤
    if (query.projId && String(item.projId) !== String(query.projId)) return false;
    // 单据类型过滤
    if (!isEmptyArr(query.bizTypes) && !query.bizTypes.map(String).includes(String(item.bizType))) return false;
    // 合同分类过滤
    if (!isEmptyArr(query.conTypeIds) && !query.conTypeIds.map(String).includes(String(item.conTypeId))) return false;
    // 费用类型过滤
    if (!isEmptyArr(query.finaTypeIds) && !query.finaTypeIds.map(String).includes(String(item.finaTypeId))) return false;
    // 创建日期过滤
    const [start, end] = query.createDate || [];
    if (start || end) {
        const day = String(item.createDate || "").slice(0, 10);
        if (!day) return false;
        if (start && day < start) return false;
        if (end && day > end) return false;
    }

    // 关键词按用户输入原样模糊匹配标题、单据编号（区分大小写）
    const keyWord = String(query.keyWord || "").trim();
    if (keyWord) {
        const title = String(item.bizTitle || "");
        const billNo = String(item.billNo || item.bizNo || "");
        if (!title.includes(keyWord) && !billNo.includes(keyWord)) return false;
    }
    return true;
};

// 查询
const handleQuery = () => {
    billTable.value = sourceList.value?.filter((item) => matchBill(item, queryParams.value));
};

// 重置
const handleReset = () => {
    queryParams.value = {
        segId: props.segId ?? undefined,
        projId: undefined,
        conTypeIds: [],
        finaTypeIds: [],
        bizTypes: [],
        keyWord: undefined,
        createDate: [],
    };
    handleQuery();
};
const handleRemoveRow = (row) => {
    // 先删源数据再刷新视图，否则筛选后删除的行会在再次查询时被还原
    sourceList.value = sourceList.value.filter(
        (item) => (item.billId ?? item.billNo) !== (row.billId ?? row.billNo)
    );
    handleQuery();
};
const handleConfirm = () => {
    // 回填全量数据：视图只是筛选结果，不能当作数据本身提交
    emit("success", sourceList.value);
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
            // 先取新数据，再重置条件并刷新视图
            sourceList.value = [...(props.list || [])];
            handleReset();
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
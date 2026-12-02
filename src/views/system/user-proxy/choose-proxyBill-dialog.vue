<!-- 选择代理单据 弹窗组件 -->
<template>
    <base-modal v-model="dialogVisible" title="选择代理单据" width="1100px" :confirm-loading="confirmLoading"
        @confirm="handleConfirm" @close="handleClose">
        <div class="proxy-bill-select-wrapper">
            <BaseSearchCard>
                <template #form>
                    <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="80px">
                        <el-form-item label="业务板块" prop="segId">
                            <SegSelector v-model="queryParams.segId" :width="'220px'" :disabled="!!segId" clearable />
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

            <!-- 表格区域：纯展示，只用 vxe-editable-table -->
            <div class="table-wrapper">
                <vxe-editable-table ref="tableRef" v-model="tableData" :columns="columns" row-key="billId"
                    :height="'420px'" :loading="tableLoading" :readonly="true" :pagination="true" :total="total"
                    :page-size="pageSize" :current-page="currentPage" @pagination-change="handlePaginationChange"
                    @selection-change="handleSelectionChange" />
            </div>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseInput from "@/components/base/base-input.vue";
import FeeTypeCascader from "@/components/business/fee-type-cascader.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";
import { allBizTypeEnum } from "@/constants/contract-manage/enums";

defineOptions({ name: "proxy-bill-select" });

// Props
interface Props {
    modelValue: boolean;
    principalId?: number | string | null; // 被代理人ID，作为接口 createId 传入
    segId?: number | string | null; // 业务板块ID，传入后锁定板块，只能选该板块单据
    selectionMode?: "single" | "multiple"; // 选择模式：单选 / 多选
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    principalId: null,
    segId: null,
    selectionMode: "multiple",
});

// Emits
const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    select: [rows: any[]];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 确认按钮loading
const confirmLoading = ref(false);
// 表格loading
const tableLoading = ref(false);
// 表格数据
const tableData = ref<any[]>([]);
// 选中行数据
const selectedRows = ref<any[]>([]);
// 表格ref
const tableRef = ref();

// 分页
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

// 查询参数：与 getEmpBillList 接口字段对应；createId 由 principalId 传入
const queryParams = ref({
    segId: undefined as number | string | undefined,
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
// 表格列（按选择模式追加选择列）
const columns = computed(() => {
    const baseColumns: any[] = [
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "segName", label: "业务板块", width: 100 },
        { prop: "projName", label: "项目名称", width: 150 },
        { prop: "bizTitle", label: "标题", minWidth: 180 },
        { prop: "billNo", label: "单据编号", width: 210 },
        { prop: "createName", label: "创建人", width: 100 },
        { prop: "createDate", label: "创建日期", width: 150 },
    ];
    if (props.selectionMode === "single") {
        baseColumns.unshift({ type: "radio", width: 50, fixed: "left" });
    }
    if (props.selectionMode === "multiple") {
        baseColumns.unshift({ type: "checkbox", width: 50, fixed: "left" });
    }
    return baseColumns;
});

// 获取列表数据
const getDataList = async () => {
    if (!props.principalId) {
        tableData.value = [];
        total.value = 0;
        return;
    }
    try {
        tableLoading.value = true;
        const { createDate, ...rest } = queryParams.value;
        const params = {
            ...rest,
            createId: props.principalId,
            createDateStart: createDate?.[0],
            createDateEnd: createDate?.[1],
            pageNum: currentPage.value,
            pageSize: pageSize.value,
        };
        const res = await userProxyApi.getEmpBillList(params);
        if (res.code == 200) {
            const records = res.data?.records || [];
            // 单据列表接口返回 bizNo，代理详情/保存接口统一用 billNo，这里在数据入口归一
            tableData.value = records.map((item: any) => ({
                ...item,
                billNo: item.billNo || item.bizNo || "",
            }));
            total.value = res.data?.total || 0;
        }
    } catch (error) {
        console.error("获取代理单据列表失败:", error);
    } finally {
        tableLoading.value = false;
    }
};

// 分页变化
const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
    getDataList();
};

// 查询
const handleQuery = () => {
    currentPage.value = 1;
    getDataList();
};

// 重置（锁定板块时保留板块，避免清空后跨板块查询）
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
    currentPage.value = 1;
    pageSize.value = 20;
    getDataList();
};

// 表格勾选变化（vxe 组件抛出的是选中行数组）
const handleSelectionChange = (rows: any[]) => {
    selectedRows.value = Array.isArray(rows) ? rows : [];
};

// 确认选择
const handleConfirm = () => {
    if (!selectedRows.value || selectedRows.value.length === 0) {
        ElMessage.warning("请先选择单据");
        return;
    }
    if (props.selectionMode === "single" && selectedRows.value.length > 1) {
        ElMessage.warning("只能选择一条单据");
        return;
    }
    confirmLoading.value = true;
    emit("select", [...selectedRows.value]);
    confirmLoading.value = false;
    handleClose();
};

// 关闭弹窗
const handleClose = () => {
    dialogVisible.value = false;
    selectedRows.value = [];
    tableRef.value?.clearCheckboxRow?.();
    tableRef.value?.clearRadioRow?.();
};

// 监听 modelValue：打开时重置查询并加载数据
watch(
    () => props.modelValue,
    (val) => {
        dialogVisible.value = val;
        if (val) {
            handleReset();
        } else {
            selectedRows.value = [];
        }
    },
);

// 监听 dialogVisible 同步给父组件
watch(dialogVisible, (val) => {
    emit("update:modelValue", val);
});

// 被代理人变化时，弹窗打开状态下重新查询
watch(
    () => props.principalId,
    (val) => {
        if (dialogVisible.value && val) {
            handleQuery();
        }
    },
);
</script>

<style lang="scss" scoped>
.proxy-bill-select-wrapper {
    display: flex;
    flex-direction: column;
    min-height: 500px;

    .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        overflow: hidden;
    }
}
</style>

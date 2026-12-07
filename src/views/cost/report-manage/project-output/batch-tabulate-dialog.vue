<!-- 产值批量制表 弹窗（静态 UI 版本，接口待接入） -->
<template>
    <base-modal v-model="dialogVisible" title="产值批量制表" width="1240px" :showConfirmButton="false"
        :showCancelButton="false">
        <div class="batch-tabulate-wrapper">
            <!-- ===== 筛选条件 ===== -->
            <el-form ref="formRef" :model="formData" :rules="formRules" label-width="104px" class="batch-form">
                <el-row :gutter="20">
                    <el-col :span="12">
                        <el-form-item label="业务板块" prop="segId">
                            <SegSelector v-model="formData.segId" :width="'100%'" :isAuth="true"
                                placeholder="请选择业务板块" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="项目名称" prop="projId">
                            <ProjectSelector v-model="formData.projId" :width="'100%'" :link-seg="true"
                                :seg-ids="formData.segId" placeholder="请选择项目" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="金额类型" prop="amtType">
                            <el-select v-model="formData.amtType" placeholder="请选择金额类型" style="width: 100%">
                                <el-option v-for="item in amtTypeOptions" :key="item.value" :label="item.label"
                                    :value="item.value" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="产值审批期间" prop="periodStart">
                            <el-date-picker v-model="formData.periodStart" type="daterange" range-separator="至"
                                value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                                style="width: 220px" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="合同分类" prop="conTypeId">
                            <ConTypeSelector v-model="formData.conTypeId" :width="'100%'" :link-seg="true"
                                :seg-ids="formData.segId" placeholder="请选择合同分类" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="12">
                        <el-form-item label="产值确认方式" prop="payMethod">
                            <BaseEnumSelect v-model="formData.payMethod" :options="PayTypeEnum" :width="'100%'"
                                placeholder="请选择产值确认方式" />
                        </el-form-item>
                    </el-col>
                    <el-col :span="24">
                        <el-form-item label="合同选择">
                            <div class="contract-line">
                                <el-button link type="primary" @click="handleChooseContract">选择合同列表</el-button>
                                <span v-if="selectedContractCount > 0" class="contract-count">
                                    已选 {{ selectedContractCount }} 份合同
                                </span>
                                <span class="unit-box">
                                    单位：
                                    <el-select v-model="formData.unit" style="width: 110px">
                                        <el-option v-for="item in unitOptions" :key="item.value" :label="item.label"
                                            :value="item.value" />
                                    </el-select>
                                </span>
                            </div>
                        </el-form-item>
                    </el-col>
                </el-row>
            </el-form>

            <!-- ===== 操作栏 ===== -->
            <div class="table-toolbar">
                <el-button link type="primary" :loading="queryLoading" @click="handleQuery">查询</el-button>
                <el-button link type="primary" @click="handleGenerateReport">生成报表(封面/明细)</el-button>
                <el-button link type="primary" @click="handleBatchExport">批量导出</el-button>
            </div>

            <!-- ===== 合同产值表格 ===== -->
            <div class="table-wrapper">
                <vxe-editable-table ref="tableRef" v-model="tableData" :columns="columns" row-key="id" :height="'360px'"
                    :readonly="true">
                    <!-- 单元格：操作 -->
                    <template #action="{ row }">
                        <el-button link type="primary" @click="handleRowGenerate(row)">生成</el-button>
                        <el-button link type="primary" @click="handleRowExport(row)">导出</el-button>
                    </template>
                </vxe-editable-table>
            </div>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import dayjs from "dayjs";
import { ElMessage } from "element-plus";
import type { FormRules } from "element-plus";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { PayTypeEnum } from "@/constants/contract-manage/enums";
import { formatThousandWithPlaces } from "@/utils/big-number";

// Props
interface Props {
    modelValue: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
});

const emit = defineEmits<{
    "update:modelValue": [value: boolean];
}>();

// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
const queryLoading = ref(false);
const tableRef = ref();
const formRef = ref();

// ===== 查询条件（静态默认值） =====
const formData = ref({
    segId: undefined as number | undefined,
    projId: undefined as number | undefined,
    amtType: "prod" as "prod" | "payable",
    periodStart: dayjs().subtract(1, "month").format("YYYY-MM"),
    periodEnd: dayjs().format("YYYY-MM"),
    conTypeId: undefined as number | undefined,
    payMethod: 2 as number | undefined,
    unit: "万元" as "万元" | "元",
    conIds: [] as number[],
});

// 金额类型
const amtTypeOptions = [
    { label: "产值", value: "prod" },
    { label: "应付", value: "payable" },
];

// 校验规则
const formRules: FormRules = {
    segId: [{ required: true, message: "请选择业务板块", trigger: "change" }],
    projId: [{ required: true, message: "请选择项目", trigger: "change" }],
    periodStart: [
        {
            validator: (_rule: any, _value: any, callback: any) => {
                const { periodStart, periodEnd } = formData.value;
                if (!periodStart || !periodEnd) {
                    callback(new Error("请选择产值审批期间"));
                } else if (periodStart > periodEnd) {
                    callback(new Error("结束月份不能早于开始月份"));
                } else {
                    callback();
                }
            },
            trigger: "change",
        },
    ],
};

// 单位
const unitOptions = [
    { label: "万元", value: "万元" },
    { label: "元", value: "元" },
];

// 已选合同数量
const selectedContractCount = computed(() => formData.value.conIds?.length || 0);

// 金额小数位：万元 2 位、元 2 位（后续按业务规则调整）
const decimalPlaces = computed(() => 2);

// 金额格式化
const formatAmt = (value: any) => formatThousandWithPlaces(value, decimalPlaces.value);

// ===== 静态表格数据 =====
const tableData = ref<any[]>([
    {
        id: 1,
        checked: false,
        conSysNo: "HT-2024-0001",
        conName: "××项目总承包施工合同",
        supName: "××建筑工程有限公司",
        lastMonthProdVal: 12580000,
        curMonthProdVal: 2360000,
        curMonthTotalProdVal: 14940000,
    },
    {
        id: 2,
        checked: false,
        conSysNo: "HT-2024-0002",
        conName: "××项目装饰装修分包合同",
        supName: "××建筑装饰工程有限公司",
        lastMonthProdVal: 8420000,
        curMonthProdVal: 1150000,
        curMonthTotalProdVal: 9570000,
    },
    {
        id: 3,
        checked: false,
        conSysNo: "HT-2024-0003",
        conName: "××项目机电安装分包合同",
        supName: "××机电安装工程有限公司",
        lastMonthProdVal: 6180000,
        curMonthProdVal: 860000,
        curMonthTotalProdVal: 7040000,
    },
    {
        id: 4,
        checked: false,
        conSysNo: "HT-2024-0004",
        conName: "××项目材料采购合同",
        supName: "××建材贸易有限公司",
        lastMonthProdVal: 3260000,
        curMonthProdVal: 520000,
        curMonthTotalProdVal: 3780000,
    },
    {
        id: 5,
        checked: false,
        conSysNo: "HT-2024-0005",
        conName: "××项目监理服务合同",
        supName: "××建设监理有限公司",
        lastMonthProdVal: 980000,
        curMonthProdVal: 120000,
        curMonthTotalProdVal: 1100000,
    },
]);

// 表格列
const columns = computed<any>(() => [
    { type: "checkbox", width: 50, fixed: "left" },
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "conSysNo", label: "合同编号", minWidth: 170 },
    { prop: "conName", label: "合同名称", minWidth: 220 },
    { prop: "supName", label: "供应商", minWidth: 170 },
    {
        prop: "lastMonthProdVal",
        label: "截止上月累计产值",
        minWidth: 140,
        formatter: (value: any) => formatAmt(value),
    },
    {
        prop: "curMonthProdVal",
        label: "本月产值",
        minWidth: 120,
        formatter: (value: any) => formatAmt(value),
    },
    {
        prop: "curMonthTotalProdVal",
        label: "截止本月产值",
        minWidth: 130,
        formatter: (value: any) => formatAmt(value),
    },
    { prop: "action", label: "操作", width: 110, slots: { default: "action" } },
]);

// ===== 勾选逻辑 =====
const isAllSelected = computed(
    () => tableData.value.length > 0 && tableData.value.every((row) => row.checked),
);
const isIndeterminate = computed(
    () => tableData.value.some((row) => row.checked) && !isAllSelected.value,
);

const handleSelectAll = (val: boolean) => {
    tableData.value.forEach((row) => {
        row.checked = !!val;
    });
};

// ===== 操作（静态占位，接口待接入） =====
const handleQuery = async () => {
    const valid = await formRef.value?.validate().catch(() => false);
    if (!valid) return;
    queryLoading.value = true;
    setTimeout(() => {
        queryLoading.value = false;
        ElMessage.info("静态页面：查询接口待接入");
    }, 300);
};

const handleChooseContract = () => {
    ElMessage.info("静态页面：合同选择弹窗待接入");
};

const handleGenerateReport = () => {
    if (selectedContractCount.value === 0) {
        ElMessage.warning("请先选择合同");
        return;
    }
    ElMessage.info("静态页面：生成报表（封面/明细）接口待接入");
};

const handleBatchExport = () => {
    if (selectedContractCount.value === 0) {
        ElMessage.warning("请先选择合同");
        return;
    }
    ElMessage.info("静态页面：批量导出接口待接入");
};

const handleRowGenerate = (row: any) => {
    ElMessage.info(`静态页面：生成报表（${row?.conSysNo || ""}）接口待接入`);
};

const handleRowExport = (row: any) => {
    ElMessage.info(`静态页面：导出（${row?.conSysNo || ""}）接口待接入`);
};

// 关闭弹窗
const handleClose = () => {
    dialogVisible.value = false;
};

// 监听 modelValue
watch(
    () => props.modelValue,
    (val) => {
        dialogVisible.value = val;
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

<style lang="scss" scoped>
.batch-tabulate-wrapper {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

// ===== 操作栏 =====
.table-toolbar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 24px;
    padding: 0 4px;

    .el-button+.el-button {
        margin-left: 0;
    }
}
</style>

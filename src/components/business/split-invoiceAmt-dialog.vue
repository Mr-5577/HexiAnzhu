<!-- 拆分发票金额 弹窗组件 -->
<template>
    <base-modal v-model="dialogVisible" title="金额拆分" top="15vh" width="800px" @confirm="handleConfirm"
        @close="handleClose">
        <div class="split-invoiceAmt-wrapper">
            <!-- 发票总金额 -->
            <div class="invoiceAmt-container">
                <span class="label">发票总金额：</span>
                <span class="value">{{ invoiceAmt }}</span>
            </div>
            <!-- 表格区域 -->
            <div class="table-wrapper">
                <vxe-editable-table ref="splitTableRef" v-model="tableData" :columns="tableColumns" row-key="uuid"
                    :height="'300px'" :readonly="false" :pagination="false">
                    <template #actions="{ row }">
                        <el-button type="primary" link @click="handleAdd()">
                            拆分
                        </el-button>
                        <el-button type="danger" link @click="handleDelete(row)">
                            删除
                        </el-button>
                    </template>
                </vxe-editable-table>
                <div class="total-summary">
                    拆分总金额合计：<span>{{ formatDecimal(splitInvoiceAmt) }}</span>
                </div>
            </div>
        </div>
    </base-modal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { v4 as uuidv4 } from "uuid";
import BigNumber from "bignumber.js";
import { formatDecimal, toBig } from "@/utils/big-number";
import { ElMessage } from "element-plus";

defineOptions({ name: "split-invoiceAmt-dialog" });

// Props
interface Props {
    modelValue: boolean;
    invoiceAmt: number; // 发票总金额（外部传入）
    descStr?: string; // 摘要（外部传入）
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: false,
    invoiceAmt: 0,
    descStr: "",
});

// Emits
const emit = defineEmits<{
    "update:modelValue": [value: boolean];
    success: [str: string];
}>();
// 分摊金额合计
const splitInvoiceAmt = computed(() => {
    let total = new BigNumber(0);
    tableData.value.forEach((item) => {
        total = total.plus(toBig(item.Amount || 0));
    });
    return total.decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber();
});

const splitTableRef = ref();
// 弹窗显示状态
const dialogVisible = ref(props.modelValue);
// 表格数据
const tableData = ref<any[]>([]);
// 表格基础列
const tableColumns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60 },
    {
        prop: "describe", label: "说明", editable: true, editType: "input", editRules: [
            {
                field: "describe",
                required: true,
                message: "请输入说明",
            },
        ],
    },
    {
        prop: "Amount", label: "分摊金额", width: 150, editable: true, editType: "number", min: 0, editRules: [
            {
                field: "Amount",
                required: true,
                message: "请输入分摊金额",
            },
            {
                validator(data) {
                    const { cellValue } = data;
                    // 校验金额是否大于0
                    if (cellValue <= 0) {
                        return new Error("金额必须大于0");
                    }
                },
            },
        ],
    },
    { label: "操作", width: 150, editable: false, slots: { default: "actions" }, fixed: "right" },
];

// 处理摘要
const handleDescStr = () => {
    if (!props.descStr) return;
    const descArr = props.descStr.split(";");
    const rows = descArr.map((desc, index) => ({
        uuid: uuidv4(),
        describe: desc,
        Amount: 0,
    }));
    tableData.value = rows;
};
const handleAdd = () => {
    const newRow = {
        uuid: uuidv4(),
        describe: "",
        Amount: 0,
    };
    tableData.value = [...tableData.value, newRow];
};
const handleDelete = (row: any) => {
    tableData.value = tableData.value.filter((item) => item.uuid !== row.uuid);
};
// 校验列表说明和金额必填
const validateTableData = async () => {
    if (!tableData.value.length) {
        throw new Error("请至少添加一条拆分记录");
    }
    const $tableRef = splitTableRef.value;
    if ($tableRef) {
        try {
            await $tableRef.validate();
        } catch {
            throw new Error("表格校验未通过，请检查说明和分摊金额");
        }
    }
    tableData.value.forEach((row, index) => {
        const rowNo = index + 1;
        // 说明必填（trim 后非空，排除纯空格）
        if (!row.describe || !String(row.describe).trim()) {
            throw new Error(`第 ${rowNo} 行说明不能为空`);
        }
        // 金额必填
        if (row.Amount === null || row.Amount === undefined || row.Amount === "") {
            throw new Error(`第 ${rowNo} 行分摊金额不能为空`);
        }
        // 金额必须为合法数字且 > 0（使用 BigNumber 判断，避免浮点误差）
        const amount = toBig(row.Amount);
        if (amount.isNaN() || !amount.isFinite()) {
            throw new Error(`第 ${rowNo} 行分摊金额格式不正确`);
        }
        if (!amount.gt(0)) {
            throw new Error(`第 ${rowNo} 行分摊金额必须大于 0`);
        }
    });

    // 用 BigNumber 精确比较合计与发票总金额
    const total = toBig(splitInvoiceAmt.value);
    const invoiceTotal = toBig(props.invoiceAmt);
    if (!total.eq(invoiceTotal)) {
        throw new Error(
            `拆分金额合计(${formatDecimal(total)})与发票总金额(${formatDecimal(invoiceTotal)})不一致`,
        );
    }
};
// 确认
const handleConfirm = async () => {
    try {
        await validateTableData();
    } catch (e: any) {
        ElMessage.error(e.message || "校验失败");
        return;
    }
    // 把列表的描述和金额拼接为字符串，传给父组件
    const str = tableData.value
        .filter((row) => row.describe && String(row.describe).trim())
        .map((row) => `${String(row.describe).trim()}：${formatDecimal(row.Amount)}`)
        .join("；");

    emit("success", str);
    handleClose();
};
// 关闭弹窗
const handleClose = () => {
    dialogVisible.value = false;
    tableData.value = [];
};

// 监听 modelValue
watch(
    () => props.modelValue,
    (val) => {
        dialogVisible.value = val;
        if (val) {
            // handleDescStr();
            handleAdd(); // 打开弹窗时默认添加一行
        }
    },
);

// 监听 dialogVisible 同步给父组件
watch(dialogVisible, (val) => {
    emit("update:modelValue", val);
});
</script>

<style lang="scss" scoped>
.split-invoiceAmt-wrapper {
    display: flex;
    flex-direction: column;
    min-height: 400px;

    .invoiceAmt-container {
        display: flex;
        align-items: center;
        margin-bottom: 10px;

        .label {
            font-size: 16px;
            font-weight: 600;
            color: #333;
        }

        .value {
            font-size: 18px;
            color: #f56c6c;
        }
    }

    .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        overflow: hidden;

        .total-summary {
            padding: 10px 15px;
            font-size: 16px;
            font-weight: 600;
            color: #303133;
            background: #f5f7fa;
            border-radius: 4px;
            margin-top: 10px;

            span {
                color: #f56c6c;
                font-size: 18px;
            }
        }
    }
}
</style>
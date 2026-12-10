<!-- 批量制表：按条件筛选合同，勾选后批量出表（每份合同 = 封面 + 明细） -->
<template>
    <div class="batch-tabulation-wrapper">
        <!-- 查询卡片 -->
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
                    <el-form-item label="业务板块" prop="segId">
                        <BaseEnumSelect v-model="queryParams.segId" :options="segOptions" labelKey="segName"
                            valueKey="id" :clearable="false" placeholder="请选择业务板块" :width="'220px'"
                            @change="handleSegChange" />
                    </el-form-item>

                    <el-form-item label="项目名称" prop="projId">
                        <ProjectSelector v-model="queryParams.projId" :clearable="false" :width="220" :link-seg="true"
                            :seg-ids="projLinkSegId" @change="handleSearch" />
                    </el-form-item>

                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="conTypeSegIds" />
                    </el-form-item>

                    <el-form-item label="单位" prop="unit">
                        <el-select v-model="queryParams.unit" placeholder="请选择单位" :clearable="false"
                            style="width: 220px" @change="handleSearch">
                            <el-option label="万元" value="万元" />
                            <el-option label="元" value="元" />
                        </el-select>
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <el-button type="primary" @click="handleSearch" class="btn-search" :loading="submitLoading">
                    <el-icon>
                        <Search />
                    </el-icon>
                    搜索
                </el-button>
                <el-button @click="handleReset" class="btn-reset" :loading="submitLoading">
                    <el-icon>
                        <Refresh />
                    </el-icon>
                    重置
                </el-button>
                <el-button type="primary" plain :loading="exportLoading" :disabled="selectedCount === 0"
                    @click="handleExport" class="btn-export">
                    <el-icon>
                        <Download />
                    </el-icon>
                    批量制表导出(封面/明细){{ selectedCount > 0 ? `（${selectedCount}）` : "" }}
                </el-button>
            </template>
        </BaseSearchCard>

        <!-- 表格卡片 -->
        <div class="table-card">
            <vxe-editable-table v-model="paginatedData" :columns="columns" :rowKey="'conSysNo'" :loading="tableLoading"
                :readonly="true" :pagination="true" :total="total" :page-size="pageSize" :current-page="currentPage"
                @pagination-change="handlePaginationChange">
                <!-- 勾选：表头（当前页全选） -->
                <template #selHeader>
                    <el-checkbox :model-value="isAllPageSelected" :indeterminate="isPageIndeterminate"
                        @change="handleToggleAllPage" @click.stop />
                </template>
                <!-- 勾选：单元格 -->
                <template #selCell="{ row }">
                    <el-checkbox :model-value="isSelected(row)" @change="toggleRow(row)" @click.stop />
                </template>
                <!-- 行内操作：单份合同导出 / 取消勾选 -->
                <template #actions="{ row }">
                    <el-button link type="primary" @click="handleExportOne(row)">制表导出</el-button>
                    <!-- <el-button link type="danger" @click="handleRemove(row)">移除</el-button> -->
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { Download, Refresh, Search } from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { ElMessage } from "element-plus";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { reportManageApi } from "@/api/cost/contract-manage/report-manage-api";
import { buildTree } from "@/utils/tree";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import { useOutputSelection } from "./use-output-selection";

defineOptions({ name: "batch-tabulation" });

const {
    selectedRows,
    selectedCount,
    context,
    isSelected,
    toggleRow,
    addRows,
    removeRow,
    removeRows,
    clear: clearSelection,
    setContext,
} = useOutputSelection();

const queryParams = ref({
    segId: undefined as number | undefined,
    projId: undefined as number | undefined,
    conTypeIdList: [] as number[],
    unit: "万元",
    // 产值审批期间：按需求未放进条件栏，默认取当前月（出表时用于封面/明细的期间文字）
    endMonth: dayjs().format("YYYY-MM"),
});

// 选择“全部” → 查询地产板块（orgId=2）的项目
const projLinkSegId = computed<number>(() => {
    if (!queryParams.value.segId) return undefined;
    if (queryParams.value.segId === 9999) return 2;
    return queryParams.value.segId;
});

// 合同分类联动板块：全部(9999)按地产+建筑查询
const conTypeSegIds = computed<number[]>(() => {
    if (!queryParams.value.segId) return [];
    if (queryParams.value.segId === 9999) return [2, 7];
    return [queryParams.value.segId];
});

const segOptions = ref([]);
const conTypeTreeData = ref([]);

const tableLoading = ref(false);
const tableData = ref([]);
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const submitLoading = ref(false);
const exportLoading = ref(false);

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end);
});

// ===== 当前页全选 =====
const pageRows = computed(() => paginatedData.value || []);

/** 当前页是否全部勾选 */
const isAllPageSelected = computed(
    () => pageRows.value.length > 0 && pageRows.value.every((row) => isSelected(row)),
);

/** 当前页是否部分勾选（表头复选框半选态） */
const isPageIndeterminate = computed(() => {
    const count = pageRows.value.filter((row) => isSelected(row)).length;
    return count > 0 && count < pageRows.value.length;
});

/** 表头复选框：只作用于当前页 */
const handleToggleAllPage = (checked: boolean) => {
    if (checked) addRows(pageRows.value);
    else removeRows(pageRows.value);
};

const columns: any = computed(() => {
    const unit = queryParams.value.unit;
    const decimalPlaces = unit === "万元" ? 4 : 2;
    return [
        // 勾选列：用插槽自绘，勾选态取自共享 store，支持跨页保留
        { label: "", width: 50, fixed: "left", slots: { header: "selHeader", default: "selCell" } },
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "conSysNo", label: "合同编号", width: 220, fixed: "left" },
        { prop: "conName", label: "合同名称", minWidth: 220 },
        { prop: "supName", label: "供应商", minWidth: 170 },
        {
            prop: "lastMonthProdVal", label: `截止上月累计产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
        },
        {
            prop: "curMonthProdVal", label: `本月产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
        },
        {
            prop: "curMonthTotalProdVal", label: `截止本月累计产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
        },
        { label: "操作", width: 140, fixed: "right", slots: { default: "actions" } },
    ];
});

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

const buildParams = () => {
    const { segId, projId, ...rest } = queryParams.value;
    let segIdList: number[] = [];
    if (segId) {
        if (segId == 9999) {
            // 全部传空数组
            segIdList = [];
        } else {
            segIdList = [segId];
        }
    }
    return {
        ...rest,
        segIdList,
        projIdList: projId ? [projId] : [],
    };
};

// 获取列表数据（复用产值申报概览的列表接口）
const getDataList = async () => {
    // 只要触发重新查询，之前勾选的合同一律清空，必须重新勾选
    clearSelection();

    if (!queryParams.value.projId) {
        tableData.value = [];
        total.value = 0;
        ElMessage.warning("请先选择项目");
        return;
    }
    if (submitLoading.value) return;
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        const params = buildParams();
        const res = await reportManageApi.getProdValReport(params);
        if (res.code === 200) {
            const list = res.data || [];
            tableData.value = list;
            total.value = list.length;
            // 出表上下文（第 3 步生成封面/明细时使用）
            setContext({
                segId: queryParams.value.segId,
                projId: queryParams.value.projId,
                endMonth: queryParams.value.endMonth,
                unit: queryParams.value.unit,
            });
        }
    } catch (error) {
        console.error("获取项目产值列表失败:", error);
    } finally {
        submitLoading.value = false;
        tableLoading.value = false;
    }
};

const handleSearch = () => {
    currentPage.value = 1;
    pageSize.value = 20;
    getDataList();
};

const handleReset = () => {
    currentPage.value = 1;
    pageSize.value = 20;
    // 1. 业务板块 → 默认第一个
    selectedDefaultSeg();
    // 2. 项目 → 清空，需重新选择
    queryParams.value.projId = undefined;
    // 3. 单位 → 万元
    queryParams.value.unit = "万元";
    // 4. 合同分类 → 建安类
    queryParams.value.conTypeIdList = [];
    setDefaultConType();
    // 5. 已选合同 → 清空
    clearSelection();
    tableData.value = [];
    total.value = 0;
};

const handleRemove = (row: any) => {
    removeRow(row);
};

// ===== 导出：封面 =====
/**
 * 生成下载文件名：产值封面_{期间}_{份数}份
 * 期间取当前月（YYYY-MM），份数取本次出表的合同数，便于用户在下载目录里区分批次。
 */
const buildFileName = (count: number) => {
    const period = dayjs().format("YYYY-MM-DD");
    return `产值封面_${period}_${count}份`;
};

/**
 * 导出封面 —— 批量导出与行内导出共用同一个入口
 *
 * 执行步骤：
 *   ① 空数据直接拦截，避免生成一个空文件让用户以为导出成功
 *   ② exportLoading 防重复提交：导出期间按钮转圈，防止连点下载出多个文件
 *   ③ 按需加载 export-cover（exceljs 约 1.4MB，不能放在页面初始包里）
 *   ④ 把出表所需的上下文（单位、产值期间）传给 exportCover，由它换算金额并生成工作簿
 *   ⑤ 按 exportCover 的返回值给成功提示；异常只记日志，不打断页面
 *   ⑥ finally 复位 loading，保证失败也能再次点击
 *
 * 金额单位说明：列表里的金额跟随「单位」下拉（万元/元），
 * 封面一律按「元」出纸，换算在 exportCover → toCoverData 里做，这里不处理。
 *
 * @param rows 需要出封面的合同行：批量导出传已勾选集合，行内导出传单个合同
 */
const doExportCover = async (rows: any[]) => {
    // ① 没有选中任何合同，直接提示返回
    if (!rows || rows.length === 0) {
        ElMessage.warning("请先勾选需要打印的合同");
        return;
    }
    // ② 正在导出中，忽略重复点击
    if (exportLoading.value) return;
    try {
        exportLoading.value = true;
        // ③ 动态引入：只有真正点导出时才加载 exceljs 相关代码
        const { exportCover } = await import("./print/export-cover");
        // ④ 单位 / 产值期间取自查询上下文（context 在 getDataList 成功后写入）
        const done = await exportCover(rows, {
            unit: context.value.unit,
            endMonth: context.value.endMonth,
            fileName: buildFileName(rows.length),
        });
        // ⑤ done=true 表示已触发下载
        if (done) ElMessage.success(`已生成 ${rows.length} 份封面`);
    } catch (error) {
        console.error("导出封面失败:", error);
    } finally {
        // ⑥ 无论成功失败都要复位，否则按钮会一直转圈
        exportLoading.value = false;
    }
};

/** 批量导出：把已勾选的合同全部出成封面（一份合同一张 sheet） */
const handleExport = () => doExportCover(selectedRows.value);

/** 行内导出：只出当前这一份合同，包成单元素数组复用同一套逻辑 */
const handleExportOne = (row: any) => doExportCover(row ? [row] : []);

// ===== 基础数据 =====
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true });
        if (res.code === 200 && res.data) {
            const list = res.data || [];
            // 判断是否同时存在“地产”和“建筑”
            const hasDiChan = list.some((item) => item.id === 2); // 地产
            const hasJianZhu = list.some((item) => item.id === 7); // 建筑
            if (hasDiChan && hasJianZhu) {
                // 构造“全部”选项
                const allOption = { id: 9999, segName: "全部" };
                segOptions.value = [allOption, ...list];
            } else {
                segOptions.value = list;
            }
        }
    } catch (error) {
        console.error("获取业务板块列表失败:", error);
    }
};

const selectedDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const firstSeg = segOptions.value[0];
        if (firstSeg) {
            queryParams.value.segId = firstSeg.id;
        }
    }
};

const handleSegChange = async (val: number) => {
    queryParams.value.conTypeIdList = [];
    queryParams.value.projId = undefined;
    await nextTick();
    handleSearch();
};

/**
 * 获取合同分类
 */
const getConTypeData = async () => {
    try {
        const res = await conTypeApi.getConTypeList();
        if (res.code === 200) {
            conTypeTreeData.value = buildTree(res.data || []); // 构建树形结构
        }
    } catch (error) {
        console.error("获取合同分类失败:", error);
    }
};

// 合同分类默认选中建安类
const setDefaultConType = () => {
    const jianAnNode = conTypeTreeData.value.find((item) => item.conTypeCode == "2" && item.pid === 0);
    if (jianAnNode) {
        queryParams.value.conTypeIdList = collectLeafIds(jianAnNode);
    }
};

// 获取合同分类叶子节点ID集合
const collectLeafIds = (node, result = []) => {
    if (!node.children || node.children.length === 0) {
        // 叶子节点
        result.push(node.id);
        return result;
    }
    node.children.forEach((child) => collectLeafIds(child, result));
    return result;
};

onMounted(async () => {
    await Promise.all([getSegOptions(), getConTypeData()]);
    // 设置默认合同分类
    setDefaultConType();
    // 默认选中第一个业务板块
    selectedDefaultSeg();
    // 首次进入不自动查询（未选项目），由用户选择项目后触发
});
</script>

<style lang="scss" scoped>
.batch-tabulation-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 10px 10px;
    box-sizing: border-box;
    background: #f5f7fa;
    overflow-y: auto;

    // ===== 表格卡片 =====
    .table-card {
        flex: 1;
        min-height: 0;
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
        border: 1px solid #edf2f7;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        padding: 12px 12px;
    }

    // ===== 响应式 =====
    @media screen and (max-width: 1200px) {
        .search-card .search-form .action-buttons {
            margin-left: 0;
            width: 100%;
            justify-content: flex-end;
            padding-top: 4px;
        }
    }
}
</style>

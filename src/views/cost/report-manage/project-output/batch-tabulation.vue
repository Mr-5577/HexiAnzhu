<!-- 批量制表：按条件筛选合同，勾选后批量出表（每份合同 = 封面 + 明细） -->
<template>
    <div class="batch-tabulation-wrapper">
        <!-- 查询卡片 -->
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
                    <el-form-item label="业务归属" prop="segId">
                        <BaseEnumSelect v-model="queryParams.segId" :options="segOptions" labelKey="segName"
                            valueKey="id" :clearable="false" placeholder="请选择业务归属" :width="'220px'"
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
                    <el-form-item label="审批截止月份" prop="endMonth">
                        <el-date-picker v-model="queryParams.endMonth" type="month" value-format="YYYY-MM"
                            placeholder="请选择审批截止月份" :clearable="false" style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="产值确认方式" prop="payMethod">
                        <BaseEnumSelect v-model="queryParams.payMethod" :options="PayTypeEnum" placeholder="请选择产值确认方式"
                            :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="管理类型" prop="manageType">
                        <BaseEnumSelect v-model="queryParams.manageType" :options="ManageTypeEnum" :filterable="false"
                            placeholder="请选择管理类型" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="单位" prop="unit">
                        <el-select v-model="queryParams.unit" placeholder="请选择单位" :clearable="false"
                            style="width: 220px" @change="handleSearch" disabled>
                            <el-option label="万元" value="万元" />
                            <el-option label="元" value="元" />
                        </el-select>
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入供应商、合同名称、合同编号" width="636px" />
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
                <!-- 批量制表导出：下拉选择金额类型（导出格式，非查询条件），点击菜单项即开始导出 -->
                <el-dropdown @command="handleBatchExport" :disabled="selectedCount === 0 || exportLoading">
                    <el-button type="primary" plain :loading="exportLoading" class="btn-export">
                        批量制表导出{{ selectedCount > 0 ? `（${selectedCount}）` : "" }}
                        <el-icon class="export-caret">
                            <ArrowDown />
                        </el-icon>
                    </el-button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item :command="1">按产值制表</el-dropdown-item>
                            <el-dropdown-item :command="2">按应付制表</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </template>
        </BaseSearchCard>

        <!-- 表格卡片 -->
        <div class="table-card">
            <vxe-editable-table ref="tableRef" v-model="paginatedData" :columns="columns" :rowKey="'conSysNo'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" :cross-page-selection="true" @selection-change="handleSelectionChange"
                @pagination-change="handlePaginationChange">
                <template #actions="{ row }">
                    <!-- 行内导出与批量导出共用同一套下拉：选择金额类型后立即导出当前合同 -->
                    <el-dropdown @command="(type: AmountType) => handleExportOne(row, type)">
                        <el-button link type="primary" :loading="exportingKey === row.conSysNo">
                            制表导出
                            <el-icon>
                                <ArrowDown />
                            </el-icon>
                        </el-button>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item :command="1">按产值制表</el-dropdown-item>
                                <el-dropdown-item :command="2">按应付制表</el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { ArrowDown, Refresh, Search } from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { useRouter } from "vue-router";
import { ElMessage, ElNotification } from "element-plus";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { reportManageApi } from "@/api/cost/contract-manage/report-manage-api";
import { buildTree } from "@/utils/tree";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import { ManageTypeEnum, PayTypeEnum } from "@/constants/contract-manage/enums";
import type { AmountType } from "./print/types";
import { INITIAL_DATE, INITIAL_MONTH } from "@/utils/date-util";

defineOptions({ name: "batch-tabulation" });
const router = useRouter();

const tableRef = ref();
const selectedRows = ref<any[]>([]);
const selectedCount = computed(() => selectedRows.value.length);

const handleSelectionChange = (rows: any[]) => {
    selectedRows.value = rows || [];
};

const queryParams = ref({
    segId: undefined as number | undefined,
    projId: undefined as number | undefined,
    conTypeIdList: [] as number[],
    endMonth: dayjs().format("YYYY-MM"), // 产值确认截止月份（单月 yyyy-MM），必填
    payMethod: 2,   // 产值确认方式：1-按进度 2-按材料到货
    manageType: undefined, // 合同管理类型
    unit: "元",
    keyWord: undefined,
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
const exportingKey = ref<string | null>(null); // 行内导出中的合同编号，用于行内按钮精确转圈

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end);
});

// ===== 清空勾选（重新查询 / 重置时调用，含跨页保留记录）=====
const clearSelection = () => {
    tableRef.value?.clearSelection();
    selectedRows.value = [];
};

const columns: any = computed(() => {
    const unit = queryParams.value.unit;
    const decimalPlaces = unit === "万元" ? 4 : 2;
    return [
        // 勾选列：交给表格组件，cross-page-selection 已实现跨页保留
        { type: "checkbox", width: 50, fixed: "left" },
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "conSysNo", label: "合同编号", width: 220, fixed: "left" },
        { prop: "conName", label: "合同名称", minWidth: 220 },
        { prop: "supName", label: "供应商", minWidth: 170 },
        {
            prop: "lastMonthProdVal", label: `截止上月累计产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
            clickable: true,
            onClick: (data) => {
                viewMaterialDetail(data, 'lastMonthProdVal')
            },
        },
        {
            prop: "curMonthProdVal", label: `本月产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
            clickable: true,
            onClick: (data) => {
                viewMaterialDetail(data, 'curMonthProdVal')
            },
        },
        {
            prop: "curMonthTotalProdVal", label: `截止本月累计产值(${unit})`, width: 180,
            formatter: (value: any) => formatThousandWithPlaces(value, decimalPlaces),
            clickable: true,
            onClick: (data) => {
                viewMaterialDetail(data, 'curMonthTotalProdVal')
            },
        },
        { label: "操作", width: 140, fixed: "right", slots: { default: "actions" } },
    ];
});
// 穿透到 材料接手产值明细报表
const viewMaterialDetail = (data: any, type: string) => {
    const { conId, segId, projId } = data;
    const { endMonth } = queryParams.value; // 产值确认截止月份（单月 yyyy-MM），必填
    if (!data[type]) {
        ElMessage.warning("暂无产值数据！");
        return;
    }
    if (!endMonth) {
        ElMessage.warning("请选择审批截止月份");
        return;
    }
    // 上月月份
    const lastMonth = dayjs(endMonth).subtract(1, 'month').format('YYYY-MM');
    const archDateMap: Record<string, string[]> = {
        lastMonthProdVal: [INITIAL_MONTH, lastMonth], // 截止上月累计产值
        curMonthProdVal: endMonth ? [endMonth, endMonth] : [], // 本月产值
        curMonthTotalProdVal: endMonth ? [INITIAL_MONTH, endMonth] : [], // 截止本月累计产值
    };
    const params = {
        source: "batchTabulation",
        conId: conId,
        segId: segId,
        projId: projId,
        archDate: archDateMap[type] ?? [],
    };
    router.push({
        path: "/report/material-detail",
        query: {
            data: JSON.stringify(params),
            _t: Date.now().toString(),
        },
    });
}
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

// ===== 查询前置校验：板块、项目、产值审批期间为必选条件 =====
const validateQueryParams = () => {
    if (!queryParams.value.segId) {
        ElMessage.warning("请选择业务板块");
        return false;
    }
    if (!queryParams.value.projId) {
        ElMessage.warning("请选择项目");
        return false;
    }
    if (!queryParams.value.endMonth) {
        ElMessage.warning("请选择审批截止月份");
        return false;
    }
    return true;
};

// 获取列表数据
const getDataList = async () => {
    // 只要触发重新查询，之前勾选的合同一律清空，必须重新勾选
    clearSelection();
    if (!validateQueryParams()) {
        tableData.value = [];
        total.value = 0;
        return;
    }
    if (submitLoading.value) return;
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        const params = buildParams();
        const res = await reportManageApi.getProdValReport(params);
        if (res.code === 200) {
            tableData.value = res?.data || [];
            total.value = res?.data?.length || 0;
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
    // 业务板块 → 默认第一个
    selectedDefaultSeg();
    // 项目 → 清空，需重新选择
    queryParams.value.projId = undefined;
    // 单位 → 元
    queryParams.value.unit = "元";
    queryParams.value.keyWord = undefined;
    queryParams.value.manageType = undefined;
    // 合同分类 → 建安类
    queryParams.value.conTypeIdList = [];
    // 审批截止月份 → 当前月
    queryParams.value.endMonth = dayjs().format("YYYY-MM");
    queryParams.value.payMethod = 2; // 默认材料到货确认
    setDefaultConType();
    // 5. 已选合同 → 清空
    clearSelection();
    tableData.value = [];
    total.value = 0;
};

// ===== 导出：封面 + 明细 =====
/**
 * 生成下载文件名：产值制表_{期间}_{份数}份
 * 期间取当前日期（YYYY-MM-DD），份数取本次制表的合同数
 */
const buildFileName = (count: number, amountType: AmountType = 1) => {
    const period = dayjs().format("YYYY-MM-DD");
    const amountTypeText = amountType === 1 ? "产值" : "应付";
    return `${amountTypeText}制表_${period}_${count}份`;
};

/**
 * 拉取单个合同的明细分组数据（班组 → 明细行）
 * 明细接口按合同维度查询：conId 定位合同，segIdList/projIdList 取列表行自带值，
 */
const fetchDetailGroups = async (row: any): Promise<any[]> => {
    try {
        const res = await reportManageApi.getMaterialRecvSumReport({
            conId: row.conId,
            segIdList: [row.segId],
            projIdList: [row.projId],
            endMonth: queryParams.value.endMonth, // 审批截止月份
        });
        if (res.code === 200) {
            return res.data || [];
        }
    } catch (error) {
        console.error("获取合同产值明细失败:", error);
    }
    return [];
};

/**
 * 导出合同文件 —— 批量导出与行内导出共用同一个入口
 *
 * 每个合同 = 一个 xlsx 文件（封面 + 明细 两张 sheet）：
 *   单份合同 → 直接下载一个 xlsx
 *   多份合同 → 逐合同拉明细后，全部 xlsx 打进一个 zip 下载
 *
 * 执行步骤：
 *   ① 空数据直接拦截，避免生成一个空文件让用户以为导出成功
 *   ② exportLoading 防重复提交：导出期间按钮转圈，防止连点下载出多个文件
 *   ③ 弹出"导出中"通知（duration:0 不自动关闭），并并行逐合同请求明细分组数据（与 rows 一一对应）
 *   ④ 按需加载 export-contracts（exceljs/jszip 较大，不能放在页面初始包里），
 *      由它换算金额并生成「封面+明细」工作簿
 *   ⑤ 先关闭"导出中"通知，再按成功/失败弹终态通知（失败只记日志，不打断页面）
 *   ⑥ finally 兜底关闭未关闭的"导出中"通知并复位 loading，保证失败也能再次点击
 *
 * 金额单位说明：列表里的金额跟随「单位」下拉（万元/元），
 * 封面一律按「元」出纸，换算在 toCoverData 里做；明细金额由明细接口按元返回，不做换算。
 *
 * @param rows 需要出表的合同行：批量导出传已勾选集合，行内导出传单个合同
 * @param amountType 金额类型：1-产值 2-应付（由导出下拉菜单选择传入，默认产值）
 */
const doExportContracts = async (rows: any[], amountType: AmountType = 1) => {
    // ① 没有选中任何合同，直接提示返回
    if (!rows || rows.length === 0) {
        ElMessage.warning("请先勾选需要打印的合同");
        return;
    }
    // ② 正在导出中，忽略重复点击
    if (exportLoading.value) return;
    // 行内导出（单份）记录当前行 key，仅该行按钮转圈；批量导出由工具栏按钮转圈
    exportingKey.value = rows.length === 1 ? rows[0].conSysNo : null;
    let loadingNotify: any = null;
    try {
        exportLoading.value = true;
        // ③ 弹出"导出中"通知（参照发票查验 loadingNotify 模式：duration:0，结束后手动 close）
        loadingNotify = ElNotification({
            title: "导出中",
            message: `正在导出 ${rows.length} 份合同文件（按${amountType === 2 ? "应付" : "产值"}制表），请稍候...`,
            type: "info",
            position: "top-right",
            duration: 0, // 不自动关闭
        });
        // 并行拉取每个合同的明细数据，保持与 rows 一一对应
        const groupsList = await Promise.all(rows.map((row) => fetchDetailGroups(row)));
        // ④ 动态引入：只有真正点导出时才加载 exceljs / jszip 相关代码
        const { exportContractFile, exportContractsZip } = await import("./print/export-contracts");
        const options = {
            unit: queryParams.value.unit,
            // 出表上下文的产值期间 = 所选产值审批期间（封面/明细的期间文字由它派生）
            endMonth: queryParams.value.endMonth,
            // 金额类型：决定明细表数值列（1=产值，2=应付）
            amountType: amountType,
        };
        if (rows.length === 1) {
            // 单份合同：直接下载一个 xlsx（封面 + 明细）
            await exportContractFile(rows[0], groupsList[0], options);
        } else {
            // 多份合同：每个合同一个 xlsx，统一打进 zip
            await exportContractsZip(rows, groupsList, {
                ...options,
                fileName: buildFileName(rows.length, amountType),
            });
        }
        // ⑤ 先关闭"导出中"通知，再弹终态通知
        loadingNotify?.close();
        loadingNotify = null;
        ElNotification({
            title: "导出完成",
            message: `已生成 ${rows.length} 份合同文件`,
            type: "success",
            position: "top-right",
            duration: 4500,
        });
    } catch (error) {
        console.error("导出合同文件失败:", error);
        loadingNotify?.close();
        loadingNotify = null;
        ElNotification({
            title: "导出失败",
            message: "导出合同文件失败，请稍后重试",
            type: "error",
            position: "top-right",
            duration: 4500,
        });
    } finally {
        // ⑥ 兜底关闭"导出中"通知（异常路径已关过一次，这里保证不残留）
        loadingNotify?.close();
        // 无论成功失败都要复位，否则按钮会一直转圈
        exportLoading.value = false;
        exportingKey.value = null;
    }
};

/** 批量导出：把已勾选的合同全部出成「封面+明细」文件并打包下载（command 为下拉菜单选中的金额类型） */
const handleBatchExport = (amountType: AmountType) => doExportContracts(selectedRows.value, amountType);

/** 行内导出：只出当前这一份合同，包成单元素数组复用同一套逻辑 */
const handleExportOne = (row: any, amountType: AmountType = 1) => doExportContracts(row ? [row] : [], amountType);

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

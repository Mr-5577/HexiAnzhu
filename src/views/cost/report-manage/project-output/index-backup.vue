<!-- 产值申报概览 -->
<template>
    <div class="project-output-wrapper">
        <!-- 查询卡片 -->
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
                    <el-form-item label="业务归属" prop="segId">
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
                    <el-form-item label="截止月份" prop="endMonth">
                        <el-date-picker v-model="queryParams.endMonth" type="month" value-format="YYYY-MM"
                            placeholder="请选择截止月份" :clearable="false" style="width: 220px" @change="handleSearch" />
                    </el-form-item>
                    <el-form-item label="归档月份" prop="archMonth">
                        <el-date-picker v-model="queryParams.archMonth" type="monthrange" value-format="YYYY-MM"
                            range-separator="至" start-placeholder="开始月份" end-placeholder="结束月份" style="width: 220px"
                            @change="handleSearch" />
                    </el-form-item>
                    <el-form-item label="产值申报月份" prop="prodValMonth">
                        <el-date-picker v-model="queryParams.prodValMonth" type="monthrange" value-format="YYYY-MM"
                            range-separator="至" start-placeholder="开始月份" end-placeholder="结束月份" style="width: 220px"
                            @change="handleSearch" />
                    </el-form-item>
                    <el-form-item label="产值确认方式" prop="payMethod">
                        <BaseEnumSelect v-model="queryParams.payMethod" :options="PayTypeEnum" placeholder="请选择产值确认方式"
                            :width="'220px'" @change="handleSearch" />
                    </el-form-item>
                    <el-form-item label="管理类型" prop="manageType">
                        <BaseEnumSelect v-model="queryParams.manageType" :options="ManageTypeEnum" :filterable="false"
                            placeholder="请选择管理类型" :width="'220px'" @change="handleSearch" />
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
                <el-dropdown @command="doExport"
                    :disabled="!menuStore.hasExactPermission(PERMISSIONS.PROJECT_OUTPUT_EXPORT)">
                    <el-button type="primary" plain :loading="exportLoading" class="btn-export">
                        <!-- <el-icon>
                            <Download />
                        </el-icon> -->
                        导出
                        <el-icon class="export-caret">
                            <ArrowDown />
                        </el-icon>
                    </el-button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item command="raw">普通导出</el-dropdown-item>
                            <el-dropdown-item command="sheet">制表导出</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </template>
        </BaseSearchCard>

        <!-- 统计卡片 -->
        <div class="statistics-card">
            <div class="stat-item stat-item-last-month">
                <div class="stat-icon"><el-icon>
                        <Calendar />
                    </el-icon></div>
                <div class="stat-content">
                    <span class="stat-label">截止上月累计产值</span>
                    <span class="stat-value">{{ statistics.totalLastMonthOutput }}
                        <span class="stat-unit">{{ queryParams.unit }}</span>
                    </span>
                </div>
            </div>
            <div class="stat-item stat-item-current-month">
                <div class="stat-icon"><el-icon>
                        <Document />
                    </el-icon></div>
                <div class="stat-content">
                    <span class="stat-label">本月产值</span>
                    <span class="stat-value">{{ statistics.totalCurrentMonthOutput }}
                        <span class="stat-unit">{{ queryParams.unit }}</span>
                    </span>
                </div>
            </div>
            <div class="stat-item stat-item-count">
                <div class="stat-icon"><el-icon>
                        <Files />
                    </el-icon></div>
                <div class="stat-content">
                    <span class="stat-label">本月产值</span>
                    <span class="stat-value">{{ statistics.totalCurrentMonthCount }}
                        <span class="stat-unit">份数</span>
                    </span>
                </div>
            </div>
            <div class="stat-item stat-item-total">
                <div class="stat-icon"><el-icon>
                        <TrendCharts />
                    </el-icon></div>
                <div class="stat-content">
                    <span class="stat-label">至本月累计产值</span>
                    <span class="stat-value">{{ statistics.totalCumulativeOutput }}
                        <span class="stat-unit">{{ queryParams.unit }}</span>
                    </span>
                </div>
            </div>
            <div class="stat-item stat-item-settlement">
                <div class="stat-icon"><el-icon>
                        <Money />
                    </el-icon></div>
                <div class="stat-content">
                    <span class="stat-label">结算金额</span>
                    <span class="stat-value">{{ statistics.totalSettlementAmt }}
                        <span class="stat-unit">{{ queryParams.unit }}</span>
                    </span>
                </div>
            </div>
        </div>

        <!-- 表格卡片 -->
        <div class="table-card">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import { Calendar, Document, Files, TrendCharts, Money, Search, Refresh, Download, ArrowDown } from '@element-plus/icons-vue';
import { BigNumber, formatThousandWithPlaces, roundToTwo, toBig } from "@/utils/big-number";
import dayjs from "dayjs";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { reportManageApi } from "@/api/cost/contract-manage/report-manage-api";
import { ElMessage, ElMessageBox } from "element-plus";
import { PERMISSIONS } from "@/constants/permission";
import { useMenuStore } from "@/stores/menu-store";
import { useRoute, useRouter } from "vue-router";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import { buildTree } from "@/utils/tree";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { ManageTypeEnum, PayTypeEnum } from "@/constants/contract-manage/enums";

defineOptions({ name: "project-output" });

const menuStore = useMenuStore();
const router = useRouter();

const queryParams = ref({
    segId: undefined, // 板块ID
    projId: undefined, // 项目ID
    endMonth: dayjs().format("YYYY-MM"), // 截止月份
    archMonth: [],          // 流程归档月份范围 [起, 止]
    prodValMonth: [],       // 产值申报月份范围 [起, 止]
    payMethod: undefined,   // 产值确认方式：1-按进度 2-按材料到货
    manageType: undefined, // 合同管理类型
    unit: '万元', // 单位
    conTypeIdList: [], // 合同分类ID
    keyWord: undefined, // 关键字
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

const statistics = computed(() => {
    const list = tableData.value || [];
    if (list.length === 0) {
        return {
            totalLastMonthOutput: 0,
            totalCurrentMonthOutput: 0,
            totalCurrentMonthCount: 0,
            totalCumulativeOutput: 0,
            totalSettlementAmt: 0,
        };
    }
    // 初始化 BigNumber 累加器（精度安全）
    let totalLastMonthOutput = new BigNumber(0); // 截止上月累计产值
    let totalCurrentMonthOutput = new BigNumber(0); // 本月产值
    let totalCurrentMonthCount = new BigNumber(0); // 本月产值(份数)
    let totalCumulativeOutput = new BigNumber(0); // 至本月累计产值
    let totalSettlementAmt = new BigNumber(0); // 结算金额

    const unit = queryParams.value.unit; // 获取单位
    const decimalPlaces = unit === '万元' ? 4 : 2; // 根据单位设置小数位数

    // toBig 自动处理 null/undefined/非数字
    for (const item of list) {
        totalLastMonthOutput = totalLastMonthOutput.plus(toBig(item.lastMonthProdVal));
        totalCurrentMonthOutput = totalCurrentMonthOutput.plus(toBig(item.curMonthProdVal));
        totalCurrentMonthCount = totalCurrentMonthCount.plus(toBig(item.curMonthProdCnt));
        totalCumulativeOutput = totalCumulativeOutput.plus(toBig(item.curMonthTotalProdVal));
        totalSettlementAmt = totalSettlementAmt.plus(toBig(item.settleAmt));
    }
    return {
        totalLastMonthOutput: formatThousandWithPlaces(totalLastMonthOutput.toNumber(), decimalPlaces),
        totalCurrentMonthOutput: formatThousandWithPlaces(totalCurrentMonthOutput.toNumber(), decimalPlaces),
        totalCurrentMonthCount: totalCurrentMonthCount.toNumber(),
        totalCumulativeOutput: formatThousandWithPlaces(totalCumulativeOutput.toNumber(), decimalPlaces),
        totalSettlementAmt: formatThousandWithPlaces(totalSettlementAmt.toNumber(), decimalPlaces),
    };
})


const columns: any = computed(() => {
    const unit = queryParams.value.unit; // 获取单位
    const decimalPlaces = unit === '万元' ? 4 : 2; // 根据单位设置小数位数
    return [
        { type: "index", label: "序号", width: 60, fixed: "left" },
        { prop: "supName", label: "供应商", width: 150, fixed: "left" },
        { prop: "conName", label: "合同名称", width: 180, fixed: "left" },
        { prop: "conSysNo", label: "合同编号", width: 200 },
        { prop: "taxRate", label: "税率", width: 80, formatter: (value) => value ? `${value}%` : '-' },
        {
            prop: "conAmt",
            label: `合同金额(${unit})`,
            width: 130,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
            headerTip: {
                icon: "QuestionFilled",
                content: "合同金额= 签约金额+补充金额",
                placement: "top",
                width: "200px",
            },
        },
        {
            prop: "completeRatio",
            label: `累计完成比例`,
            width: 120,
            headerTip: {
                icon: "QuestionFilled",
                content: "累计产值/(签约+补充)",
                placement: "top",
                width: "200px",
            },
            // 四舍五入并且增加百分符号%
            formatter: (value) => `${roundToTwo(value)}%`,
        },
        {
            prop: "lastMonthProdVal",
            label: `截止上月累计产值(${unit})`,
            width: 170,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
        },
        {
            prop: "curMonthProdVal",
            label: `本月产值(${unit})`,
            width: 120,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
            clickable: true, // 点击单元格触发 onClick 事件
            onClick: (data) => {
                handleCellEventClick(data);
            },
        },
        {
            prop: "curMonthProdCnt",
            label: `本月产值(份数)`,
            width: 130,
            headerTip: {
                icon: "QuestionFilled",
                content: "产值审批完成的单据数",
                placement: "top",
                width: "200px",
            },
        },
        {
            prop: "curMonthTotalProdVal",
            label: `至本月累计产值(${unit})`,
            width: 160,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
            clickable: true, // 点击单元格触发 onClick 事件
            onClick: (data) => {
                handleCellEventClick(data);
            },
        },
        {
            prop: "settleAmt",
            label: `结算金额(${unit})`,
            width: 110,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
        },
        {
            prop: "latestProdVal",
            label: `最新合同产值(${unit})`,
            width: 140,
            formatter: (value) => formatThousandWithPlaces(value, decimalPlaces), // 格式化金额
        },
    ]
});
const handleCellEventClick = (row: any) => {
    if (row) {
        const timestamp = new Date().getTime();
        const params = {
            segId: row.segId,
            projId: row.projId,
            conId: row.conId,
            unit: queryParams.value.unit,
        };
        router.push({
            path: "/report/output-detail",
            query: {
                data: JSON.stringify(params),
                _t: timestamp.toString(),
            },
        });
    }
}
// 获取项目数据

// 获取业务板块
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true });
        if (res.code === 200 && res.data) {
            const list = res.data || [];
            // 判断是否同时存在“地产”和“建筑”
            const hasDiChan = list.some(item => item.id === 2); // 地产
            const hasJianZhu = list.some(item => item.id === 7); // 建筑
            if (hasDiChan && hasJianZhu) {
                // 构造“全部”选项
                const allOption = { id: 9999, segName: '全部' };
                segOptions.value = [allOption, ...list];
            } else {
                segOptions.value = list;
            }
        }
    } catch (error) {
        console.error("获取业务板块列表失败:", error);
    }
};
// 设置默认选中第一个业务归属和归属下的第一个项目
const selectedDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const firstSeg = segOptions.value[0];
        if (firstSeg) {
            queryParams.value.segId = firstSeg.id;
            // 切换板块后，自动选中该板块下的第一个项目
        }
    }
}
const handleSegChange = async (val: number) => {
    queryParams.value.conTypeIdList = [];
    queryParams.value.projId = undefined;
    // 切换板块后自动选中该板块下的第一个项目
    await nextTick();
    handleSearch();
};
/**
 * 递归查找树形结构中的第一个叶子节点 ID（项目）
 * @param tree 树形数据（projectData）
 * @returns 第一个叶子节点的 orgId，若没有则返回 undefined
 */

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end);
});

const buildParams = () => {
    let segIdList = []
    const { segId, projId, archMonth, prodValMonth, ...rest } = queryParams.value;
    if (segId) {
        if (segId == 9999) {
            // 全部传空数组
            segIdList = [];
        } else {
            segIdList = [segId];
        }
    }
    const params = {
        ...rest,
        segIdList: segIdList,
        projIdList: projId ? [projId] : [],
        archMonthStart: archMonth?.[0] || undefined,
        archMonthEnd: archMonth?.[1] || undefined,
        prodValMonthStart: prodValMonth?.[0] || undefined,
        prodValMonthEnd: prodValMonth?.[1] || undefined,
    };
    return params;
}
// 获取列表数据
const getDataList = async () => {
    if (!queryParams.value.projId) {
        tableData.value = [];
        total.value = 0;
        ElMessage.warning("请先选择项目");
        return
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
    // 重置所有查询条件为默认值
    // 1. 业务板块 → 默认第一个
    selectedDefaultSeg();
    // 2. 截止月份 → 当前月
    queryParams.value.endMonth = dayjs().format("YYYY-MM");
    // 3. 单位 → 万元
    queryParams.value.unit = '万元';
    queryParams.value.keyWord = undefined;
    queryParams.value.conTypeIdList = [];
    queryParams.value.archMonth = [];
    queryParams.value.prodValMonth = [];
    queryParams.value.payMethod = undefined;
    queryParams.value.manageType = undefined;
    // 合同分类恢复默认：建安类叶子节点
    setDefaultConType();
    // 最后刷新表格
    getDataList();

};

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};
// 导出
const doExport = async (mode: 'raw' | 'sheet') => {
    if (!queryParams.value.projId) {
        tableData.value = [];
        total.value = 0;
        ElMessage.warning("请先选择项目");
        return
    }
    if (exportLoading.value) return;
    try {
        exportLoading.value = true;
        const params = buildParams();
        const fileBlob = await reportManageApi.exportProdValReport({ ...params, isExport: true, exportMode: mode });
        if (!fileBlob || fileBlob.size === 0) {
            ElMessage.warning("导出文件为空，请检查数据");
        } else {
            ElMessage.success("导出成功！");
        }
    } catch (error) {
        console.error("导出失败:", error);
    } finally {
        exportLoading.value = false;
    }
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
    const jianAnNode = conTypeTreeData.value.find(item => item.conTypeCode == '2' && item.pid === 0);
    if (jianAnNode) {
        queryParams.value.conTypeIdList = collectLeafIds(jianAnNode);
    }
}
// 获取合同分类叶子节点ID集合
const collectLeafIds = (node, result = []) => {
    if (!node.children || node.children.length === 0) {
        // 叶子节点
        result.push(node.id);
        return result;
    }
    node.children.forEach(child => collectLeafIds(child, result));
    return result;
}

onMounted(async () => {
    await Promise.all([getSegOptions(), getConTypeData()]);
    // 设置默认合同分类
    setDefaultConType();
    // 先默认选中第一个业务板块
    selectedDefaultSeg();
    // 再获取数据列表
    getDataList();
});
</script>

<style lang="scss" scoped>
.project-output-wrapper {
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

    // ===== 统计卡片 =====
    .statistics-card {
        display: flex;
        align-items: center;
        background: #ffffff;
        border-radius: 12px;
        padding: 10px 24px;
        margin-bottom: 10px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
        flex-shrink: 0;
        border: 1px solid #edf2f7;
        flex-wrap: wrap;
        gap: 4px 0;

        .stat-item {
            display: flex;
            align-items: center;
            gap: 12px;
            flex: 1;
            min-width: 140px;
            padding: 4px 0;

            .stat-icon {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 18px;
                flex-shrink: 0;
            }

            .stat-content {
                display: flex;
                flex-direction: column;
                gap: 1px;

                .stat-label {
                    font-size: 13px;
                    color: #718096;
                    font-weight: 400;
                }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1a2332;
                    font-variant-numeric: tabular-nums;
                    letter-spacing: 0.3px;

                    .stat-unit {
                        font-size: 13px; // 比数值略小，但依然清晰
                        font-weight: 600; // 加粗，更醒目
                        color: #4a5568; // 与数值主色区分（数值为 #1a2332）
                        opacity: 0.8; // 稍微柔和一点，不抢数值风头
                    }
                }
            }

            // 各统计项主题色
            &.stat-item-last-month {
                .stat-icon {
                    background: #e8f0fe;
                    color: #5b8dd9;
                }

                .stat-value {
                    color: #5b8dd9;
                }
            }

            &.stat-item-current-month {
                .stat-icon {
                    background: #e8f5e9;
                    color: #66bb6a;
                }

                .stat-value {
                    color: #66bb6a;
                }
            }

            &.stat-item-count {
                .stat-icon {
                    background: #fdf6ec;
                    color: #d9a656;
                }

                .stat-value {
                    color: #d9a656;
                }
            }

            &.stat-item-total {
                .stat-icon {
                    background: #e3f0ff;
                    color: #4a8fc1;
                }

                .stat-value {
                    color: #4a8fc1;
                }
            }

            &.stat-item-settlement {
                .stat-icon {
                    background: #fde8e8;
                    color: #d96c6c;
                }

                .stat-value {
                    color: #d96c6c;
                }
            }
        }
    }

    // ===== 表格卡片 =====
    .table-card {
        flex: 1;
        min-height: 0;
        background: #ffffff;
        border-radius: 12px;
        // padding: 15px 15px 8px 15px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
        border: 1px solid #edf2f7;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        padding: 12px 12px;

        .custom-table {
            flex: 1;
            min-height: 0;
        }
    }

    // ===== 响应式 =====
    @media screen and (max-width: 1200px) {
        .search-card .search-form .action-buttons {
            margin-left: 0;
            width: 100%;
            justify-content: flex-end;
            padding-top: 4px;
        }

        .statistics-card {
            .stat-item {
                min-width: 120px;
            }
        }
    }
}
</style>
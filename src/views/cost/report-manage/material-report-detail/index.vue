<!-- 材料接收产值申报明细 -->
<template>
    <div class="material-report-detail-wrapper">
        <!-- 查询卡片 -->
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
                    <el-form-item label="业务板块" prop="segId">
                        <el-select v-model="queryParams.segId" placeholder="请选择业务板块" style="width: 220px"
                            @change="changeSeg">
                            <el-option v-for="item in segOptions" :key="item.id" :label="item.segName"
                                :value="item.id" />
                        </el-select>
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIdList">
                        <el-cascader v-model="queryParams.projIdList" :options="projectData" :collapse-tags="true"
                            :collapse-tags-tooltip="true" :max-collapse-tags="1" :show-all-levels="false" :props="{
                                expandTrigger: 'hover',
                                emitPath: false,
                                checkStrictly: false,
                                value: 'orgId',
                                label: 'orgName',
                                children: 'children',
                                multiple: true,
                            }" placeholder="请选择项目" style="width: 220px" clearable filterable />
                    </el-form-item>
                    <el-form-item label="接收日期" prop="recvDate">
                        <el-date-picker v-model="queryParams.recvDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="产值申报日期" prop="reqDate">
                        <el-date-picker v-model="queryParams.reqDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="是否申报产值" prop="isProd">
                        <BaseEnumSelect v-model="queryParams.isProd" :options="isProdEnum" clearable placeholder="请选择"
                            :width="'220px'" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入接收单号、合同编号、合同名称、供应商名称、预算类别、材料类别、物料名称、产值单号"
                    width="636px" />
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
                <el-button type="primary" :loading="exportLoading" @click="handleExport" class="btn-export" plain
                    :disabled="!menuStore.hasExactPermission(PERMISSIONS.MATERIAL_DETAIL_EXPORT)">
                    <el-icon>
                        <Download />
                    </el-icon>
                    导出
                </el-button>
            </template>
        </BaseSearchCard>
        <MaterialStatsCard v-bind="stats" />
        <!-- 表格卡片 -->
        <div class="table-card">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'uuid'"
                :loading="tableLoading" :readonly="true" :show-footer="false" :pagination="true" :total="total"
                :page-size="pageSize" :current-page="currentPage" @pagination-change="handlePaginationChange">
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { Search, Refresh, Download } from '@element-plus/icons-vue';
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { reportManageApi } from "@/api/cost/contract-manage/report-manage-api";
import { ElMessage } from "element-plus";
import { useRoute, useRouter } from "vue-router";
import { BigNumber, formatThousandWithPlaces, roundBy, toBig } from "@/utils/big-number";
import { PERMISSIONS } from "@/constants/permission";
import { useMenuStore } from "@/stores/menu-store";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import MaterialStatsCard from "./material-statistics-card.vue";
import { v4 as uuidv4 } from "uuid";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "material-report-detail" });

const route = useRoute();
const router = useRouter();
const menuStore = useMenuStore();

const isProdEnum = [
    { label: "是", value: "yes" },
    { label: "否", value: "no" },
]
const queryParams = ref({
    segId: undefined,
    projIdList: [],
    recvDate: [],
    reqDate: [],
    keyWord: undefined,
    isProd: undefined,
    conId: undefined, // 合同ID（从合同执行概览穿透带入）
});

const segOptions = ref([]);
const projectOptions = ref([]);

const tableLoading = ref(false);
const tableData = ref([]);      // 过滤后的数据（供分页/统计）
const rawTableData = ref([]);   // 接口返回的原始全量数据
const currentPage = ref(1);
const pageSize = ref(20);
const total = ref(0);
const submitLoading = ref(false);
const exportLoading = ref(false);

// 保存初始查询参数快照（不包含 conId）
const initialFilters = ref<any>({});

// 辅助：获取当前查询参数的深拷贝副本（排除 conId）
const getSnapshot = (params: any) => {
    // 使用 JSON 序列化/反序列化实现深拷贝，简单可靠
    const { conId, ...rest } = params;
    return JSON.parse(JSON.stringify(rest));
};

// 板块切换后项目数据
const projectData = computed(() => {
    const segId = queryParams.value.segId;
    if (segId) {
        if (segId === 9999) {
            // 选择“全部” → 返回地产板块（orgId=2）的项目
            return projectOptions.value.filter((item) => item.orgId === 2) || [];
        } else {
            return projectOptions.value.filter((item) => item.orgId === segId) || [];
        }
    } else {
        return [];
    }
});

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目名称", width: 150, fixed: "left" },
    { prop: "recvNo", label: "接收单号", width: 150, fixed: "left" },
    {
        label: "接收产值",
        children: [
            // { prop: "segName", label: "业务板块", width: 90 },
            // { prop: "projName", label: "项目名称", width: 150 },
            // { prop: "recvNo", label: "接收单号", width: 150 },
            { prop: "recvDate", label: "接收日期", width: 110 },
            { prop: "conSysNo", label: "合同编号", width: 150 },
            { prop: "conName", label: "合同名称", width: 200 },
            { prop: "supName", label: "供应商", width: 160 },
            { prop: "materialType", label: "材料类型", width: 90 },
            { prop: "budgetType", label: "预算类别", width: 130 },
            { prop: "materialCategory", label: "材料类别", width: 130 },
            { prop: "materialName", label: "材料名称", width: 160 },
            { prop: "spec", label: "规格", width: 100 },
            { prop: "brand", label: "品牌", width: 100 },
            { prop: "materialQuality", label: "材质", width: 100 },
            { prop: "unit", label: "单位", width: 80 },
            { prop: "recvNum", label: "接收数量", width: 100 },
            {
                prop: "recvPrice", label: "接收单价", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            {
                prop: "recvProdVal", label: "接收产值", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            { prop: "recvTeam", label: "接收班组", width: 150 },
            { prop: "recvUser", label: "接收人", width: 90 },
        ],
    },

    {
        label: "产值申报",
        children: [
            {
                prop: "prodBillNo", label: "产值单号", width: 150,
                clickable: true, // 点击单元格触发 onClick 事件
                onClick: (data) => {
                    handleCellEventClick(data)
                },
            },
            {
                prop: "applyProdVal", label: "申报产值", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            {
                prop: "applyPayAmt", label: "申报应付", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            {
                prop: "costProdVal", label: "成本确认产值", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            {
                prop: "costPayAmt", label: "成本确认应付", width: 110,
                formatter: (v) => formatThousandWithPlaces(v),
            },
            { prop: "prodStatusName", label: "产值审批状态", width: 110 },
            { prop: "prodDate", label: "产值申报日期", width: 110 },
            { prop: "applyUser", label: "申报人", width: 90 },
        ],
    },
];

// 查看单据详情
const handleCellEventClick = (row) => {
    if (!row.bizId) return
    router.push({
        path: "/con/output-declaration/detail",
        query: {
            prodId: row.bizId, // 产值ID
        },
    });
}

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end).map((item) => ({
        ...item,
        uuid: uuidv4(), // 为当前页的每一行生成 UUID
    }));
});

const stats = computed(() => {
    const list = tableData.value || [];
    let recvProdVal = new BigNumber(0);
    let applyProdVal = new BigNumber(0);
    let applyPayAmt = new BigNumber(0);
    let costProdVal = new BigNumber(0);
    let costPayAmt = new BigNumber(0);

    for (const item of list) {
        recvProdVal = recvProdVal.plus(toBig(item.recvProdVal));
        applyProdVal = applyProdVal.plus(toBig(item.applyProdVal));
        applyPayAmt = applyPayAmt.plus(toBig(item.applyPayAmt));
        costProdVal = costProdVal.plus(toBig(item.costProdVal));
        costPayAmt = costPayAmt.plus(toBig(item.costPayAmt));
    }

    return {
        recvProdVal: roundBy(recvProdVal, 2),
        applyProdVal: roundBy(applyProdVal, 2),
        applyPayAmt: roundBy(applyPayAmt, 2),
        costProdVal: roundBy(costProdVal, 2),
        costPayAmt: roundBy(costPayAmt, 2),
    };
});

const buildParams = () => {
    const { recvDate, reqDate, segId, isProd, ...rest } = queryParams.value;
    let segIdList: number[] = [];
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
        segIdList,
        recvDateStart: recvDate?.[0],
        recvDateEnd: recvDate?.[1],
        reqDateStart: reqDate?.[0],
        reqDateEnd: reqDate?.[1],
    };
    return params;
}
// 前端过滤：根据 isProd 过滤 prodBillNo 是否有值
const applyLocalFilter = () => {
    const isProd = queryParams.value.isProd;
    let list = rawTableData.value;
    if (isProd === "yes") {
        list = list.filter((item) => !!item.prodBillNo);
    } else if (isProd === "no") {
        list = list.filter((item) => !item.prodBillNo);
    }
    tableData.value = list;
    total.value = list.length;
};
// 获取列表数据
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        const params = buildParams();
        const res = await reportManageApi.getMaterialRecvReport({ ...params });
        if (res.code === 200) {
            rawTableData.value = res.data || [];
            applyLocalFilter();   // 请求成功后应用前端过滤
        }
    } catch (error) {
        console.error("获取列表失败:", error);
    } finally {
        submitLoading.value = false;
        tableLoading.value = false;
    }
};

const handleSearch = () => {
    currentPage.value = 1;
    pageSize.value = 20;

    // 比较当前条件与初始快照是否一致，条件变化则清除穿透带入的 conId
    const currentSnapshot = getSnapshot(queryParams.value);
    if (JSON.stringify(currentSnapshot) !== JSON.stringify(initialFilters.value)) {
        queryParams.value.conId = undefined;
    }

    getDataList();
};

const handleReset = () => {
    currentPage.value = 1;
    pageSize.value = 20;
    Object.keys(queryParams.value).forEach((key) => {
        if (Array.isArray(queryParams.value[key])) {
            queryParams.value[key] = [];
        } else {
            queryParams.value[key] = undefined;
        }
    });
    // 清除路由上的穿透参数，避免刷新/回退时再次带出合同条件
    router.replace({ path: route.path, query: {} });
    // 恢复默认板块
    selectedDefaultSeg();
    // 重置后重新记录快照
    initialFilters.value = getSnapshot(queryParams.value);
    getDataList();
};

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

const handleExport = async () => {
    try {
        exportLoading.value = true;
        const params = buildParams();
        const fileBlob = await reportManageApi.exportMaterialRecvReport({ ...params, isExport: true });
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

// 项目数据
const getProjectOptions = async () => {
    try {
        const res = await projectAreaApi.getSegMguProjList();
        if (res.code === 200) {
            projectOptions.value = res.data || [];
        }
    } catch (error) {
        console.error("获取项目列表失败:", error);
    }
};

// 业务板块数据
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true });
        if (res.code === 200 && res.data) {
            const list = res.data || [];
            // 判断是否同时存在“地产”和“建筑”
            const hasDiChan = list.some(item => item.id === 2);
            const hasJianZhu = list.some(item => item.id === 7);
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

// 设置默认选中第一个业务归属
const selectedDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const firstSeg = segOptions.value[0];
        if (firstSeg) {
            queryParams.value.segId = firstSeg.id;
            changeSeg();
        }
    }
};

// 板块切换 → 清空项目
const changeSeg = () => {
    queryParams.value.projIdList = [];
};

// 处理查询参数（支持从合同执行概览穿透带入合同ID）
const initQueryParams = () => {
    // console.log("解析路由参数", route.query);
    if (route.query?.data) {
        try {
            const routeData = JSON.parse(route.query.data as string);
            if (routeData) {
                if (routeData.segId !== undefined && routeData.segId !== null && routeData.segId !== "") {
                    // 路由带了板块，直接使用
                    queryParams.value.segId = Number(routeData.segId);
                } else {
                    // 未带板块时优先选中“全部”（不过滤板块），避免默认板块把合同数据过滤掉
                    const allSeg = segOptions.value.find((item) => item.id === 9999);
                    queryParams.value.segId = allSeg ? allSeg.id : undefined;
                }
                // 合同ID（穿透查询的核心条件）
                queryParams.value.conId = routeData.conId;
            }
        } catch (error) {
            console.error("解析路由参数失败，使用默认值", error);
            selectedDefaultSeg();
        }
    } else {
        // 没有路由参数，默认选中第一个业务板块
        selectedDefaultSeg();
    }
    // 保存初始快照（在完成所有默认值赋值之后）
    initialFilters.value = getSnapshot(queryParams.value);
};

onMounted(async () => {
    await Promise.all([getProjectOptions(), getSegOptions()]);
    // 解析路由参数（含默认板块处理）
    initQueryParams();
    // 获取数据
    getDataList();
});
</script>

<style lang="scss" scoped>
.material-report-detail-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 15px 16px;
    box-sizing: border-box;
    background: #f5f7fa;
    overflow-y: auto;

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
    }

    // ===== 响应式适配 =====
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
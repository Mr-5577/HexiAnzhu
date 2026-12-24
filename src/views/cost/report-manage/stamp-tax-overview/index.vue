<!-- 印花税 列表 -->
<template>
    <div class="stamp-duty-wrapper">
        <BaseSearchCard :showExpandButton="true">
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <BaseEnumSelect v-model="queryParams.segId" :options="segOptions" :valueKey="'id'"
                            :labelKey="'segName'" :clearable="false" placeholder="请选择业务板块" :width="'220px'"
                            @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIdList">
                        <ProjectSelector v-model="queryParams.projIdList" :width="220" multiple :link-seg="true"
                            :seg-ids="projLinkSegId" />
                    </el-form-item>
                    <el-form-item label="印花税税目" prop="stampSubIdList">
                        <BaseEnumSelect v-model="queryParams.stampSubIdList" :options="stampDutyOption" :valueKey="'id'"
                            :labelKey="'dicLabel'" multiple placeholder="请选择税目" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="归属期间" prop="periodDate">
                        <el-date-picker v-model="queryParams.periodDate" type="monthrange" range-separator="至"
                            value-format="YYYY-MM" start-placeholder="开始月份" end-placeholder="结束月份"
                            style="width: 220px" />
                    </el-form-item>
                    <!-- <el-form-item label="合同分类" prop="conTypeIdList">
                        <BaseEnumCascader v-model="queryParams.conTypeIdList" :options="conTypeOptions" value-key="id"
                            label-key="conTypeName" multiple placeholder="请选择合同分类" :width="220" />
                    </el-form-item> -->
                    <el-form-item label="审批状态" prop="auditStatusList">
                        <BaseEnumSelect v-model="queryParams.auditStatusList" :options="statusOptions" multiple
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="签约状态" prop="signStatus">
                        <BaseEnumSelect v-model="queryParams.signStatus" :options="SignStatusEnum" placeholder="请选择签约状态"
                            :width="'220px'" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、供应商名称、创建人、甲方公司" width="636px" />
                <el-button type="primary" :loading="submitLoading" @click="handleSearch">
                    <el-icon>
                        <Search />
                    </el-icon> 搜索
                </el-button>
                <el-button :loading="submitLoading" @click="handleReset">
                    <el-icon>
                        <Refresh />
                    </el-icon> 重置
                </el-button>
                <el-button type="primary" plain :loading="exportLoading" @click="handleExport"
                    :disabled="!menuStore.hasExactPermission(PERMISSIONS.STAMP_TAX_EXPORT)">
                    <el-icon>
                        <Download />
                    </el-icon> 导出
                </el-button>
            </template>
        </BaseSearchCard>

        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #signStatus="{ row }">
                    <el-tag size="small" :type="getEnumType(SignStatusEnum, row?.signStatus || 0)">
                        {{ getEnumLabel(SignStatusEnum, row?.signStatus || 0) }}
                    </el-tag>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { formatPercent, formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { reportStatusEnum } from "@/views/cost/report-manage/utils/common.ts";
import BaseInput from "@/components/base/base-input.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import { reportManageApi } from "@/api/cost/contract-manage/report-manage-api";
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from "@/constants/permission";
import { ElMessage } from "element-plus";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api.ts";
import { buildTree } from "@/utils/tree";
import { safeFormatDate, toMonthFirstDay, toMonthLastDay } from "@/utils/date-util";
import { SignStatusEnum } from "@/constants/contract-manage/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";

defineOptions({ name: "stamp-tax-overview" });

const menuStore = useMenuStore();
const queryParams = ref({
    segId: undefined as number | undefined,
    projIdList: [] as number[],
    stampSubIdList: [] as number[], // 印花税税目（多选）
    periodDate: [] as string[], // 归属期间 [开始月份, 结束月份]
    auditStatusList: [] as number[], // 审批状态（多选）
    conTypeIdList: [] as number[] | undefined, // 合同分类（多选）
    signStatus: undefined as number | undefined, // 签约状态
    keyWord: undefined as string | undefined,
});
// 选择“全部” → 查询地产板块（orgId=2）的项目
const projLinkSegId = computed<number>(() => {
    if (!queryParams.value.segId) return undefined;
    if (queryParams.value.segId === 9999) return 2;
    return queryParams.value.segId;
});

const segOptions = ref([]); // 业务板块选项
const conTypeOptions = ref([]); // 合同分类选项
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);
// 只取审批状态为审批中/已审批的数据
// const statusOptions = reportStatusEnum.filter((it) => [10, 40].includes(it.value));
const statusOptions = [
    { label: "审批中", value: 1 },
    { label: "已审批", value: 2 },
];

// 印花税税目
const stampDutyOption = computed(() => getDictList(dictMapping.stampDuty))

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目", width: 120, fixed: "left" },
    { prop: "conName", label: "合同名称", minWidth: 150, fixed: "left" },
    { prop: "conSysNo", label: "合同编号", width: 200, fixed: "left" },
    { prop: "isAddName", label: "是否补充合同", width: 110 },
    { prop: "conTypeName", label: "合同分类", width: 120 },
    { prop: "supName", label: "供应商名称", minWidth: 150 },
    { prop: "companyName", label: "甲方公司", width: 180 },
    { prop: "signDate", label: "签约时间", width: 110 },
    {
        prop: "signAmt", label: "签约金额(含税)", width: 130,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    {
        prop: "signAmtNotTax", label: "签约金额(不含税)", width: 140,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    { slots: { default: "signStatus" }, label: "签约状态", minWidth: 90 },
    { prop: "stampSubName", label: "印花税税目", width: 130 },
    { prop: "stampSubRate", label: "印花税率", width: 90, formatter: (val) => `${val || 0}%` },
    {
        prop: "stampBaseAmt", label: "计税依据", width: 120,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    {
        prop: "stampTaxAmt", label: "印花税额", width: 110,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    { prop: "stampPeriod", label: "归属期间", width: 100, formatter: (val) => safeFormatDate(val) },
    { prop: "mainConSysNo", label: "主合同编号", width: 200 },
    { prop: "conStatusName", label: "审批状态", width: 100 },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建日期", width: 110 },
];

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end);
});

const buildParams = () => {
    let segIdList = [];
    const { periodDate, segId, ...rest } = queryParams.value;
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
        periodStart: toMonthFirstDay(periodDate?.[0]),
        periodEnd: toMonthLastDay(periodDate?.[1]),
    };
};

// 获取列表数据
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        tableData.value = [];
        const params = buildParams();
        const res = await reportManageApi.getStampTaxReport(params);
        if (res.code === 200) {
            tableData.value = res.data || [];
            total.value = res.data?.length || 0;
        }
    } catch (error) {
        console.error("获取印花税列表失败:", error);
    } finally {
        submitLoading.value = false;
        tableLoading.value = false;
    }
};

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

const resetPagination = () => {
    currentPage.value = 1;
    pageSize.value = 20;
};

const handleSearch = () => {
    resetPagination();
    getDataList();
};

const handleReset = () => {
    Object.keys(queryParams.value).forEach((key) => {
        if (Array.isArray(queryParams.value[key])) {
            queryParams.value[key] = [];
        } else {
            queryParams.value[key] = undefined;
        }
    });
    resetPagination();
    selectedDefaultSeg();
    getDataList();
};

// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true;
        const params = buildParams();
        const fileBlob = await reportManageApi.exportStampTaxReport({ ...params, isExport: true });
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
// ---- 数据字典 ----
const { getDictList, loadDicts } = useDict(
    [dictMapping.stampDuty],
);
// 获取业务板块
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true });
        if (res.code === 200 && res.data) {
            const list = res.data || [];
            // 判断是否同时存在“地产”和“建筑”
            const hasDiChan = list.some((item) => item.id === 2); // 地产
            const hasJianZhu = list.some((item) => item.id === 7); // 建筑

            if (hasDiChan && hasJianZhu) {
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

// 获取合同分类
const getConTypeOption = async (segIds: number[]) => {
    try {
        const res = await conTypeApi.getConTypeList({ segIdList: segIds });
        if (res.code === 200) {
            conTypeOptions.value = buildTree(res.data || []);
        }
    } catch (error) {
        console.error("获取合同分类失败:", error);
    }
};
// 设置默认选中第一个业务板块
const selectedDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const firstSeg = segOptions.value[0];
        if (firstSeg) {
            queryParams.value.segId = firstSeg.id;
            changeSeg(firstSeg.id);
        }
    }
};
// 板块切换
const changeSeg = (val: number) => {
    queryParams.value.projIdList = [];
    queryParams.value.conTypeIdList = [];
    conTypeOptions.value = [];
    // 选择“全部”时按地产2 ，建筑7 查询
    if (val) {
        const querySegIds = val === 9999 ? [2, 7] : [val];
        getConTypeOption(querySegIds);
    }
};

onMounted(async () => {
    await Promise.all([loadDicts(), getSegOptions()]);
    // 先设置默认板块
    selectedDefaultSeg();
    // 再加载表格数据
    getDataList();
});
</script>

<style lang="scss" scoped>
.stamp-duty-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 10px 14px;
    box-sizing: border-box;
    background: #f8f6f6;

    .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
        overflow: hidden;
        padding: 12px 12px;
    }
}
</style>
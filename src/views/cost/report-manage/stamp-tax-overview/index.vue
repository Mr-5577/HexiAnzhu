<!-- 印花税 列表 -->
<template>
    <div class="stamp-duty-wrapper">
        <BaseSearchCard :showExpandButton="true">
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <SegSelector v-model="queryParams.segId" :width="220" :isAuth="true" @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIds">
                        <BaseEnumCascader v-model="queryParams.projIds" :options="projectData" value-key="orgId"
                            label-key="orgName" multiple expand-trigger="hover" placeholder="请选择项目" :width="220" />
                    </el-form-item>
                    <el-form-item label="印花税税目" prop="stampTaxItems">
                        <EnumSelect v-model="queryParams.stampTaxItems" :options="stampTaxItemOptions" :valueKey="'id'"
                            :labelKey="'name'" multiple clearable placeholder="请选择税目" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="归属期间" prop="belongMonth">
                        <el-date-picker v-model="queryParams.belongMonth" type="monthrange" range-separator="至"
                            value-format="YYYY-MM" start-placeholder="开始月份" end-placeholder="结束月份"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="审批状态" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="statusOptions" multiple clearable
                            placeholder="请选择状态" :width="'220px'" />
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
                <el-button type="primary" plain :loading="exportLoading" @click="handleExport">
                    <el-icon>
                        <Download />
                    </el-icon> 导出
                </el-button>
            </template>
        </BaseSearchCard>

        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="columns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import { reportStatusEnum } from "@/views/cost/report-manage/utils/common.ts";
import BaseInput from "@/components/base/base-input.vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import BaseEnumCascader from "@/components/base/base-enum-cascader.vue";

defineOptions({ name: "stamp-duty-overview" });

const queryParams = ref({
    segId: undefined as number | undefined,
    projIds: [] as number[],
    stampTaxItems: [] as any[], // 印花税税目（多选）
    belongMonth: [] as string[], // 归属期间 [开始月份, 结束月份]
    wfStatus: [] as number[], // 审批状态（多选）
    keyWord: undefined as string | undefined,
});

const projectOptions = ref([]); // 项目选项
const stampTaxItemOptions = ref([]); // 印花税税目选项
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);
// 只取审批状态为审批中/已审批的数据
const statusOptions = reportStatusEnum.filter((it) => [10, 40].includes(it.value));
const projectData = computed(() => {
    const segId = queryParams.value.segId;
    if (segId) {
        return projectOptions.value.filter((item) => item.orgId == segId) || [];
    } else {
        return [];
    }
});

const columns: TableColumnItem[] = [
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目", width: 120, fixed: "left" },
    { prop: "contractName", label: "合同名称", minWidth: 150, fixed: "left" },
    { prop: "contractNo", label: "合同编号", width: 160 },
    { prop: "isSupplement", label: "是否补充合同", width: 110 },
    { prop: "conTypeName", label: "合同分类", width: 120 },
    { prop: "supName", label: "供应商名称", minWidth: 150 },
    { prop: "compName", label: "甲方公司", width: 180 },
    { prop: "signDate", label: "签约时间", width: 110 },
    {
        prop: "signAmtTaxIncl", label: "签约金额(含税)", width: 130,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    {
        prop: "signAmtTaxExcl", label: "签约金额(不含税)", width: 140,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    { prop: "stampTaxItemName", label: "印花税税目", width: 130 },
    { prop: "stampTaxRate", label: "印花税率", width: 90 },
    {
        prop: "taxBase", label: "计税依据", width: 120,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    {
        prop: "stampTaxAmt", label: "印花税额", width: 110,
        formatter: (val) => formatThousandWithPlaces(val),
    },
    { prop: "belongMonth", label: "归属期间", width: 100 },
    { prop: "mainContractNo", label: "主合同编号", width: 160 },
    { prop: "wfStatusName", label: "审批状态", width: 100 },
    { prop: "createByName", label: "创建人", width: 100 },
    { prop: "createTime", label: "创建日期", width: 160 },
];

const buildParams = () => {
    const { belongMonth, segId, ...rest } = queryParams.value;
    return {
        ...rest,
        segIds: segId ? [segId] : [],
        belongMonthStart: belongMonth?.[0],
        belongMonthEnd: belongMonth?.[1],
    };
};

// 获取列表数据
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        tableData.value = [];
        const params = {
            ...buildParams(),
            pageNum: currentPage.value,
            pageSize: pageSize.value,
        };
        // const res = await stampTaxApi.getStampTaxLedger(params);
        // if (res.code === 200 && res.data) {
        //     tableData.value = res.data?.records || [];
        //     total.value = res.data?.total || 0;
        // }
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
    getDataList();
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
    getDataList();
};

// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true;
        const params = buildParams();
        // const fileBlob = await stampTaxApi.exportStampTaxLedger({ ...params, isExport: true });
        // if (!fileBlob || fileBlob.size === 0) {
        //     ElMessage.warning("导出文件为空，请检查数据");
        // } else {
        //     ElMessage.success("导出成功！");
        // }
    } catch (error) {
        console.error("导出失败:", error);
    } finally {
        exportLoading.value = false;
    }
};
// 获取项目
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
// 板块切换
const changeSeg = (val: number) => {
    queryParams.value.projIds = [];
};

onMounted(async () => {
    await getProjectOptions();
    await getDataList();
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
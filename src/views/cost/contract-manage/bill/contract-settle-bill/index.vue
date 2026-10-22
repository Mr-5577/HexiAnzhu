<!-- 合同结算 单据列表 -->
<template>
    <div class="contract-settle-bill-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <SegSelector v-model="queryParams.segId" :width="220" multiple :isAuth="true"
                            @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIds">
                        <ProjectSelector v-model="queryParams.projIds" :width="220" multiple />
                    </el-form-item>
                    <el-form-item label="生产专业" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="proProfOptions" :labelKey="'dicLabel'" :valueKey="'id'" clearable
                            placeholder="请选择生产专业" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable />
                    </el-form-item>
                    <el-form-item label="审批状态" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" multiple clearable
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="创建日期" prop="applyDate">
                        <el-date-picker v-model="queryParams.applyDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="结算最终签字日期" prop="archDate">
                        <el-date-picker v-model="queryParams.archDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <el-input v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、结算单号、结算标题、供应商名称、甲方签约公司" clearable
                    style="width:636px" />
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
                <el-button type="primary" class="add-btn" @click="handleAdd">
                    <el-icon>
                        <Plus />
                    </el-icon>
                    新增
                </el-button>
                <el-button type="primary" plain :loading="exportLoading" @click="handleExport">
                    <el-icon>
                        <Download />
                    </el-icon> 导出
                </el-button>
            </template>
        </BaseSearchCard>
        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="tableColumns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #action="{ row }">
                    <el-button type="primary" link class="row-link" @click="handleEdit(row)"
                        :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
                        编辑
                    </el-button>
                    <el-button type="primary" link class="row-link" @click="handleDetail(row)">
                        详情
                    </el-button>
                    <el-button type="danger" link class="row-link" @click="handleDelete(row)"
                        :disabled="row.status !== 0 || row.createId !== userStore.userInfo.mdUserId">
                        删除
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { invoiceManageApi } from "@/api/cost/payment-manage/invoice-manage-api";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { reportStatusEnum } from "@/views/cost/report-manage/utils/common.ts";
import { ElMessage, ElMessageBox } from "element-plus";
import { formatThousandWithPlaces } from "@/utils/big-number.ts";
import { useUserStore } from "@/stores/user-store";
import { useRouter } from "vue-router";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";

defineOptions({ name: "contract-settle-bill" });

const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
    segId: undefined,
    projIds: [],
    payCompId: undefined,
    conTypeIdList: [],
    applyDate: [],
    wfStatus: [],
    isLocked: undefined,
    payStatus: undefined,
    finaTypeIds: [],
    archDate: [],
    keyWord: undefined,
});
const companyOptions = ref([]);
const feeTypeOptions = ref([]);
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);
const conAllocVisible = ref(false);
// 数据字典
const { getDictList, loadDicts } = useDict([dictMapping.proProf]);
// 生产专业
const proProfOptions = computed(() => getDictList(dictMapping.proProf));

const tableColumns = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目", minWidth: 120, fixed: "left" },
    { prop: "title", label: "标题", minWidth: 180, fixed: "left" },
    { prop: "settleNo", label: "结算单号", minWidth: 160, fixed: "left" },
    { prop: "contractName", label: "合同名称", minWidth: 180 },
    { prop: "contractNo", label: "合同编号", minWidth: 160 },
    { prop: "supplierName", label: "供应商名称", minWidth: 180 },
    { prop: "signCompanyName", label: "甲方签约公司", minWidth: 180 },
    { prop: "prodName", label: "生产专业", width: 100 },
    { prop: "contractTypeName", label: "合同分类", minWidth: 120 },
    { prop: "settleStatus", label: "结算状态", width: 100 },
    { prop: "declareAmt", label: "申报金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
    { prop: "costAuditAmt", label: "成本审核金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
    {
        prop: "costReduceAmt",
        label: "成本审减金额",
        minWidth: 130,
        headerTip: {
            content: "成本审减金额 = 成本审核金额 - 申报金额",
            icon: "QuestionFilled",
            placement: "top",
        },
        formatter: (v) => formatThousandWithPlaces(v),
    },
    {
        prop: "auditAmt",
        label: "审计审核金额",
        minWidth: 130,
        formatter: (v) => formatThousandWithPlaces(v),
    },
    {
        prop: "auditReduceAmt",
        label: "审计审减金额",
        minWidth: 130,
        headerTip: {
            content: "审计审减金额 = 审计审核金额 - 成本审核金额",
            icon: "QuestionFilled",
            placement: "top",
        },
        formatter: (v) => formatThousandWithPlaces(v),
    },
    {
        prop: "finalSettleAmt",
        label: "最终结算金额",
        minWidth: 130,
        formatter: (v) => formatThousandWithPlaces(v),
    },
    { prop: "finalSignDate", label: "结算最终签字日期", width: 140 },
    { prop: "approveStatus", label: "审批状态", width: 100 },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建时间", width: 150 },
    { label: "操作", width: 100, slots: { default: "action" }, fixed: "right" },
];

const buildParams = () => {
    let segIds = []
    const { applyDate, archDate, segId, ...rest } = queryParams.value;
    if (segId) {
        segIds = [segId];
    } else {
        segIds = [];
    }
    const params = {
        ...rest,
        segIds: segIds,
        reqDateStart: applyDate?.[0],
        reqDateEnd: applyDate?.[1],
        archDateStart: archDate?.[0],
        archDateEnd: archDate?.[1],
    };
    return params;
}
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
        // const res = await invoiceManageApi.getInvoiceLedger(params);
        // if (res.code === 200 && res.data) {
        //     tableData.value = res.data?.records || [];
        //     total.value = res.data?.total || 0;
        // }
    } catch (error) {
        console.error("获取列表失败:", error);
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
    companyOptions.value = [];
    feeTypeOptions.value = [];
    resetPagination();
    getDataList();
};
// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true
        const params = buildParams()
        const fileBlob = await invoiceManageApi.exportInvoiceLedger({ ...params, isExport: true })
        if (!fileBlob || fileBlob.size === 0) {
            ElMessage.warning('导出文件为空，请检查数据')
        } else {
            ElMessage.success('导出成功！')
        }
    } catch (error) {
        console.error('导出失败:', error)
    } finally {
        exportLoading.value = false
    }
}
const handleAdd = () => {
    router.push({
        path: "/bill/con-settle/add",
        query: { t: Date.now() }
    });
};
// 编辑
const handleEdit = async ({ id }) => {
    router.push({
        path: "/bill/con-settle/edit",
        query: {
            settleId: id, // 结算ID
        },
    });
};
// 编辑
const handleDetail = async ({ id }) => {
    router.push({
        path: "/bill/con-settle/detail",
        query: {
            settleId: id, // 结算ID
        },
    });
};
// 删除
const handleDelete = ({ id }) => {
    ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
        .then(async () => {
            try {
                // const res = await outputDeclarationApi.delProdVal({ id });
                // if (res.code === 200) {
                //     ElMessage.success("删除成功");
                //     getDataList();
                // }
            } catch (error) {
                console.error("删除失败:", error);
            }
        })
        .catch(() => { });
};
// 板块切换
const changeSeg = (val: number) => { };

onMounted(() => {
    loadDicts()
    getDataList();
});
</script>

<style lang="scss" scoped>
.contract-settle-bill-wrapper {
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
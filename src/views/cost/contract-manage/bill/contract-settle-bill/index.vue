<!-- 合同结算 单据列表 -->
<template>
    <div class="contract-settle-bill-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="120px">
                    <el-form-item label="业务板块" prop="segIdList">
                        <SegSelector v-model="queryParams.segIdList" :width="220" multiple :isAuth="true"
                            @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIdList">
                        <ProjectSelector v-model="queryParams.projIdList" :width="220" multiple :link-seg="true"
                            :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="生产专业" prop="busiSpecIdList">
                        <BaseEnumSelect v-model="queryParams.busiSpecIdList" :options="busiSpecIdEnum"
                            :labelKey="'label'" :valueKey="'value'" multiple clearable placeholder="请选择生产专业"
                            :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="审批状态" prop="statusList">
                        <BaseEnumSelect v-model="queryParams.statusList" :options="reportStatusEnum" multiple clearable
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="结算最终签字日期" prop="finalSettleDate">
                        <el-date-picker v-model="queryParams.finalSettleDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同名称、合同编号、结算单号、结算标题、供应商名称、创建人" width="696px" />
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
                <template #status="{ row }">
                    <el-tag size="small" :type="getEnumType(approvalStatusEnum, row?.status || 0)">
                        {{ getEnumLabel(approvalStatusEnum, row?.status || 0) }}
                    </el-tag>
                </template>
                <template #action="{ row }">
                    <el-button type="primary" link class="row-link" @click="handleEdit(row)"
                        :disabled="!canOperate(row, { allowStatus: [0] })">
                        编辑
                    </el-button>
                    <el-button type="primary" link class="row-link" @click="handleDetail(row)">
                        详情
                    </el-button>
                    <el-button type="danger" link class="row-link" @click="handleDelete(row)"
                        :disabled="!canOperate(row, { allowStatus: [0] })">
                        删除
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { reportStatusEnum } from "@/views/cost/report-manage/utils/common.ts";
import { ElMessage } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import { formatThousandWithPlaces } from "@/utils/big-number.ts";
import { useDataPermission } from "@/composables/use-data-permission";
import { useRouter } from "vue-router";
import { contractSettleApi } from "@/api/cost/contract-manage/contract-settlement-api";
import { busiSpecIdEnum } from "@/constants/master-data/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "contract-settle-bill" });

const router = useRouter();
const { canOperate } = useDataPermission();

const queryParams = ref({
    segIdList: [],
    projIdList: [],
    busiSpecIdList: [],
    conTypeIdList: [],
    createDate: [],
    statusList: [],
    finalSettleDate: [],
    settleTypeList: [],
    keyWord: undefined,
});
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);

const tableColumns = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目", minWidth: 120, fixed: "left" },
    { prop: "bizTitle", label: "标题", minWidth: 180, fixed: "left" },
    { prop: "bizNo", label: "结算单号", minWidth: 200, fixed: "left" },
    {
        prop: "conSysNo", label: "合同编号", minWidth: 200, fixed: "left",
        clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data) => {
            // 查看台账详情
            viewLedgerDetail(data)
        },
    },
    { prop: "conName", label: "合同名称", minWidth: 180 },
    { prop: "supName", label: "供应商名称", minWidth: 180 },
    { prop: "companyName", label: "甲方签约公司", minWidth: 180 },
    { prop: "majorName", label: "生产专业", width: 100 },
    { prop: "conTypeName", label: "合同分类", minWidth: 120 },
    { prop: "settleTypeName", label: "结算状态", width: 100 },
    { prop: "applySettleAmt", label: "申报金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
    { prop: "costSecondAmt", label: "成本审核金额", minWidth: 120, formatter: (v) => formatThousandWithPlaces(v) },
    {
        prop: "costSecondDecAmt",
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
        prop: "auditDecAmt",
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
    { prop: "finalSettleSignDate", label: "结算最终签字日期", width: 140 },
    { label: "审批状态", width: 90, slots: { default: "status" } },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建时间", width: 150 },
    { label: "操作", width: 140, slots: { default: "action" }, fixed: "right" },
];
// 查看合同台账详情
const viewLedgerDetail = ({ conId }) => {
    if (!conId) {
        ElMessage.warning("合同id为空，无法查看详情");
        return
    };
    router.push({
        path: "/con/contract-ledger/main",
        query: {
            conId: conId,
            tab: "basic",
        },
    });
}
const buildParams = () => {
    const { createDate, finalSettleDate, ...rest } = queryParams.value;
    const params = {
        ...rest,
        createDateStart: createDate?.[0],
        createDateEnd: createDate?.[1],
        finalSettleDateStart: finalSettleDate?.[0],
        finalSettleDateEnd: finalSettleDate?.[1],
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
        const res = await contractSettleApi.getSettleList(params);
        if (res.code === 200 && res.data) {
            tableData.value = res.data?.records || [];
            total.value = res.data?.total || 0;
        }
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
    resetPagination();
    getDataList();
};
// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true
        const params = buildParams()
        const fileBlob = await contractSettleApi.exportSettleList({ ...params, isExport: true })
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
// 详情
const handleDetail = async ({ id }) => {
    router.push({
        path: "/bill/con-settle/detail",
        query: {
            settleId: id, // 结算ID
        },
    });
};
// 删除
const handleDelete = async ({ id }) => {
    await confirmAction({
        message: "确定删除该数据吗？",
        successMessage: "删除成功",
        errorMessage: false,
        action: () => contractSettleApi.delSettle(id),
        onSuccess: () => {
            resetPagination();
            getDataList();
        },
        onException: (error) => console.error("删除失败:", error),
    });
};
// 板块切换
const changeSeg = () => {
    queryParams.value.projIdList = [];
    queryParams.value.conTypeIdList = [];
};

onMounted(() => {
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
    padding: 15px 15px;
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
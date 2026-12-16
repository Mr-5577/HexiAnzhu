<!-- 签证单据 -->
<template>
    <div class="visa-manage-bill-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segIdList">
                        <SegSelector v-model="queryParams.segIdList" :width="220" :multiple="true" isAuth
                            @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="所属项目" prop="projIdList">
                        <ProjectSelector v-model="queryParams.projIdList" multiple :width="220" :link-seg="true"
                            :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="签证类型" prop="visaType">
                        <BaseEnumSelect v-model="queryParams.visaType" :options="VisaTypeEnum" clearable
                            placeholder="请选择签证类型" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="审批状态" prop="statusList">
                        <BaseEnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable
                            multiple placeholder="请选择审批状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>

                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、签证单号、合同编号、合同名称、供应商名称、创建人" width="636px" />
                <el-button type="primary" :class="{ 'is-refreshing': refreshing }" :disabled="refreshing"
                    @click="handleRefresh">
                    <el-icon>
                        <Search />
                    </el-icon>
                    {{ refreshing ? "搜索中" : "搜索" }}
                </el-button>
                <el-button @click="handleReset">
                    <el-icon>
                        <Refresh />
                    </el-icon>
                    重置
                </el-button>
                <el-button type="primary" class="add-btn" @click="handleAdd" :loading="addLoading">
                    <el-icon>
                        <Plus />
                    </el-icon>
                    新增
                </el-button>
                <el-button type="primary" class="btn-export" plain :loading="exportLoading" @click="handleExport">
                    <el-icon>
                        <Download />
                    </el-icon>
                    导出
                </el-button>
            </template>
        </BaseSearchCard>

        <div class="table-card">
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
import { computed, onMounted, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { confirmAction } from "@/utils/confirm-action";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRouter } from "vue-router";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { useDataPermission } from "@/composables/use-data-permission";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { VisaTypeEnum } from "@/constants/contract-manage/enums";
import { visaManagementApi } from "@/api/cost/contract-manage/visa-management-api";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "visa-manage-bill" });

const router = useRouter();
const tableLoading = ref(false);
const addLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画
const exportLoading = ref(false);
const tableData = ref([]);
const { canOperate } = useDataPermission();

const queryParams = ref({
    conId: undefined,
    segIdList: [],
    projIdList: [],
    visaType: undefined,
    statusList: [],
    createDate: [],
    conTypeIdList: [],
    keyWord: undefined,
});
// 板块切换：清空项目与合同分类（组件只按板块过滤数据，不清空已选值）
const changeSeg = () => {
    queryParams.value.projIdList = [];
    queryParams.value.conTypeIdList = [];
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

const tableColumns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90, fixed: "left" },
    { prop: "projName", label: "项目名称", width: 140, fixed: "left" },
    { prop: "bizTitle", label: "标题", minWidth: 150, fixed: "left" },
    { prop: "bizNo", label: "签证单号", width: 200, fixed: "left" },
    {
        prop: "conSysNo", label: "合同编号", minWidth: 200, fixed: "left",
        clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data) => {
            // 查看台账详情
            viewLedgerDetail(data)
        },
    },
    { prop: "conName", label: "合同名称", width: 180 },
    { prop: "supName", label: "供应商名称", width: 180 },
    // { prop: "conTypeName", label: "合同分类", width: 120 },
    { prop: "visaTypeName", label: "签证类型", width: 90 },
    { prop: "visaApplyAmt", label: "申报金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "costingReviewAmt", label: "成本审核金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "costingCutAmt", label: "成本审减金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "auditReviewAmt", label: "审计审核金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "auditCutAmt", label: "审计审减金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "wasteCostAmt", label: "无效成本金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "visaApplyDesc", label: "签证说明", minWidth: 150 },

    { prop: "status", label: "审批状态", width: 90, slots: { default: "status" } },
    { prop: "createName", label: "创建人", width: 90 },
    { prop: "createDate", label: "创建时间", width: 150 },
    { prop: "action", label: "操作", width: 140, fixed: "right", slots: { default: "action" } },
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
// 构建查询参数
const buildQueryParams = () => {
    const { createDate, ...rest } = queryParams.value;
    return {
        ...rest,
        createDateStart: createDate?.[0],
        createDateEnd: createDate?.[1],
    }
}

// 获取列表数据
const getDataList = async () => {
    try {
        tableLoading.value = true;
        const params = {
            ...buildQueryParams(),
            pageNum: currentPage.value,
            pageSize: pageSize.value,
        };
        const res = await visaManagementApi.getVisaList(params);
        if (res.code === 200 && res.data) {
            tableData.value = res.data?.records || [];
            total.value = res.data?.total || 0;
        }
    } catch (error) {
        console.error("获取列表失败:", error);
    } finally {
        tableLoading.value = false;
    }
};
// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true;
        const params = buildQueryParams();
        const fileBlob = await visaManagementApi.exportVisaList({ ...params, isExport: true });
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
}
const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
    getDataList();
};
const resetPagination = () => {
    currentPage.value = 1;
    pageSize.value = 20;
}
// 刷新
const handleRefresh = () => {
    resetPagination();
    getDataList();
};

// 新增
const handleAdd = async () => {
    router.push({
        path: "/bill/visa/add",
        query: { t: Date.now() }
    });
};
// 编辑
const handleEdit = async ({ id }) => {
    router.push({
        path: "/bill/visa/edit",
        query: {
            visaId: id, // 签证ID
        },
    });
};

// 详情
const handleDetail = ({ id }) => {
    router.push({
        path: "/bill/visa/detail",
        query: {
            visaId: id, // 签证ID
        },
    });
};

// 删除
const handleDelete = async ({ id }) => {
    await confirmAction({
        message: "确定删除该数据吗？",
        successMessage: "删除成功",
        errorMessage: false,
        action: () => visaManagementApi.delVisa({ id: id }),
        onSuccess: () => {
            resetPagination();
            getDataList();
        },
        onException: (error) => console.error("删除失败:", error),
    });
};
onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.visa-manage-bill-wrapper {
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;

    .table-card {
        flex: 1;
        min-height: 0;
        background: #ffffff;
        border-radius: 12px;
        padding: 12px 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
        border: 1px solid #edf2f7;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }
}
</style>

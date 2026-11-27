<!-- 合同变更明细 列表 -->
<template>
    <div class="con-change-detail-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="100px">
                    <el-form-item label="业务板块" prop="segIdList">
                        <SegSelector v-model="queryParams.segIdList" :width="220" :multiple="true" isAuth
                            @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="所属项目" prop="projIdList">
                        <ProjectSelector v-model="queryParams.projIdList" multiple :width="220" :link-seg="true"
                            :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="变更创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="变更发生日期" prop="busiDate">
                        <el-date-picker v-model="queryParams.busiDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                    <el-form-item label="变更审批状态" prop="statusList">
                        <BaseEnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable
                            multiple placeholder="请选择变更审批状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="变更原因" prop="changeReasonIdList">
                        <BaseEnumSelect v-model="queryParams.changeReasonIdList" :options="changeReasonOptions"
                            :labelKey="'dicLabel'" :valueKey="'id'" multiple placeholder="请选择变更原因" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="变更类型" prop="changeTypeList">
                        <BaseEnumSelect v-model="queryParams.changeTypeList" :options="ChangeTypeEnum" multiple
                            placeholder="请选择变更类型" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="是否需签证" prop="needVisa">
                        <el-select v-model="queryParams.needVisa" clearable placeholder="请选择是否需签证" style="width: 220px">
                            <el-option label="是" :value="1" />
                            <el-option label="否" :value="0" />
                        </el-select>
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同编号、合同名称、供应商名称、变更单号、标题、变更事项名称"
                    width="636px" />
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
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { ChangeTypeEnum } from "@/constants/contract-manage/enums.ts";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { changeOrderApi } from "@/api/cost/contract-manage/change-order-api";
import BaseInput from "@/components/base/base-input.vue";
import { useDict } from "@/composables/use-dict";
import { dictMapping } from "@/utils/dict-mapping";
import { useRoute, useRouter } from "vue-router";

defineOptions({ name: "con-change-detail" });

const route = useRoute();
const router = useRouter();
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画
const exportLoading = ref(false);
const tableData = ref([]);
// 变更原因列表
const changeReasonOptions = computed(() => getDictList(dictMapping.changeReason));

const queryParams = ref({
    segIdList: [],
    projIdList: [],
    conTypeIdList: [],
    createDate: [],
    busiDate: [],
    statusList: [],
    changeTypeList: [],
    changeReasonIdList: [],
    needVisa: undefined,
    keyWord: undefined,
});
// 板块切换：清空项目与合同分类（组件只按板块过滤数据，不清空已选值）
const changeSeg = () => {
    queryParams.value.projIdList = [];
    queryParams.value.conTypeIdList = [];
};

const { getDictList, loadDicts } = useDict(
    [
        dictMapping.changeReason, // 变更原因
    ],
);

const handleReset = () => {
    Object.keys(queryParams.value).forEach((key) => {
        if (Array.isArray(queryParams.value[key])) {
            queryParams.value[key] = [];
        } else {
            queryParams.value[key] = undefined;
        }
    });
    router.replace({ path: route.path, query: {} })
    resetPagination();
    getDataList();
};

const tableColumns: any[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    {
        label: "变更明细信息",
        children: [
            { prop: "segName", label: "业务板块", width: 100 },
            { prop: "projName", label: "项目名称", width: 160 },
            { prop: "conSysNo", label: "合同编号", width: 200 },
            { prop: "conTypeName", label: "合同分类", width: 150 },
            { prop: "conName", label: "合同名称", width: 180 },
            { prop: "supName", label: "供应商名称", width: 180 },
            {
                prop: "changeNo", label: "变更单号", width: 200,
                clickable: true, // 点击单元格触发 onClick 事件
                onClick: (data) => {
                    viewChangeDetail(data)
                },
            },
            { prop: "changeName", label: "变更事项名称", minWidth: 200 },
            { prop: "changeTypeName", label: "变更类型", width: 100 },
            { prop: "changeReasonName", label: "变更原因", width: 160 },
            { prop: "busiDate", label: "变更发生日期", width: 130 },
            {
                prop: "estChangeAmt", label: "明细变更金额", width: 130,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            {
                prop: "wasteCostAmt", label: "无效成本金额", width: 130,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            { prop: "wasteCostReasonName", label: "无效成本原因", width: 160 },
            { prop: "createDate", label: "变更创建日期", width: 160 },
            { prop: "changeStatusName", label: "变更流程状态", width: 120 },
            { prop: "needVisaName", label: "是否需签证", width: 100 },
        ],
    },
    {
        label: "签证办理信息",
        children: [
            {
                prop: "visaNo", label: "签证单据号", width: 160,
                clickable: true, // 点击单元格触发 onClick 事件
                onClick: (data) => {
                    viewVisaDetail(data)
                },
            },
            { prop: "visaApplyDesc", label: "签证申报说明", width: 200 },
            {
                prop: "visaApplyAmt", label: "签证申报金额", width: 130,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            {
                prop: "costingReviewAmt", label: "成本审核金额", width: 130,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            {
                prop: "auditReviewAmt", label: "审计审核金额", width: 130,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            {
                prop: "visaWasteCostAmt", label: "签证无效成本金额", width: 150,
                formatter: (val) => formatThousandWithPlaces(val),
            },
            { prop: "visaWasteCostReasonName", label: "签证无效成本原因", width: 160 },
            { prop: "visaCreateDate", label: "签证创建日期", width: 160 },
            { prop: "visaStatusName", label: "签证流程状态", width: 120 },
        ],
    },
];
// 查看变更单据详情
const viewChangeDetail = ({ changeId }) => {
    if (!changeId) return
    router.push({
        path: "/bill/change/detail",
        query: {
            changeId: changeId, // 变更ID
        },
    });
}
// 查看签证单据详情
const viewVisaDetail = (row) => {
    const { conId, projId, visaId } = row;
    if (!visaId) return
    router.push({
        path: "/con/visa-manage/detail",
        query: {
            conId: conId,
            projId: projId,
            visaId: visaId,
        },
    });
}
// 构建查询参数
const buildQueryParams = () => {
    const { createDate, busiDate, ...rest } = queryParams.value;
    return {
        ...rest,
        createDateStart: createDate?.[0],
        createDateEnd: createDate?.[1],
        busiDateStart: busiDate?.[0],
        busiDateEnd: busiDate?.[1],
    };
};

// 获取列表数据
const getDataList = async () => {
    try {
        tableLoading.value = true;
        const params = {
            ...buildQueryParams(),
            pageNum: currentPage.value,
            pageSize: pageSize.value,
        };
        const res = await changeOrderApi.getChangeDetailReport(params);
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
        const fileBlob = await changeOrderApi.exportChangeDetailReport({ ...params, isExport: true });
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

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
    getDataList();
};

const resetPagination = () => {
    currentPage.value = 1;
    pageSize.value = 20;
};

// 刷新
const handleRefresh = () => {
    resetPagination();
    getDataList();
};

// 处理查询参数
const initQueryParams = async () => {
    console.log("解析路由参数", route.query);
    if (route.query?.changeNo) {
        queryParams.value.keyWord = route.query.changeNo as string;
    }
};

onMounted(async () => {
    resetPagination();
    await loadDicts();
    await initQueryParams();
    await getDataList();
});
</script>

<style lang="scss" scoped>
.con-change-detail-wrapper {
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
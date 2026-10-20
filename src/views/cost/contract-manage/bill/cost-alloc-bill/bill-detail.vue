<!-- 单据明细 -->
<template>
    <div class="bill-detail-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <SegSelector v-model="queryParams.segId" :width="220" :isAuth="true" @change="changeSeg" />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIds">
                        <ProjectSelector v-model="queryParams.projIds" :width="220" multiple />
                    </el-form-item>
                    <el-form-item label="分摊状态" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" multiple clearable
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="单据类型" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" multiple clearable
                            placeholder="请选择单据类型" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="生产专业" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" clearable
                            placeholder="请选择生产专业" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable />
                    </el-form-item>
                    <el-form-item label="产值确认方式" prop="wfStatus">
                        <EnumSelect v-model="queryParams.wfStatus" :options="reportStatusEnum" clearable
                            placeholder="请选择产值确认方式" :width="'220px'" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <el-input v-model="queryParams.keyWord" placeholder="请输入合同/事项名称、合同/事项编号、供应商名称、甲方签约公司、甲方经办人" clearable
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
                <el-button type="primary" plain :loading="exportLoading" @click="handleExport">
                    <el-icon>
                        <Download />
                    </el-icon> 导出
                </el-button>
            </template>
        </BaseSearchCard>
        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="billDetailColumns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #action="{ row }">
                    <el-button type="primary" link @click="handleAlloc(row)">
                        成本分摊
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
import { ElMessage } from "element-plus";
import { billDetailColumns } from "./columns";

defineOptions({ name: "bill-detail" });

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
        const res = await invoiceManageApi.getInvoiceLedger(params);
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
const handleAlloc = (row: any) => { };
// 板块切换
const changeSeg = (val: number) => {
};

onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.bill-detail-wrapper {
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
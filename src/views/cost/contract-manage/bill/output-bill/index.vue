<!-- 产值单据 -->
<template>
    <div class="output-bill-wrapper">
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
                    <el-form-item label="审批状态" prop="statusList">
                        <BaseEnumSelect v-model="queryParams.statusList" :options="approvalStatusEnum" clearable
                            multiple placeholder="请选择审批状态" :width="'220px'" />
                    </el-form-item>

                    <el-form-item label="创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>

                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable :link-seg="true" :seg-ids="queryParams.segIdList" />
                    </el-form-item>

                    <el-form-item label="产值期间" prop="prodValDate">
                        <el-date-picker v-model="queryParams.prodValDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入产值单号、标题、合同编号、合同名称、供应商名称、创建人" width="636px" />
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
import { computed, onMounted, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRouter } from "vue-router";
import { approvalStatusEnum } from "@/constants/bidding/enums";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { useUserStore } from "@/stores/user-store";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { outputDeclarationApi } from "@/api/cost/contract-manage/output-declaration-api";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "output-bill" });

const router = useRouter();
const tableLoading = ref(false);
const addLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const refreshing = ref(false); // 驱动刷新按钮旋转动画
const exportLoading = ref(false);
const tableData = ref([]);
const userStore = useUserStore();

const queryParams = ref({
    conId: undefined,
    segIdList: [],
    projIdList: [],
    statusList: [],
    createDate: [],
    conTypeIdList: [],
    prodValDate: [],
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
    { prop: "projName", label: "项目名称", width: 150, fixed: "left" },
    { prop: "bizTitle", label: "标题", minWidth: 150, fixed: "left" },
    { prop: "bizNo", label: "产值单号", minWidth: 150, fixed: "left" },
    { prop: "conSysNo", label: "合同编号", width: 150, fixed: "left" },
    { prop: "conName", label: "合同名称", width: 180 },
    { prop: "supName", label: "供应商名称", width: 180 },
    { prop: "conTypeName", label: "合同分类", width: 150 },
    { prop: "companyName", label: "甲方签约公司", width: 200 },
    { prop: "applyProdVal", label: "申报产值(元)", width: 100, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "applyPayAmt", label: "申报应付(元)", width: 100, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "costProdVal", label: "成本确认产值(元)", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "costPayAmt", label: "成本确认应付(元)", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "prodValPeriod", label: "产值期间", width: 100 },
    // { prop: "sumProdVal", label: "期初产值", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "sumPayAmt", label: "期初应付", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "applyProdVal", label: "本次申报产值", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "applyPayAmt", label: "本次申报应付", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "costProdVal", label: "成本复核产值", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "costPayAmt", label: "成本复核应付", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "totalProdVal", label: "期末总产值", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "totalPayVal", label: "期末总应付", width: 140, formatter: (val) => formatThousandWithPlaces(val) },
    // { prop: "applyDesc", label: "申报说明", width: 250 },
    { prop: "status", label: "审批状态", width: 90, slots: { default: "status" } },
    { prop: "createName", label: "创建人", width: 90 },
    { prop: "createDate", label: "创建时间", width: 150 },
    { prop: "action", label: "操作", width: 140, fixed: "right", slots: { default: "action" } },
];

// 构建查询参数
const buildQueryParams = () => {
    const { prodValDate, createDate, ...rest } = queryParams.value;
    return {
        ...rest,
        createDateStart: createDate && createDate.length ? createDate[0] : undefined,
        createDateEnd: createDate && createDate.length ? createDate[1] : undefined,
        prodValPeriodStart: prodValDate && prodValDate.length ? prodValDate[0] : undefined,
        prodValPeriodEnd: prodValDate && prodValDate.length ? prodValDate[1] : undefined,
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
        const res = await outputDeclarationApi.getProdValList(params);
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
        const fileBlob = await outputDeclarationApi.exportConProdValList({ ...params, isExport: true });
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
        path: "/bill/output/add",
        query: { t: Date.now() }
    });
};
// 编辑
const handleEdit = async ({ id }) => {
    router.push({
        path: "/bill/output/edit",
        query: {
            prodId: id, // 产值ID
        },
    });
};

// 详情
const handleDetail = ({ id }) => {
    router.push({
        path: "/bill/output/detail",
        query: {
            prodId: id, // 产值ID
        },
    });
};

// 删除
const handleDelete = ({ id }) => {
    ElMessageBox.confirm("确定删除该数据吗？", "提示", { type: "warning" })
        .then(async () => {
            try {
                const res = await outputDeclarationApi.delProdVal({ id });
                if (res.code === 200) {
                    ElMessage.success("删除成功");
                    resetPagination();
                    getDataList();
                }
            } catch (error) {
                console.error("删除失败:", error);
            }
        })
        .catch(() => { });
};
onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.output-bill-wrapper {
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

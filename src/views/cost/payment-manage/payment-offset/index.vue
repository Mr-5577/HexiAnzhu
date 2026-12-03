<!-- 请款冲销 列表 -->
<template>
    <div class="payment-offset-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segIdList">
                        <SegSelector v-model="queryParams.segIdList" :width="220" :isAuth="true" multiple />
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIdList">
                        <ProjectSelector v-model="queryParams.projIdList" :width="220" multiple :link-seg="true"
                            :seg-ids="queryParams.segIdList" />
                    </el-form-item>
                    <el-form-item label="审批状态" prop="statusList">
                        <BaseEnumSelect v-model="queryParams.statusList" :options="conBillStatusEnum" multiple
                            placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="创建日期" prop="createDate">
                        <el-date-picker v-model="queryParams.createDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入标题、冲销单号、原单号、创建人" width="636px" />
                <el-button type="primary" @click="handleSearch">
                    <el-icon>
                        <Search />
                    </el-icon>搜索
                </el-button>
                <el-button @click="handleReset">
                    <el-icon>
                        <Refresh />
                    </el-icon> 重置
                </el-button>
                <el-button type="primary" @click="handleAdd">
                    <el-icon>
                        <Plus />
                    </el-icon>新增
                </el-button>
            </template>
        </BaseSearchCard>

        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="columns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #status="{ row }">
                    <el-tag size="small" :type="getEnumType(conBillStatusEnum, row?.status || 0)">
                        {{ getEnumLabel(conBillStatusEnum, row?.status || 0) }}
                    </el-tag>
                </template>
                <template #action="{ row }">
                    <el-button type="primary" link @click="handleEdit(row)"
                        :disabled="!canOperate(row, { allowStatus: [0] })">
                        编辑
                    </el-button>
                    <el-button type="danger" link @click="handleDelete(row)"
                        :disabled="!canOperate(row, { allowStatus: [0] })">
                        删除
                    </el-button>
                    <el-button type="primary" link @click="handleDetail(row)">
                        详情
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import { confirmAction } from "@/utils/confirm-action";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { useUserStore } from "@/stores/user-store";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { paymentOffsetApi } from "@/api/cost/payment-manage/payment-offset-api";
import { formatThousandWithPlaces } from "@/utils/big-number";
import { useDataPermission } from "@/composables/use-data-permission";

defineOptions({ name: "payment-offset" });

const router = useRouter();
const userStore = useUserStore();
// 行数据操作权限（本人创建 或 我代理的人员创建）
const { canOperate } = useDataPermission();

const queryParams = ref({
    segIdList: [],
    projIdList: [],
    statusList: [],
    createDate: [],
    keyWord: undefined,
});
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60 },
    { prop: "segName", label: "业务板块", width: 90 },
    { prop: "projName", label: "所属项目", width: 150 },
    { prop: "bizTitle", label: "标题", minWidth: 200 },
    { prop: "bizNo", label: "冲销单号", width: 200 },
    { prop: "srcBizNo", label: "原单号", width: 200 },
    { prop: "offsetAllocAmt", label: "冲销金额", width: 120, formatter: (val) => formatThousandWithPlaces(val) },
    { prop: "offsetReason", label: "冲销说明", width: 180 },
    { slots: { default: "status" }, label: "审批状态", width: 90 },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建日期", width: 150 },
    { label: "操作", width: 160, slots: { default: "action" }, fixed: "right" },
];
// 手动分页
const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end)
});
// 获取列表数据
const getDataList = async () => {
    try {
        tableLoading.value = true;
        tableData.value = [];
        const params = {
            projIdList: queryParams.value.projIdList,
            segIdList: queryParams.value.segIdList,
            statusList: queryParams.value.statusList,
            createDateStart: queryParams.value.createDate?.[0],
            createDateEnd: queryParams.value.createDate?.[1],
            keyWord: queryParams.value.keyWord,
        };
        const res = await paymentOffsetApi.getPayOffsetList(params);
        if (res.code === 200) {
            tableData.value = res.data || [];
            total.value = res.data?.length || 0;
        }
    } catch (error) {
        console.error("获取请款冲销列表失败:", error);
    } finally {
        tableLoading.value = false;
    }
};
const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};
const handleSearch = () => {
    resetPagination();
    getDataList();
};
const resetPagination = () => {
    currentPage.value = 1;
    pageSize.value = 20;
}
const handleReset = () => {
    resetPagination();
    queryParams.value = {
        segIdList: [],
        projIdList: [],
        statusList: [],
        createDate: [],
        keyWord: undefined,
    };
    getDataList();
};
// 新增
const handleAdd = () => {
    router.push({
        path: "/pay/pay-offset/add",
        query: {
            t: Date.now(),
        },
    });
};
// 编辑
const handleEdit = ({ id }) => {
    router.push({
        path: "/pay/pay-offset/edit",
        query: {
            offsetId: id, // 请款冲销ID
        },
    });
};
// 详情
const handleDetail = ({ id }) => {
    router.push({
        path: "/pay/pay-offset/detail",
        query: {
            offsetId: id, // 请款冲销ID
        },
    });
};
const handleDelete = async (row) => {
    if (!row.id) return;
    await confirmAction({
        message: `确定删除这条数据吗？`,
        successMessage: "删除成功",
        errorMessage: false,
        action: () => paymentOffsetApi.delPayOffset(row.id),
        onSuccess: () => {
            resetPagination();
            getDataList();
        },
        onException: (error) => console.log("err", error),
    });
};
onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.payment-offset-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 15px;
    box-sizing: border-box;
    // background: #fff;

    .table-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
        overflow: hidden;
        padding: 12px 12px;
        box-sizing: border-box;
    }
}
</style>

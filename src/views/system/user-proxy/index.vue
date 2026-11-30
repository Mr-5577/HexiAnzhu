<!-- 人员代理 列表 -->
<template>
    <div class="user-proxy-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="被代理人" prop="principalId">
                        <EmpCascader v-model="queryParams.principalId" :isIncludeLeave="true" placeholder="请选择被代理人"
                            :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="代理人" prop="agentId">
                        <EmpCascader v-model="queryParams.agentId" placeholder="请选择代理人" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="是否启用" prop="isEnable">
                        <BaseEnumSelect v-model="queryParams.isEnable" :options="isEnableEnum" placeholder="请选择"
                            :width="'220px'" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入被代理人姓名、代理人姓名" width="636px" />
                <el-button type="primary" @click="handleSearch">
                    <el-icon>
                        <Search />
                    </el-icon>
                    搜索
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
                <template #isEnable="{ row }">
                    <el-tag size="small" :type="getEnumType(isEnableEnum, row?.isEnable)">
                        {{ getEnumLabel(isEnableEnum, row?.isEnable) }}
                    </el-tag>
                </template>

                <template #action="{ row }">
                    <el-button type="primary" link @click="handleEdit(row)">
                        编辑
                    </el-button>
                    <el-button type="danger" link @click="handleDelete(row)">
                        删除
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>

        <!-- 新增/编辑代理 -->
        <AddEditProxyDialog v-model="dialogVisible" :edit-data="currentEditData" @success="handleDialogSuccess" />
        <!-- 单据详情 -->
        <BillDetailDialog v-model="billDetailDialogVisible" :proxy-id="currentEditData?.id" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user-store";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { userProxyApi } from "@/api/system/user-proxy-api.ts";
import AddEditProxyDialog from "./add-edit-proxy-dialog.vue";
import BillDetailDialog from "./bill-detail-dialog.vue";
import { isEnableEnum, proxyScopeEnum } from "./enums.ts";
import { confirmAction } from "@/utils/confirm-action.ts";
import EmpCascader from "@/components/business/emp-cascader.vue";

defineOptions({ name: "user-proxy" });

const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
    principalId: undefined,
    agentId: undefined,
    isEnable: undefined,
    keyWord: undefined
});

const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);
// 新增/编辑弹窗
const dialogVisible = ref(false);
const billDetailDialogVisible = ref(false);
const currentEditData = ref<any>(null);

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "principalName", label: "被代理人", width: 120 },
    { prop: "agentName", label: "代理人", width: 120 },
    { prop: "proxyScope", label: "代理范围", width: 120, formatter: (val) => getEnumLabel(proxyScopeEnum, val) },
    {
        prop: "billCount", label: "指定单据数量", width: 120, clickable: true, // 点击单元格触发 onClick 事件
        onClick: (data) => {
            handleCellEventClick(data)
        },
    },
    { prop: "beginTime", label: "开始时间", width: 160 },
    { prop: "endTime", label: "结束时间", width: 160 },
    { slots: { default: "isEnable" }, label: "是否启用", width: 100 },
    { prop: "remark", label: "备注", minWidth: 200 },
    { prop: "createDate", label: "创建日期", width: 160 },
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
        const params = {
            ...queryParams.value,
            pageNum: currentPage.value,
            pageSize: pageSize.value
        };
        const res = await userProxyApi.getProxyList(params);
        if (res.code === 200) {
            tableData.value = res.data?.records || [];
            total.value = res.data?.total || 0;
        }
    } catch (error) {
        console.error("获取非合同建安立项列表失败:", error);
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
        principalId: undefined,
        agentId: undefined,
        isEnable: undefined,
        keyWord: undefined
    };
    getDataList();
};
// 新增
const handleAdd = () => {
    currentEditData.value = null;
    dialogVisible.value = true;
};
// 编辑
const handleEdit = async (row) => {
    currentEditData.value = row;
    dialogVisible.value = true;
};
// 新增/编辑成功，刷新列表
const handleDialogSuccess = () => {
    getDataList();
};
// 删除
const handleDelete = async ({ id }) => {
    if (!id) return;
    await confirmAction({
        message: `确定删除当前代理数据吗？`,
        successMessage: "删除成功",
        errorMessage: false,
        action: () => userProxyApi.delUserProxy(id),
        onSuccess: () => {
            resetPagination();
            getDataList();
        },
    });
};
const handleCellEventClick = (data) => {
    if (data.billCount > 0) {
        currentEditData.value = data;
        billDetailDialogVisible.value = true;
    }
}
onMounted(async () => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.user-proxy-wrapper {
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

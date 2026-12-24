<!-- 系统操作日志（仅超管/系统管理员查看） -->
<template>
    <div class="operation-log-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="操作人" prop="operatorId">
                        <EmpCascader v-model="queryParams.operatorId" :isIncludeLeave="true" placeholder="请选择操作人"
                            :width="'220px'" />
                    </el-form-item>
                    <!-- <el-form-item label="操作人IP" prop="operatorIp">
                        <el-input v-model.trim="queryParams.operatorIp" placeholder="请输入操作人IP" clearable
                            style="width: 220px" />
                    </el-form-item> -->
                    <el-form-item label="操作日期" prop="operationDate">
                        <el-date-picker v-model="queryParams.operationDate" type="daterange" range-separator="至"
                            value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"
                            style="width: 220px" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入方法名、操作内容" width="636px" />
                <el-button type="primary" :loading="loading" @click="handleSearch">
                    <el-icon>
                        <Search />
                    </el-icon>
                    搜索
                </el-button>
                <el-button :loading="loading" @click="handleReset">
                    <el-icon>
                        <Refresh />
                    </el-icon> 重置
                </el-button>
            </template>
        </BaseSearchCard>
        <div class="table-wrapper">
            <vxe-editable-table v-model="paginatedData" :columns="columns" :rowKey="'id'" :loading="loading"
                :readonly="true" :pagination="true" :total="total" :page-size="pageSize" :current-page="currentPage"
                :page-sizes="[20, 50, 100, 200]" @pagination-change="handlePaginationChange">
                <template #actions="{ row }">
                    <el-button link type="primary" @click="handleDetail(row)">
                        查看详情
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { Refresh, Search, Plus } from "@element-plus/icons-vue";
import { logApi } from "@/api/system/log-api";
import type { EditableColumn } from "@/components/base/vxe-editable-table.vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import BaseInput from "@/components/base/base-input.vue";
import EmpCascader from "@/components/business/emp-cascader.vue";

defineOptions({ name: "operation-log" });

const loading = ref(false);
const tableData = ref([]);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);

const queryParams = reactive({
    operatorId: undefined,
    operatorIp: "",
    keyWord: "",
    operationDate: null,
});

// 表格列
const columns: EditableColumn[] = [
    { type: "index", label: "序号", width: 60 },
    { prop: "module", label: "所属模块", width: 130, formatter: (val) => val || "-" },
    { prop: "operation", label: "操作内容", minWidth: 200, formatter: (val) => val || "-" },
    { prop: "operatorName", label: "操作人", width: 100, formatter: (val) => val || "-" },
    {
        prop: "operTime", label: "操作时间", width: 180,
        formatter: (val, row) => val || "-",
    },
    { prop: "requestUri", label: "对应接口", width: 280, formatter: (val) => val || "-" },
    { prop: "operatorIp", label: "IP地址", width: 150, formatter: (val) => val || "-" },
    { prop: "status", label: "状态", width: 100, formatter: (val) => val == 1 ? '成功' : '失败' },
    { prop: "errorMsg", label: "错误信息", minWidth: 200 },
    // { label: "操作", width: 100, slots: { default: "actions" }, fixed: "right" },
];

// 手动分页
const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    return tableData.value.slice(start, start + pageSize.value);
});

/** 组装请求参数：日期区间 */
const buildQueryParams = () => {
    const [start, end] = queryParams.operationDate || [];
    return {
        operatorId: queryParams.operatorId ?? undefined,
        operatorIp: queryParams.operatorIp?.trim() || undefined,
        createTimeStart: start || undefined,
        createTimeEnd: end || undefined,
        keyWord: queryParams.keyWord?.trim() || undefined,
    };
};

// 获取列表数据
const getDataList = async () => {
    if (loading.value) return;
    try {
        loading.value = true;
        const res = await logApi.getSysOperationLog(buildQueryParams());
        // console.log("获取操作日志:", res);
        if (res.code === 200) {
            tableData.value = res.data || [];
            total.value = res.data?.length || 0;
        }
    } catch (error) {
        console.error("获取操作日志失败:", error);
    } finally {
        loading.value = false;
    }
};

// 搜索
const handleSearch = () => {
    currentPage.value = 1;
    getDataList();
};

// 重置
const handleReset = () => {
    queryParams.operatorId = undefined;
    queryParams.operatorIp = "";
    queryParams.keyWord = "";
    queryParams.operationDate = null;
    currentPage.value = 1;
    getDataList();
};

// 分页变化（纯前端切页）
const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

const handleDetail = (row: any) => {
    console.log("操作日志详情:", row);
}

onMounted(() => {
    getDataList();
});
</script>

<style lang="scss" scoped>
.operation-log-wrapper {
    height: 100%;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 15px;
    box-sizing: border-box;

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
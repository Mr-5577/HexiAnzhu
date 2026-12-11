<!-- 系统操作日志（仅超管/系统管理员查看） -->
<template>
    <div class="operation-log-wrapper">
        <div class="table-wrapper">
            <vxe-editable-table v-model="paginatedData" :columns="columns" :rowKey="'id'" :loading="loading"
                :readonly="true" :pagination="true" :total="total" :page-size="pageSize" :current-page="currentPage"
                :page-sizes="[20, 50, 100, 200]" :show-toolbar="true" @pagination-change="handlePaginationChange"
                @refresh="getDataList">
                <!-- 列表上方的刷新按钮 -->
                <template #toolbar-right>
                    <el-button type="primary" size="default" :loading="loading" @click="getDataList">
                        <el-icon>
                            <Refresh />
                        </el-icon>
                        刷新列表
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { Refresh } from "@element-plus/icons-vue";
import { logApi } from "@/api/system/log-api";
import type { EditableColumn } from "@/components/base/vxe-editable-table.vue";

defineOptions({ name: "operation-log" });

const loading = ref(false);
const tableData = ref<any[]>([]);
const currentPage = ref<number>(1);
const pageSize = ref<number>(30);
const total = ref<number>(0);

// 表格列
const columns: EditableColumn[] = [
    { type: "index", label: "序号", width: 60 },
    { prop: "module", label: "所属模块", width: 200, formatter: (val) => val || "-" },
    { prop: "operation", label: "操作内容", minWidth: 240, formatter: (val) => val || "-" },
    { prop: "operatorName", label: "操作人", width: 150, formatter: (val) => val || "-" },
    {
        prop: "operTime", label: "操作时间", width: 200,
        formatter: (val, row) => val || "-",
    },
    { prop: "requestUri", label: "对应接口", width: 300, formatter: (val) => val || "-" },
    { prop: "operatorIp", label: "IP地址", width: 200, formatter: (val) => val || "-" },
];

// 手动分页 
const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    return tableData.value.slice(start, start + pageSize.value);
});

// 获取列表数据
const getDataList = async () => {
    if (loading.value) return;
    try {
        loading.value = true;
        const res = await logApi.getSysOperationLog();
        console.log("获取操作日志成功:", res);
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

// 分页变化（纯前端切页）
const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
};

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

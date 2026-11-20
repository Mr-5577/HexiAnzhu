<!-- 请款冲销 列表 -->
<template>
    <div class="payment-offset-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <SegSelector v-model="queryParams.segId" :width="220" :isAuth="true" />
                    </el-form-item>

                    <el-form-item label="项目名称" prop="projId">
                        <ProjectSelector v-model="queryParams.projId" :width="220" />
                    </el-form-item>

                    <el-form-item label="审批状态" prop="status">
                        <BaseEnumSelect v-model="queryParams.status" :options="conBillStatusEnum" placeholder="请选择状态"
                            :width="'220px'" />
                    </el-form-item>

                    <el-form-item label="创建日期" prop="time">
                        <el-date-picker v-model="queryParams.time" type="daterange" range-separator="至"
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
                        :disabled="row.status != 0 || row.createId !== userStore.userInfo.mdUserId">
                        编辑
                    </el-button>
                    <el-button type="danger" link @click="handleDelete(row)"
                        :disabled="row.status != 0 || row.createId !== userStore.userInfo.mdUserId">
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
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnItem } from "@/components/base/base-table.vue";
import { getEnumLabel, getEnumType } from "@/utils/enum";
import { conBillStatusEnum } from "@/constants/contract-manage/enums";
import { useUserStore } from "@/stores/user-store";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import SegSelector from "@/components/business/seg-selector.vue";
import ProjectSelector from "@/components/business/project-selector.vue";
import BaseInput from "@/components/base/base-input.vue";
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import { paymentOffsetApi } from "@/api/cost/contract-manage/payment-offset-api";

defineOptions({ name: "payment-offset" });

const props = defineProps<{
    conId: number | null;
}>();

const router = useRouter();
const userStore = useUserStore();

const queryParams = ref({
    segId: undefined,
    projId: undefined,
    status: undefined,
    time: [],
    keyWord: undefined,
});
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref([]);

const columns: TableColumnItem[] = [
    { type: "index", label: "序号", width: 60, fixed: "left" },
    { prop: "segName", label: "业务板块", width: 90 },
    { prop: "bizTitle", label: "标题", width: 200 },
    { prop: "bizNo1", label: "冲销单号", width: 200 },
    { prop: "bizNo2", label: "原单号", width: 200 },
    { prop: "bizNo3", label: "冲销说明", width: 200 },
    { prop: "projName", label: "所属项目", width: 150 },
    { prop: "compName", label: "所属公司", width: 150 },
    { slots: { default: "status" }, label: "审批状态", width: 100 },
    { prop: "createName", label: "创建人", width: 100 },
    { prop: "createDate", label: "创建日期", width: 120 },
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
            projId: queryParams.value.projId,
            segId: queryParams.value.segId,
            status: queryParams.value.status,
            createDateStart: queryParams.value.time?.[0] || "",
            createDateEnd: queryParams.value.time?.[1] || "",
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
        segId: undefined,
        projId: undefined,
        status: undefined,
        time: [],
        keyWord: undefined,
    };
    getDataList();
};
// 新增
const handleAdd = () => {
    router.push({
        path: "/con/pay-offset/add",
        query: {
            conId: props.conId, // 合同ID
            t: Date.now(),
        },
    });
};
// 编辑
const handleEdit = ({ id, conId }) => {
    router.push({
        path: "/con/pay-offset/edit",
        query: {
            conId: conId, // 合同ID
            offsetId: id, // 请款冲销ID
        },
    });
};
// 详情
const handleDetail = ({ id, conId }) => {
    router.push({
        path: "/con/pay-offset/detail",
        query: {
            conId: conId, // 合同ID
            offsetId: id, // 请款冲销ID
        },
    });
};
const handleDelete = (row) => {
    if (!row.id) return;
    ElMessageBox.confirm(`确定删除这条数据吗？`, "提示", {
        type: "warning",
    })
        .then(async () => {
            const res = await paymentOffsetApi.delPayOffset(row.id);
            if (res.code === 200) {
                ElMessage.success("删除成功");
                resetPagination();
                getDataList();
            }
        })
        .catch((err) => {
            console.log("err", err);
        });
};
// 监听合同ID变化，自动刷新列表
// watch(
//   () => props.conId,
//   async (val) => {
//     if (val) {
//       getDataList();
//     } else {
//       tableData.value = [];
//     }
//   },
//   { immediate: true },
// );
onMounted(async () => {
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

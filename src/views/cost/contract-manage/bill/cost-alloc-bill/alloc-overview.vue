<!-- 合同/事项分摊概览 -->
<template>
    <div class="alloc-overview-wrapper">
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px">
                    <el-form-item label="业务板块" prop="segId">
                        <el-select v-model="queryParams.segId" placeholder="请选择业务板块" style="width: 220px"
                            @change="changeSeg">
                            <el-option v-for="item in segOptions" :key="item.id" :label="item.segName"
                                :value="item.id" />
                        </el-select>
                    </el-form-item>
                    <el-form-item label="项目名称" prop="projIdList">
                        <el-cascader v-model="queryParams.projIdList" :options="projectData" :collapse-tags="true"
                            :collapse-tags-tooltip="true" :max-collapse-tags="1" :show-all-levels="false" :props="{
                                expandTrigger: 'hover',
                                emitPath: false,
                                checkStrictly: false,
                                value: 'orgId',
                                label: 'orgName',
                                children: 'children',
                                multiple: true,
                            }" placeholder="请选择项目" style="width: 220px" clearable filterable />
                    </el-form-item>
                    <el-form-item label="分摊状态" prop="allocStatus">
                        <EnumSelect v-model="queryParams.allocStatus" :options="allocStatusEnum" :multiple="true"
                            clearable placeholder="请选择状态" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="业务类别" prop="ownerType">
                        <EnumSelect v-model="queryParams.ownerType" :options="businessTypeEnum" clearable
                            placeholder="请选择业务类别" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="生产专业" prop="proProf">
                        <EnumSelect v-model="queryParams.proProf" :options="busiSpecIdEnum" clearable
                            placeholder="请选择生产专业" :width="'220px'" />
                    </el-form-item>
                    <el-form-item label="合同分类" prop="conTypeIdList">
                        <ConTypeSelector v-model="queryParams.conTypeIdList" placeholder="请选择合同分类" :width="'220px'"
                            :multiple="true" clearable filterable />
                    </el-form-item>
                    <el-form-item label="费用类型" prop="finaTypeIds">
                        <el-cascader v-model="queryParams.finaTypeIds" :options="feeTypeOptions" :collapse-tags="true"
                            :collapse-tags-tooltip="true" :max-collapse-tags="1" :show-all-levels="false" :props="{
                                expandTrigger: 'hover',
                                emitPath: false,
                                checkStrictly: false,
                                value: 'id',
                                label: 'finaTypeName',
                                children: 'children',
                                multiple: true,
                            }" placeholder="请选择费用类型" style="width: 220px" filterable clearable />
                    </el-form-item>
                    <el-form-item label="产值确认方式" prop="payMethod">
                        <EnumSelect v-model="queryParams.payMethod" :options="PayTypeEnum" clearable
                            placeholder="请选择产值确认方式" :width="'220px'" />
                    </el-form-item>
                </el-form>
            </template>
            <template #actions>
                <BaseInput v-model="queryParams.keyWord" placeholder="请输入合同/事项名称、合同/事项编号、供应商名称、甲方签约公司、甲方经办人"
                    width="636px" />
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
        <!-- 统计卡片 -->
        <AllocStatsCard class="ledger-stats" :data="statsData" :loading="statsLoading" />

        <div class="table-wrapper">
            <vxe-editable-table ref="vxeTableRef" v-model="paginatedData" :columns="allocOverviewColumns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #action="{ row }">
                    <el-button type="primary" link @click="handleViewBillDetail(row)">
                        单据明细
                    </el-button>
                    <el-button type="primary" link :disabled="row.leaveCnt == 0" @click="handleConAlloc(row)">
                        合同分摊
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>

        <!-- 合同分摊弹窗 -->
        <ConAllocDialog v-model="conAllocVisible" :currentRowData="currentRowData" @success="handleSearch" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { ElMessage } from "element-plus";
import { createAllocOverviewColumns } from "./columns";
import AllocStatsCard from "./components/alloc-stats-card.vue";
import ConAllocDialog from "./components/con-alloc-dialog.vue";
import { allocStatusEnum, businessTypeEnum, PayTypeEnum } from "@/constants/contract-manage/enums.ts";
import { busiSpecIdEnum } from "@/constants/master-data/enums.ts";
import { costAllocationApi } from "@/api/cost/contract-manage/cost-allocation-api.ts";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { bigSubNum, bigSumNum } from "@/utils/big-number.ts";
import { buildTree } from "@/utils/tree.ts";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "alloc-overview" });

const emit = defineEmits<{
    (e: "view-Detail", row: any): void;
}>();

const queryParams = ref({
    segId: undefined,
    projIdList: [],
    allocStatus: [0, 2], // 默认选中“未分摊”和“部分分摊”
    ownerType: undefined,
    proProf: undefined,
    conTypeIdList: [],
    finaTypeIds: [],
    payMethod: undefined,
    keyWord: undefined,
});
const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);
const conAllocVisible = ref(false);
const statsLoading = ref(false);
const feeTypeOptions = ref([]);

const statsData = computed(() => {
    const list = tableData.value;
    const shouldAllocCount = bigSumNum(list.map(item => item.needCnt)); // 应分摊笔数
    const allocatedCount = bigSumNum(list.map(item => item.doneCnt)); // 已分摊笔数
    const waitAllocCount = bigSubNum(shouldAllocCount, allocatedCount); // 待分摊笔数
    return {
        shouldAllocCount,
        allocatedCount,
        waitAllocCount,
        waitAllocDetail: {
            civil: 0, // 土建
            install: 0, // 安装
            decoration: 0, // 装修
        },
    };
});

// 当前合同数据
const currentRowData = ref(null);
// 业务板块选项
const segOptions = ref([]);
// 项目数据源
const projectOptions = ref([]);

// 板块切换后项目数据
const projectData = computed(() => {
    const segId = queryParams.value.segId;
    if (!segId) return [];
    if (segId === 9999) {
        // 选择“全部” → 返回地产板块（orgId=2）的项目
        return projectOptions.value.filter((item) => item.orgId === 2) || [];
    } else {
        return projectOptions.value.filter((item) => item.orgId === segId) || [];
    }
});

// 单元格点击事件
const handleCellEventClick = (data: any) => {
    console.log("点击了单元格", data);
    if (data.needCnt == 0) {
        ElMessage.warning("该合同暂无应分摊单据！");
        return;
    };
    emit("view-Detail", data);
};

const allocOverviewColumns = createAllocOverviewColumns({
    onCellClick: handleCellEventClick,
});

const buildParams = () => {
    const { segId, ...rest } = queryParams.value;
    let segIdList: number[] = [];
    if (segId) {
        if (segId == 9999) {
            // 全部传空数组
            segIdList = [];
        } else {
            segIdList = [segId];
        }
    }
    const params = {
        ...rest,
        segIdList,
    };
    return params;
}

// 获取列表数据
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        const params = {
            ...buildParams(),
            // pageNum: currentPage.value,
            // pageSize: pageSize.value,
        };
        const res = await costAllocationApi.getAllocOverview(params);
        if (res.code === 200) {
            const list = res.data || [];
            tableData.value = list.map((item: any) => ({
                ...item,
                leaveCnt: bigSubNum(item.needCnt, item.doneCnt),
            }));
            total.value = list.length;
        }
    } catch (error) {
        console.error("获取列表失败:", error);
    } finally {
        submitLoading.value = false;
        tableLoading.value = false;
    }
};
const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    return tableData.value.slice(start, end)
});

const handlePaginationChange = (params: any) => {
    currentPage.value = params.currentPage;
    pageSize.value = params.pageSize;
    // getDataList();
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
    queryParams.value = {
        segId: undefined,
        projIdList: [],
        allocStatus: [0, 2], // 默认选中“未分摊”和“部分分摊”
        ownerType: undefined,
        proProf: undefined,
        conTypeIdList: [],
        finaTypeIds: [],
        payMethod: undefined,
        keyWord: undefined,
    };
    // 恢复默认板块
    selectedDefaultSeg();
    resetPagination();
    getDataList();
};
// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true
        const params = buildParams()
        const fileBlob = await costAllocationApi.exportAllocOverview({ ...params, isExport: true })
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
const handleViewBillDetail = (row: any) => {
    emit("view-Detail", row);
}
const handleConAlloc = (row: any) => {
    currentRowData.value = row;
    conAllocVisible.value = true;
};

// 项目数据
const getProjectOptions = async () => {
    try {
        const res = await projectAreaApi.getSegMguProjList();
        if (res.code === 200) {
            projectOptions.value = res.data || [];
        }
    } catch (error) {
        console.error("获取项目列表失败:", error);
    }
};

// 业务板块数据
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true });
        if (res.code === 200 && res.data) {
            const list = res.data || [];
            // 判断是否同时存在“地产”和“建筑”
            const hasDiChan = list.some(item => item.id === 2);
            const hasJianZhu = list.some(item => item.id === 7);
            if (hasDiChan && hasJianZhu) {
                // 构造“全部”选项
                const allOption = { id: 9999, segName: '全部' };
                segOptions.value = [allOption, ...list];
            } else {
                segOptions.value = list;
            }
        }
    } catch (error) {
        console.error("获取业务板块列表失败:", error);
    }
};
// 查询费用类型
const getpayTypeOptions = async (segIds: number[]) => {
    try {
        const res = await dictionaryApi.getCostTypeListBySegId({ segIdList: segIds });
        if (res.code === 200) {
            feeTypeOptions.value = buildTree(res.data || []);
        }
    } catch (error) {
        console.error("获取费用类型列表失败:", error);
    }
};

// 设置默认选中第一个业务归属
const selectedDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const firstSeg = segOptions.value[0];
        if (firstSeg) {
            queryParams.value.segId = firstSeg.id;
            changeSeg(firstSeg.id);
        }
    }
};

// 板块切换 → 清空项目
const changeSeg = (val) => {
    // 清空与板块强关联的下级数据
    queryParams.value.projIdList = [];
    queryParams.value.finaTypeIds = [];
    feeTypeOptions.value = [];
    // 按板块加载费用类型
    if (val) {
        if (val === 9999) {
            // 选择“全部” → 加载地产和建筑板块的费用类型
            getpayTypeOptions([2,7]);
        } else {
            getpayTypeOptions([val]);
        }
    }
};

onMounted(async () => {
    await Promise.all([getProjectOptions(), getSegOptions()]);
    // 设置默认板块
    selectedDefaultSeg();
    // 获取数据
    await getDataList();
});
</script>

<style lang="scss" scoped>
.alloc-overview-wrapper {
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
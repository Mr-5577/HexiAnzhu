<!-- 单据明细 -->
<template>
    <div class="bill-detail-wrapper">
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
                    <el-form-item label="单据类型" prop="bizTypes">
                        <EnumSelect v-model="queryParams.bizTypes" :options="bizTypeEnum" multiple clearable
                            placeholder="请选择单据类型" :width="'220px'" />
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
        <div class="table-wrapper">
            <div v-if="hasLocate" class="locate-tip">
                <el-icon class="locate-tip__icon">
                    <Filter />
                </el-icon>
                <span class="locate-tip__label">穿透定位：</span>
                <span class="locate-tip__no" :title="locateParams.itemNo">
                    {{ locateParams.itemNo }}
                </span>
                <span class="locate-tip__sep">|</span>
                <span class="locate-tip__name" :title="locateParams.itemName">
                    {{ locateParams.itemName }}
                </span>
                <el-button type="primary" link size="small" class="locate-tip__clear" @click="clearLocate">
                    取消穿透
                </el-button>
            </div>
            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="billDetailColumns" :rowKey="'id'"
                :loading="tableLoading" :readonly="true" :pagination="true" :total="total" :page-size="pageSize"
                :current-page="currentPage" @pagination-change="handlePaginationChange">
                <template #action="{ row }">
                    <el-button type="primary" link :disabled="isDisabled(row)" @click="handleAlloc(row)">
                        成本分摊
                    </el-button>
                </template>
            </vxe-editable-table>
        </div>

        <!-- 成本分摊弹窗 -->
        <CostAllocDialog v-model="costAllocVisible" :bizBillId="currentData?.bizBillId" :bizType="currentData.bizType"
            :dialogMode="'edit'" @select="getDataList" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import BaseSearchCard from "@/components/base/base-search-card.vue";
import EnumSelect from "@/components/base/base-enum-select.vue";
import ConTypeSelector from "@/components/business/con-type-selector.vue";
import { ElMessage } from "element-plus";
import { billDetailColumns } from "./columns";
import { allocStatusEnum, businessTypeEnum, PayTypeEnum, bizTypeEnum, CON_BIZ_TYPES, NCON_BIZ_TYPES } from "@/constants/contract-manage/enums.ts";
import { busiSpecIdEnum } from "@/constants/master-data/enums.ts";
import { costAllocationApi } from "@/api/cost/contract-manage/cost-allocation-api.ts";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import CostAllocDialog from "@/views/cost/cost-allocation/cost-alloc-dialog.vue";
import { buildTree } from "@/utils/tree";
import BaseInput from "@/components/base/base-input.vue";

defineOptions({ name: "bill-detail" });

// 定位参数，用于穿透定位
const locateParams = ref<{ ownerId?: number | undefined, ownerType?: string | undefined, itemName?: string | undefined, itemNo?: string | undefined }>({});
// 合同/非合同-成本分摊类型
const ALL_ALLOC_BIZ_TYPES = new Set([...CON_BIZ_TYPES, ...NCON_BIZ_TYPES]);
const queryParams = ref({
    segId: undefined,
    projIdList: [],
    allocStatus: [],
    bizTypes: [],
    proProf: undefined,
    conTypeIdList: [],
    finaTypeIds: [],
    payMethod: undefined,
    keyWord: undefined,
});

// 是否有定位参数
const hasLocate = computed(
    () => !!(locateParams.value.ownerId || locateParams.value.ownerType)
);

const submitLoading = ref(false);
const exportLoading = ref(false);
const tableLoading = ref(false);
const currentPage = ref<number>(1);
const pageSize = ref<number>(20);
const total = ref<number>(0);
const tableData = ref<any[]>([]);
const costAllocVisible = ref(false);
const feeTypeOptions = ref([]);
// 当前点击的数据
const currentData = ref({
    bizType: '',
    bizBillId: undefined,
});

// 业务板块选项
const segOptions = ref([]);
// 项目数据源
const projectOptions = ref([]);

// 板块切换后项目数据
const projectData = computed(() => {
    const segId = queryParams.value.segId;
    if (segId) {
        if (segId === 9999) {
            // 选择“全部” → 返回地产板块（orgId=2）的项目
            return projectOptions.value.filter((item) => item.orgId === 2) || [];
        } else {
            return projectOptions.value.filter((item) => item.orgId === segId) || [];
        }
    } else {
        return [];
    }
});
/** 当前行是否禁用（bizType 不在可分摊业务类型中） */
const isDisabled = (row?: { bizType?: string } | null): boolean =>
    !ALL_ALLOC_BIZ_TYPES.has(row?.bizType as string);

// 构建参数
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
        ownerType: locateParams.value.ownerType, // 穿透定位
        ownerId: locateParams.value.ownerId, // 穿透定位
    };
    return params;
};

// 获取列表数据
const getDataList = async () => {
    try {
        submitLoading.value = true;
        tableLoading.value = true;
        const params = {
            ...buildParams(),
            pageNum: currentPage.value,
            pageSize: pageSize.value,
        };
        const res = await costAllocationApi.getAllocDetail(params);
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
    locateParams.value = {}; // 丢弃定位参数
    resetPagination();
    getDataList();
};

const handleReset = () => {
    locateParams.value = {}; // 丢弃定位参数
    Object.keys(queryParams.value).forEach((key) => {
        if (Array.isArray(queryParams.value[key])) {
            queryParams.value[key] = [];
        } else {
            queryParams.value[key] = undefined;
        }
    });
    // 恢复默认板块
    selectedDefaultSeg();
    resetPagination();
    getDataList();
};

// 导出
const handleExport = async () => {
    try {
        exportLoading.value = true;
        const params = buildParams();
        const fileBlob = await costAllocationApi.exportAllocBillList({ ...params, isExport: true });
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
// 成本分摊
const handleAlloc = (row: any) => {
    const { bizType, bizBillId } = row;
    if (!bizType || !bizBillId) return
    currentData.value = { bizType, bizBillId };
    costAllocVisible.value = true;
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
            getpayTypeOptions([2, 7]);
        } else {
            getpayTypeOptions([val]);
        }
    }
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
// 根据查询参数获取数据
const searchDetailByLocate = (params: {
    ownerId?: number | undefined;
    ownerType?: string | undefined;
    itemNo?: string | undefined;
    itemName?: string | undefined;
}) => {
    // 初始化查询参数
    Object.keys(queryParams.value).forEach((key) => {
        if (Array.isArray(queryParams.value[key])) {
            queryParams.value[key] = [];
        } else {
            queryParams.value[key] = undefined;
        }
    });

    // 定位参数
    locateParams.value = params;
    resetPagination();
    getDataList();
}
/** 点击定位提示上的 ×，退出定位模式 */
const clearLocate = () => {
    locateParams.value = {};
    resetPagination();
    getDataList();
};

onMounted(async () => {
    await Promise.all([getProjectOptions(), getSegOptions()]);
    // 设置默认板块
    selectedDefaultSeg();
    // 获取数据
    getDataList();
});
defineExpose({ searchDetailByLocate });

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

    .locate-tip {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 32px;
        padding: 0 12px;
        margin-bottom: 10px;
        font-size: 13px;
        color: #4e5969;
        background: #eef6ff;
        border: 1px solid #c6e2ff;
        border-radius: 6px;

        &__icon {
            flex-shrink: 0;
            color: #0a649c;
            font-size: 15px;
        }

        &__label {
            flex-shrink: 0;
            color: #86909c;
        }

        &__name {
            flex-shrink: 0;
            max-width: 40%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            color: #4e5969;
            font-variant-numeric: tabular-nums;
        }

        &__sep {
            flex-shrink: 0;
            color: #c6e2ff;
        }

        &__no {
            flex-shrink: 1;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-weight: 600;
            color: #0a649c;

        }

        &__clear {
            flex-shrink: 0;
            margin-left: auto;
        }
    }
}
</style>
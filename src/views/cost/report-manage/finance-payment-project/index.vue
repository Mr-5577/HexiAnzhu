<!-- 财务支付分析-项目维度 -->
<template>
    <div class="finance-payment-project-wrapper">
        <!-- 查询卡片 -->
        <BaseSearchCard>
            <template #form>
                <el-form :model="queryParams" ref="queryRef" :inline="true" label-width="90px" class="search-form">
                    <el-form-item label="业务板块" prop="segId">
                        <BaseEnumSelect v-model="queryParams.segId" :options="segOptions" labelKey="segName"
                            valueKey="id" :clearable="false" placeholder="请选择业务板块" :width="'220px'"
                            @change="handleSegChange" />
                    </el-form-item>

                    <el-form-item label="项目名称" prop="projIds">
                        <ProjectSelector v-model="queryParams.projIds" :width="220" multiple :link-seg="true"
                            :seg-ids="projLinkSegId" @change="handleSearch" />
                    </el-form-item>

                    <el-form-item label="付款期间" prop="payDate">
                        <el-date-picker v-model="queryParams.payDate" value-format="YYYY-MM" type="monthrange"
                            range-separator="至" start-placeholder="开始月份" end-placeholder="结束月份" style="width: 220px" @change="handleSearch" />
                    </el-form-item>

                    <!-- <el-form-item label="单位" prop="unit">
                        <el-select v-model="queryParams.unit" placeholder="请选择单位" :clearable="false"
                            style="width: 220px" @change="handleSearch">
                            <el-option label="万元" value="万元" />
                            <el-option label="元" value="元" />
                        </el-select>
                    </el-form-item> -->

                    <el-form-item label="支付公司" prop="payCompId">
                        <BaseEnumSelect v-model="queryParams.payCompId" :options="companyOptions" labelKey="compName"
                            valueKey="id" placeholder="请选择公司" :width="'220px'" @change="handleSearch" />
                    </el-form-item>

                </el-form>
            </template>
            <template #actions>
                <el-button type="primary" @click="handleSearch" class="btn-search">
                    <el-icon>
                        <Search />
                    </el-icon>
                    搜索
                </el-button>
                <el-button @click="handleReset" class="btn-reset">
                    <el-icon>
                        <Refresh />
                    </el-icon>
                    重置
                </el-button>
                <el-button type="primary" :loading="exportLoading" @click="handleExport" class="btn-export" plain
                    :disabled="!menuStore.hasExactPermission(PERMISSIONS.PROJECT_PAY_EXPORT)">
                    <el-icon>
                        <Download />
                    </el-icon>
                    导出
                </el-button>
            </template>
        </BaseSearchCard>

        <!-- 统计卡片 -->
        <statistics-info :summary="summaryData" :unit="queryParams.unit"></statistics-info>

        <div class="content-placeholder">
            <div class="demo-controls">
                <!-- <div class="unit-badge">
                    <el-icon>
                        <Money />
                    </el-icon>
                    <span>单位：{{ queryParams.unit }}</span>
                </div> -->
                <LevelControls bare :model-value="expandLevel" :max-depth="maxDepth" @change="handleExpandLevel" />

                <!-- 单位切换 -->
                <div class="unit-switch">
                    <span class="unit-label">单位</span>
                    <el-radio-group v-model="queryParams.unit" size="small" text-color="#fff" fill="#4096cc"
                        @change="handleSearch">
                        <el-radio-button value="万元">万元</el-radio-button>
                        <el-radio-button value="元">元</el-radio-button>
                    </el-radio-group>
                </div>
            </div>

            <vxe-editable-table ref="vxeTableRef" v-model="tableData" :columns="dynamicColumns" :rowKey="'id'"
                :loading="tableLoading" :treeConfig="treeConfig" :readonly="true" :pagination="false" />
        </div>
    </div>
</template>

<script setup lang="ts">
import ProjectSelector from "@/components/business/project-selector.vue";
import { ref, onMounted, computed, nextTick, shallowRef } from 'vue'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import VxeEditableTable from '@/components/base/vxe-editable-table.vue'
import { dictionaryApi } from '@/api/cost/master-data/dictionary-api'
import { reportManageApi } from '@/api/cost/contract-manage/report-manage-api'
import { formatThousandWithPlaces } from '@/utils/big-number'
import { ElMessage } from 'element-plus'
import { getSummaryData } from '../utils/common.ts'
import StatisticsInfo from "../components/finan-pay-statistics-card.vue";
import mdApi from '@/api/system/md-api.ts'
import { buildProjectTree } from '../utils/finance-payment-project.ts'
import { formatDateRange } from '@/utils/date-util.ts'
import { useMenuStore } from "@/stores/menu-store";
import { PERMISSIONS } from '@/constants/permission.ts'
import BaseEnumSelect from "@/components/base/base-enum-select.vue";
import LevelControls from "@/components/business/level-controls.vue";
import { useTreeExpand } from "@/composables/use-tree-expand";
import { useRoute, useRouter } from "vue-router";
import dayjs from "dayjs";

defineOptions({ name: 'finance-payment-project' })

const menuStore = useMenuStore();
const router = useRouter();
// ---------- 树形配置 ----------
const treeConfig = {
    childrenField: 'children',
    hasChildrenField: 'hasChildren',
    expandAll: false,
    accordion: false,
}

const queryParams = ref({
    segId: undefined,
    projIds: [],
    payDate: [],
    payCompId: undefined,
    unit: '万元',
})
// 选择“全部” → 查询地产板块（orgId=2）的项目
const projLinkSegId = computed<number>(() => {
    if (!queryParams.value.segId) return undefined;
    if (queryParams.value.segId === 9999) return 2;
    return queryParams.value.segId;
});


const vxeTableRef = ref<InstanceType<typeof VxeEditableTable>>()
const segOptions = ref([])
const companyOptions = ref([])
const tableData = ref([])
// 层级展开控制（999-全部展开，0-全部收起，1~N-展开到对应层级），默认展开一级
const { expandLevel, maxDepth, handleExpandLevel, resetExpand } = useTreeExpand(vxeTableRef, tableData, { initialLevel: 1 })
const tableLoading = ref(false)
const exportLoading = ref(false)
const summaryData = ref({
    all: '0',
    land: '0',
    engineering: '0',
    expense: '0',
    expenseDetails: [],
})

// 根据单位保留小数位数
const deci = computed(() => {
    const unit = queryParams.value.unit; // 获取单位
    return unit === '万元' ? 4 : 2; // 根据单位设置小数位数
})

// ---------- 项目列元数据 ----------
// 存储 header 信息，用于生成动态列
const projectHeader = shallowRef<{ proj_id: number; proj_name: string; mgu_name: string }[]>([])

// ---------- 计算属性：根据板块过滤项目树 ----------


// ---------- 动态生成 columns ----------
const dynamicColumns: any = computed(() => {
    // 固定列
    const fixedCols = [
        { prop: 'sub_code', label: '科目编码', width: 120, fixed: 'left' },
        { prop: 'sub_name', label: '科目名称', width: 200, fixed: 'left', align: 'left', treeNode: true },
        { prop: 'total', label: '集团', minWidth: 130, formatter: (val: any) => formatThousandWithPlaces(val, deci.value) },
    ]

    // 动态项目列：根据 projectHeader 生成
    // 单级表头
    // const projectCols = projectHeader.value.map((item) => {
    //     const field = `proj_${item.proj_id}`
    //     // 列标签：如 "和喜域峰名邸" 或 "建筑-成都域峰"
    //     const label = item.proj_name
    //     return {
    //         prop: field,
    //         label: label,
    //         minWidth: 130,
    //         formatter: (val: any) => formatThousandWithPlaces(val,deci.value),
    //     }
    // })

    // 二级表头
    // 1. 按 mgu_name 分组
    const groupMap = new Map<string, any[]>()
    projectHeader.value.forEach((item) => {
        const key = item.mgu_name
        if (!groupMap.has(key)) groupMap.set(key, [])
        groupMap.get(key)!.push(item)
    })

    // 2. 每组生成一个父列，内部包含子列
    const projectCols = Array.from(groupMap.entries()).map(([mguName, list]) => ({
        label: mguName,                       // 顶级表头：成都 / 建筑
        align: 'center',
        children: list.map((item) => ({
            prop: `proj_${item.proj_id}`,     // 字段名：proj_31
            label: item.proj_name,            // 二级表头：和喜域峰名邸
            minWidth: 130,
            formatter: (val: any) => formatThousandWithPlaces(val, deci.value),
            clickable: true, // 点击单元格触发 onClick 事件
            onClick: (data) => {
                viewPayDetail(data, item)
            },
        })),
    }))

    return [...fixedCols, ...projectCols]
})

// ---------- 展开层级变更 ----------

// ---------- 获取业务板块（含"全部"） ----------
const getSegOptions = async () => {
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: true })
        if (res.code === 200 && res.data) {
            const list = res.data || []
            const hasDiChan = list.some(item => item.id === 2)
            const hasJianZhu = list.some(item => item.id === 7)
            if (hasDiChan && hasJianZhu) {
                segOptions.value = [{ id: 9999, segName: '全部' }, ...list]
            } else {
                segOptions.value = list
            }
        }
    } catch (error) {
        console.error('获取业务板块列表失败:', error)
    }
}

// ---------- 获取项目树 ----------


// ---------- 获取板块下的公司 ----------
const getCompanyList = async (segId: number) => {
    try {
        const targetSegId = segId === 9999 ? 2 : segId
        const res = await mdApi.getProjCompanyList({ segId: targetSegId })
        if (res.code === 200) {
            companyOptions.value = res.data || []
        }
    } catch (error) {
        console.error('获取公司列表失败:', error)
    }
}

// ---------- 设置默认选中第一个板块 ----------
const setDefaultSeg = () => {
    if (segOptions.value && segOptions.value.length > 0) {
        const first = segOptions.value[0]
        if (first) {
            queryParams.value.segId = first.id
            handleSegChange(first.id)
        }
    }
}

// ---------- 板块变更 ----------
const handleSegChange = async (val: number) => {
    queryParams.value.projIds = []
    queryParams.value.payCompId = undefined
    companyOptions.value = []
    if (val) {
        await getCompanyList(val)
    }
    handleSearch()
}

// ---------- 搜索 ----------
const handleSearch = () => {
    getDataList()
}

// ---------- 重置 ----------
const handleReset = async () => {
    queryParams.value.projIds = []
    queryParams.value.payCompId = undefined
    queryParams.value.payDate = []
    queryParams.value.unit = '万元'
    setDefaultSeg()
    await nextTick()
    // handleSearch()
}

// ---------- 导出 ----------
const handleExport = async () => {
    try {
        exportLoading.value = true
        const params = buildParams()
        const fileBlob = await reportManageApi.exportFinaProject({ ...params, isExport: true })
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

// ---------- 构建查询参数 ----------
const buildParams = () => {
    const { segId, payDate, ...rest } = queryParams.value
    let segIds = []
    if (segId) {
        if (segId === 9999) {
            segIds = []
        } else {
            segIds = [segId]
        }
    }
    return {
        ...rest,
        segIds,
        payDateStart: formatDateRange(payDate, 'start'),
        payDateEnd: formatDateRange(payDate, 'end'),
        level: 99,
    }
}

// ---------- 获取列表数据 ----------
const getDataList = async () => {
    try {
        tableLoading.value = true
        const params = buildParams()
        const res = await reportManageApi.getFinaProject(params)
        if (res.code === 200 && res.data) {
            const { header, rows } = res.data
            // 保存 header 用于生成列
            projectHeader.value = header || []
            // 构建树形数据
            const treeData = buildProjectTree(header, rows)
            tableData.value = treeData
            // 获取统计数据
            const summyData = getSummaryData(treeData, deci.value)
            summaryData.value = summyData
            // 重算层级并默认展开一级
            await resetExpand()
        }
    } catch (error) {
        console.error('获取列表失败:', error)
    } finally {
        tableLoading.value = false
    }
}
/**
 * 递归收集科目树的叶子节点 sub_id（最后一层科目）
 */
const collectLeafSubIds = (node: any): number[] => {
    if (!node) return [];
    const children = node.children || [];
    if (children.length === 0) {
        return node.sub_id ? [node.sub_id] : [];
    }
    return children.flatMap((child: any) => collectLeafSubIds(child));
};
// 点击穿透到==请款执行明细报表
const viewPayDetail = (row, item) => {
    const prop = `proj_${item.proj_id}`
    // 注意：金额按列名取值（prop 即列字段，如 'proj_31'），无数据则拦截
    if (!row || !row[prop]) {
        ElMessage.warning('当前科目当前项目没有数据')
        return;
    }
    // 穿透参数：source 标识来源报表，明细页据此区分不同报表的参数结构
    const params: Record<string, any> = {
        source: 'financePaymentProject',   // 来源：财务支付分析-项目维度
        segId: queryParams.value.segId,    // 业务板块（9999=全部，明细页已有兼容处理）
        projId: item.proj_id,              // 项目：取点击列对应的项目（单元格语义=科目×项目，同期间维度传点击月份）
        subIds: collectLeafSubIds(row),    // 最后一层科目ID集合（点击父级时展开为其叶子集合）
    }
    // 支付日期：取查询条件的付款期间（monthrange），dayjs 换算为该月首日/末日
    if (queryParams.value.payDate && queryParams.value.payDate.length === 2) {
        params.payDateStart = dayjs(queryParams.value.payDate[0]).startOf('month').format('YYYY-MM-DD') // 起始月第一天
        params.payDateEnd = dayjs(queryParams.value.payDate[1]).endOf('month').format('YYYY-MM-DD')     // 结束月最后一天
    }
    router.push({
        path: "/report/pay-detail",
        query: {
            data: JSON.stringify(params),
            _t: new Date().getTime().toString(),
        },
    });
}

// ---------- 初始化 ----------
onMounted(async () => {
    await getSegOptions()
    setDefaultSeg()
    await getDataList()
})
</script>

<style lang="scss" scoped>
.finance-payment-project-wrapper {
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

    .content-placeholder {
        display: flex;
        flex-direction: column;
        flex: 1;
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
        overflow: hidden;
        padding: 12px 12px;

        .status-dot {
            display: inline-block;
            width: 14px;
            height: 14px;
            border-radius: 50%;
            flex-shrink: 0;
        }
    }

    .demo-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
        margin-bottom: 12px;
        background: #fafbfc;
        position: relative;

        .unit-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 12px;
            font-size: 13px;
            font-weight: 500;
            color: #b26a00; // 深琥珀，字清晰
            background: #fff7e6; // 极浅暖黄
            border: 1px solid #ffd591; // 柔和橙边
            border-radius: 14px;
            white-space: nowrap;
            user-select: none;
            position: absolute;
            right: 15px;
            top: 15px;

            .el-icon {
                font-size: 14px;
            }
        }

        .unit-switch {
            margin-left: auto;
            display: inline-flex;
            align-items: center;
            gap: 8px;

            .unit-label {
                font-size: 14px;
                font-weight: 500;
                color: #4a5568;
                user-select: none;
            }

            :deep(.el-radio-button__inner) {
                padding: 5px 14px;
                font-size: 13px;
            }
        }
    }
}
</style>
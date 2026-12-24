<!-- 可编辑表格组件 -->
<template>
    <div class="editable-table-vxe-wrapper" :class="{ 'is-auto-height': isAutoHeight }">
        <!-- ===== 操作栏（插槽） ===== -->
        <div class="action-bar" v-if="$slots.actionBar">
            <slot name="actionBar" />
        </div>

        <!-- ===== 工具栏 ===== -->
        <div class="toolbar" v-if="showToolbar">
            <div class="left">
                <slot name="toolbar-left">
                    <span v-if="selectedRows.length > 0" class="selected-count">
                        已选择 {{ selectedRows.length }} 项
                        <el-button link type="primary" @click="clearSelection">
                            清空
                        </el-button>
                    </span>
                </slot>
            </div>
            <div class="right">
                <slot name="toolbar-right">
                    <el-tooltip content="刷新">
                        <el-button size="small" @click="handleRefresh" :loading="loading">
                            <el-icon>
                                <Refresh />
                            </el-icon>
                        </el-button>
                    </el-tooltip>
                </slot>
            </div>
        </div>

        <!-- ===== vxe-grid 表格 ===== -->
        <div class="table-wrapper" ref="tableWrapperRef">
            <vxe-grid ref="gridRef" v-bind="gridOptions" :data="internalData" :columns="computedColumns"
                :loading="loading" :row-config="rowConfig" :tree-config="treeConfig" :edit-config="editConfig"
                :checkbox-config="computedCheckboxConfig" :radio-config="radioConfig" :tooltip-config="tooltipConfig"
                :scroll-y="scrollYConfig" :height="computedHeight" :min-height="minHeight" :max-height="maxHeight"
                :column-config="columnConfig" :header-cell-config="headerCellConfig" :cell-config="cellConfig"
                :footer-cell-config="footerCellConfig" :edit-rules="computedEditRules"
                @checkbox-change="handleCheckboxChange" @checkbox-all="handleCheckboxAll"
                @radio-change="handleRadioChange" @edit-actived="handleEditActived" @edit-closed="handleEditClosed"
                @cell-click="handleCellClick">
                <!-- 允许外部通过具名插槽自定义单元格内容  -->
                <template v-for="(_, name) in $slots" :key="name" #[name]="scope">
                    <slot :name="name" v-bind="scope" />
                </template>

                <!-- 空数据状态 -->
                <template #empty>
                    <el-empty :image-size="60" description="暂无数据" />
                </template>
            </vxe-grid>
        </div>

        <!-- ===== 分页组件 ===== -->
        <div class="pagination" v-if="pagination">
            <el-pagination :current-page="currentPage" :page-size="pageSize" :page-sizes="pageSizes" :total="total"
                :layout="paginationLayouts" @size-change="handlePageSizeChange" @current-change="handleCurrentChange"
                :size="'small'" background />
        </div>
    </div>
</template>

<script setup lang="ts">
import {
    ref,
    computed,
    watch,
    onMounted,
    h,
    resolveComponent,
    nextTick,
} from "vue";
import { Refresh, Edit } from "@element-plus/icons-vue";
import type { VxeGridInstance, VxeGridProps } from "vxe-table";
import { BigNumber, formatThousandWithPlaces, toBig } from "@/utils/big-number";
import { ElMessage } from "element-plus";

/** 直接取 vxe 官方属性类型，随版本升级自动同步，避免手写选项遗漏 */
type CheckboxConfig = NonNullable<VxeGridProps["checkboxConfig"]>;
type RadioConfig = NonNullable<VxeGridProps["radioConfig"]>;
type ToolbarConfig = NonNullable<VxeGridProps["toolbarConfig"]>;

// ===================== 类型定义 =====================
export interface HeaderTipConfig {
    /** 提示文本内容（必填） */
    content: string;
    /** 提示图标名称（默认 QuestionFilled） */
    icon?: string;
    /** 提示框显示位置（默认 top） */
    placement?:
    | "top"
    | "top-start"
    | "top-end"
    | "bottom"
    | "bottom-start"
    | "bottom-end"
    | "left"
    | "left-start"
    | "left-end"
    | "right"
    | "right-start"
    | "right-end";
    /** 提示框宽度 */
    width?: string | number;
}

/**
 * vxe-table 校验规则
 */
export interface VxeValidatorRule {
    /** 指定校验的字段名 */
    field?: string;
    /** 是否必填，true 时表头会自动显示红色星号  */
    required?: boolean;
    /** 最小长度 / 最小值 - `type` 为 `'number'` 时表示数值大小比较 */
    min?: number;
    /** 最大长度 / 最大值 - `type` 为 `'number'` 时表示数值大小比较 */
    max?: number;
    /**
     * 数据校验的类型
     * @default 'string'
     */
    type?: "number" | "string" | "array";
    /** 正则校验 */
    pattern?: RegExp | string;
    /** 自定义校验方法 */
    validator?: (params: {
        cellValue: any;
        rule: VxeValidatorRule;
        rules: VxeValidatorRule[];
        row: any;
        rowIndex: number;
        column: any;
        columnIndex: number;
    }) => Error | Promise<any> | void | null;
    /** 校验提示内容 */
    message?: string;
}
/**
 * 可编辑列配置接口
 */
export interface EditableColumn {
    /** 字段名，对应数据中的键 */
    prop?: string;
    /** 表头标题 */
    label?: string;
    /** 列宽度（px） */
    width?: number | string;
    /** 最小宽度（px） */
    minWidth?: number | string;
    /** 对齐方式：left | center | right */
    align?: "left" | "center" | "right";
    /** 是否可排序 */
    sortable?: boolean;
    /** 固定列位置：left | right */
    fixed?: "left" | "right";
    /** 是否显示溢出提示（鼠标悬停显示完整内容） */
    showOverflow?: boolean;
    /** 自定义插槽配置，用于渲染自定义内容 */
    slots?: {
        default?: string; // 默认内容插槽名
        header?: string; // 表头插槽名
        edit?: string; // 编辑状态插槽名
        content?: string; // 展开行内容插槽名
    };
    /** 列类型：checkbox（多选）| index（序号）| radio（单选）| expand（展开） */
    type?: "checkbox" | "index" | "radio" | "expand";
    /** 是否为树形节点列（显示展开箭头） */
    treeNode?: boolean;
    /** 表头提示配置 */
    headerTip?: HeaderTipConfig;
    /** 编辑类型，决定使用哪种编辑组件 */
    editType?:
    | "input" // 文本输入框
    | "select" // 下拉选择器
    | "number" // 数字输入框
    | "date" // 日期选择器
    | "datetime" // 日期时间选择器
    | "year" // 年份选择器
    | "month" // 月份选择器
    | "cascader"; // 级联选择器
    /**
     * 编辑校验规则（列级）
     * - 只写规则数组即可，不需要再包一层 `{ [field]: [...] }`
     * - 组件内部会自动聚合到 vxe-grid 的 editRules 上
     * - 支持多级表头（children 里的规则也会被收集）
     * @example
     * editRules: [
     *   { required: true, message: '请输入合同编号' },
     *   { min: 3, max: 20, message: '长度 3-20 个字符' },
     * ]
     */
    editRules?: VxeValidatorRule[];
    /** 是否可编辑，默认为 true */
    editable?: boolean;
    /** 禁用状态，支持布尔值或函数 */
    disabled?: boolean | ((row: any) => boolean);
    /** 禁用时的提示消息 */
    disabledTip?: string | ((row: any) => string | null | undefined);
    /** 占位符文本 */
    placeholder?: string;
    /** 一个用来判断该日期是否被禁用的函数，接受一个 Date 对象作为参数。应该返回一个 Boolean 值。 */
    disabledDate?: (time: Date) => boolean; // 仅对日期选择器有效
    /** 选项数据，支持静态数组或动态函数 */
    options?: Array<any> | ((row: any) => Array<any>);
    /**
     * 按行获取选项（选项随行数据变化时使用，如"项目所属公司"随所选项目变化）
     * 与 `options: (row) => []` 等价；编辑态与只读回显都会按当前行解析
     */
    getOptions?: (row: any) => Array<any>;
    /** 选项的标签字段名，默认 'label' */
    optionLabelField?: string;
    /** 选项的值字段名，默认 'value' */
    optionValueField?: string;
    /** 是否多选（仅 select 类型有效） */
    multiple?: boolean;
    /** 是否可过滤（仅 select 类型有效） */
    filterable?: boolean;
    /** 数字间隔 */
    step?: number;
    /** 数字输入类型：'number' | 'integer' | 'float'，默认 'float' */
    numberType?: "number" | "integer" | "float";
    /** 小数位数（当numberType设置为float时才生效） */
    digits?: number;
    /** 最小值，仅 number 类型有效 */
    min?: number;
    /** 最大值，仅 number 类型有效 */
    max?: number;
    /** 级联选择器配置 */
    cascaderProps?: {
        /** 选项文本字段名，默认 'label' */
        labelField?: string;
        /** 选项值字段名，默认 'value' */
        valueField?: string;
        /** 子节点字段名，默认 'children' */
        childrenField?: string;
        /** 是否多选，默认 false */
        multiple?: boolean;
        /** 是否只返回叶子节点值 */
        emitPath?: boolean;
        /** 自定义过滤方法 */
        filterMethod?: (params: { node: any; filterValue: string }) => boolean;
    };
    // ===== 子列（多级表头） =====
    children?: EditableColumn[];
    /** 自定义格式化函数 */
    formatter?: (value: any, row: any) => string;
    /** 是否可点击（添加点击样式和事件） */
    clickable?: boolean;
    /** 点击回调函数 */
    onClick?: (row: any, column: EditableColumn) => void;
    /** 数据字典键名，从 dictData 中获取选项 */
    dict?: string;
    /** 是否显示在汇总行（简化开关，默认对数值列求和） */
    showSummary?: boolean;
    /** 汇总合计保留的小数位数 */
    decimalPlaces?: number;
}

/**
 * 组件 Props 接口
 */
interface Props {
    /** 表格数据（推荐使用 v-model=tableData 绑定） */
    modelValue?: any[];
    /** 列配置，定义了表格的结构和行为 */
    columns: EditableColumn[];
    /** 行数据的唯一标识字段，用于选中、编辑等场景，默认 'id' */
    rowKey?: string;
    /** 跨页保留勾选的简写，等价于 checkboxConfig.reserve = true（要求 rowKey 唯一且稳定） */
    crossPageSelection?: boolean;
    /** 复选框配置，透传 vxe checkbox-config（reserve / checkMethod / checkStrictly / range 等） */
    checkboxConfig?: CheckboxConfig;
    /** 单选框配置，透传 vxe radio-config */
    radioConfig?: RadioConfig;
    /**
     * 工具栏配置，透传 vxe toolbar-config（custom / size / slots 等）
     * 默认 undefined 不渲染工具栏；需要"自定义列"等工具栏按钮时由父组件按需传入
     * @example :toolbar-config="{ size: 'small', custom: true }"
     */
    toolbarConfig?: ToolbarConfig;
    /** 表头单元格配置 */
    headerCellConfig?: {
        height?: number;
    };
    /** 表格单元格配置 */
    cellConfig?: {
        height?: number;
    };
    /** 表尾单元格配置 */
    footerCellConfig?: {
        height?: number;
    };
    /**
     * 全局校验规则（兜底）
     * 适用于"所有表格都需要"的通用规则，避免在每个列的 editRules 里重复写。
     * 列级 `editRules` 优先级更高，同名字段会被列级覆盖。
     * key 为字段名，value 为该字段的规则数组。
     */
    editRules?: Record<string, VxeValidatorRule[]>;
    /** 加载状态（显示加载动画） */
    loading?: boolean;
    /** 是否只读（禁用所有编辑功能） */
    readonly?: boolean;
    /** 是否显示分页 */
    pagination?: boolean;
    /** 每页条数 */
    pageSize?: number;
    /** 当前页码 */
    currentPage?: number;
    /** 数据总条数 */
    total?: number;
    /** 每页条数选项列表 */
    pageSizes?: number[];
    /** 分页布局，支持：total, sizes, prev, pager, next, jumper */
    paginationLayouts?: string;
    /** 表格高度，支持数字（px）或字符串 */
    height?: string | number;
    /** 表格最小高度 */
    minHeight?: string | number;
    /** 表格最大高度 */
    maxHeight?: string | number;
    /** 是否显示边框 */
    border?: boolean;
    /** 是否显示斑马纹 */
    stripe?: boolean;
    /** 是否可调整列宽 */
    resizable?: boolean;
    /** 是否显示工具栏 */
    showToolbar?: boolean;
    /** 编辑触发方式：click（单击）| dblclick（双击）| manual（手动） */
    editTrigger?: "click" | "dblclick" | "manual";
    /** 编辑模式：row（行编辑）| cell（单元格编辑） */
    editMode?: "row" | "cell";
    /** 树形数据配置 */
    treeConfig?: {
        /** 子节点的字段名，默认 'children' */
        childrenField?: string;
        /** 是否有子节点的字段名，默认 'hasChildren' */
        hasChildrenField?: string;
        /** 是否默认展开所有节点 */
        expandAll?: boolean;
        /** 是否手风琴模式（同时只能展开一个节点） */
        accordion?: boolean;
        /** 是否将扁平数据转为树形（大数据量 + 虚拟滚动时必须为 true） */
        transform?: boolean;
        /** 扁平数据下的父节点字段名，默认 'parentId'（transform=true 时生效） */
        parentField?: string;
        /** 扁平数据下的节点 id 字段名，默认 'id'（transform=true 时生效） */
        rowField?: string;
    };
    // ===== 合计行 =====
    /** 是否显示合计行 */
    showFooter?: boolean;
    /**
     * 自定义合计方法
     * @param data 当前表格数据（数组）
     * @returns 二维数组，每个子数组代表一行合计行
     */
    footerMethod?: (params: { data: any[] }) => any[][];
    /** 合计行数据（直接传入，与 footerMethod 二选一，优先级更高） */
    footerData?: any[][];
    /** 合计行的数据源（用于前端分页场景，基于全量数据计算合计），不传则使用当前表格数据 */
    footerSourceData?: any[];
    /** 合计行样式（固定/浮动等） */
    footerRowConfig?: { className?: string; style?: any };

    /** 数据字典对象，用于将值映射为显示文本 */
    dictData?: Record<string, Array<{ label: string; value: any }>>;
    /** 是否启用虚拟滚动（大数据量性能优化） */
    virtualScroll?: boolean;
    /** 虚拟滚动阈值，超过该数量启用虚拟滚动，默认 100 */
    virtualThreshold?: number;

    // ===== 合并单元格 =====
    /** 合并单元格方法，透传给 vxe-grid 的 span-method */
    spanMethod?: (params: {
        row: any;
        rowIndex: number;
        column: any;
        columnIndex: number;
    }) => { rowspan: number; colspan: number } | void;
    /** 展开行配置 */
    expandConfig?: any;
}

/**
 * 组件 Emits 接口
 */
interface Emits {
    /** 更新表格数据（v-model:tableData） */
    (e: "update:modelValue", data: any[]): void;
    /** 更新当前页码 */
    (e: "update:currentPage", page: number): void;
    /** 更新每页条数 */
    (e: "update:pageSize", size: number): void;
    /** 分页变化事件，包含当前页码和每页条数 */
    (
        e: "pagination-change",
        params: { currentPage: number; pageSize: number },
    ): void;
    /** 选择变化事件，返回选中的行数据数组 */
    (e: "selection-change", selection: any[]): void;
    /** 复选框单行勾选变化（透传 vxe 原始参数） */
    (e: "checkbox-change", params: any): void;
    /** 表头全选变化（透传 vxe 原始参数） */
    (e: "checkbox-all", params: any): void;
    /** 数据变化事件，在单元格编辑完成且值发生变化时触发 */
    (
        e: "data-change",
        params: { row: any; field: string; newValue: any; oldValue: any },
    ): void;
    /** 刷新事件，点击刷新按钮时触发 */
    (e: "refresh"): void;
    /** 单元格点击事件 */
    (
        e: "cell-click",
        params: { row: any; column: EditableColumn; event: Event },
    ): void;
    /** 行点击事件 */
    (e: "row-click", params: { row: any; event: Event }): void;
}
const props = withDefaults(defineProps<Props>(), {
    modelValue: () => [],
    rowKey: "id",
    crossPageSelection: false,
    headerCellConfig: () => ({ height: 30 }),
    cellConfig: () => ({ height: 30 }),
    footerCellConfig: () => ({ height: 30 }),
    editRules: () => ({}),
    loading: false,
    pagination: false,
    pageSize: 20,
    currentPage: 1,
    total: 0,
    pageSizes: () => [10, 20, 50, 100],
    paginationLayouts: "total, sizes, prev, pager, next, jumper",
    showToolbar: false,
    height: undefined,
    minHeight: undefined,
    maxHeight: undefined,
    /**
   * 树形数据配置
   * {
   *    childrenField: 子节点的字段名，默认 'children'
   *    hasChildrenField: 是否有子节点的字段名，默认 'hasChildren'
   *    expandAll: 是否默认展开所有节点
   *    accordion: 是否手风琴模式（同时只能展开一个节点）
   *    transform: 是否将扁平数据转为树形（大数据量 + 虚拟滚动时必须为 true）
   *    parentField: 扁平数据下的父节点字段名，默认 'parentId'（transform=true 时生效）
   *    rowField: 扁平数据下的节点 id 字段名，默认 'id'（transform=true 时生效）
   * }
   */
    treeConfig: () => undefined,
    resizable: true,
    dictData: () => ({}),
    editTrigger: "click",
    editMode: "cell",
    border: true,
    stripe: false,
    readonly: false,
    virtualScroll: false,
    virtualThreshold: 100,
    showFooter: false,
    footerMethod: undefined,
    footerData: () => [],
    footerSourceData: undefined,
    footerRowConfig: () => ({}),
});

const emit = defineEmits<Emits>();

/** vxe-grid 实例引用 */
const gridRef = ref<VxeGridInstance>();
/** 表格容器引用（用于高度计算） */
const tableWrapperRef = ref<HTMLElement>();
/** 选中的行数据 */
const selectedRows = ref<any[]>([]);

/**
 * 实际数据源
 */
const actualData = computed(() => {
    return props.modelValue;
});

/**
 * 内部数据副本
 */
const internalData = ref<any[]>([]);

/**
 * 监听外部数据变化，同步到内部数据
 */
watch(
    () => actualData.value,
    (newData) => {
        // 引用相同 → 编辑回写场景，跳过
        if (newData === internalData.value) return;

        // 内容相同（浅比较）→ 也跳过，避免无意义重载
        if (
            Array.isArray(newData) &&
            newData.length === internalData.value.length &&
            newData.every((r, i) => r === internalData.value[i])
        ) {
            return;
        }

        // 把新数据直接赋给 internalData；内部始终与 props.modelValue 保持同一引用。
        internalData.value = Array.isArray(newData) ? newData : [];
    },
    { immediate: true, deep: false },
);

/**
 * 合计行刷新：合并同一轮内的多次数据变化，避免重复计算
 */
let footerUpdatePending = false;
const scheduleFooterUpdate = () => {
    if (!props.showFooter || footerUpdatePending) return;
    footerUpdatePending = true;
    nextTick(() => {
        footerUpdatePending = false;
        gridRef.value?.updateFooter?.();
    });
};

// 切换为只读时关闭进行中的编辑，避免编辑器残留
watch(
    () => props.readonly,
    (readonly) => {
        if (readonly) (gridRef.value as any)?.clearEdit?.();
    },
    { flush: "post" },
);

/**
 * 仅开启合计时创建深度监听：父组件程序化改写行字段（如按比例分摊应付）也能刷新合计。
 * 未开启合计的表格不创建该监听，避免深度遍历开销。
 */
let stopFooterDeepWatch: (() => void) | undefined;
watch(
    () => props.showFooter,
    (enabled) => {
        stopFooterDeepWatch?.();
        stopFooterDeepWatch = undefined;
        if (!enabled) return;
        stopFooterDeepWatch = watch(
            () => internalData.value,
            scheduleFooterUpdate,
            { deep: true, flush: "post" },
        );
    },
    { immediate: true },
);

/**
 * 复选框配置：crossPageSelection 只是 reserve 的简写，
 * 其他 vxe 选项全部由 checkboxConfig 透传，不再逐个开 prop。
 * 未配置时原样返回（undefined），保持与组件新增该属性前完全一致，
 * 也避免每次父级渲染都生成新对象触发 vxe 重算。
 */
const computedCheckboxConfig = computed<CheckboxConfig | undefined>(() => {
    if (!props.crossPageSelection) return props.checkboxConfig;
    return { ...props.checkboxConfig, reserve: true };
});

/**
 * 是否启用跨页保留：以最终配置为准，
 * 避免「父组件直接传 reserve: true」与简写开关不一致导致勾选聚合漏掉其他页
 */
const isCrossPageSelection = computed(() => !!computedCheckboxConfig.value?.reserve);

/**
 * 行配置
 */
const rowConfig = computed(() => ({
    keyField: props.rowKey,
    isHover: true,
    isCurrent: true,
}));

/**
 * 树形数据配置
 *
 * 重要：
 * - 当启用虚拟滚动（virtual-y）时，vxe-table 要求数据必须是「扁平 + parentField」，
 *   并通过 tree-config.transform=true 让 vxe 自己构建树形关系。
 * - 因此无论是否开启虚拟滚动，只要外部传入了 transform 相关配置，都走 transform 模式。
 */
const treeConfig = computed(() => {
    const cfg = props.treeConfig;
    // 未传入 treeConfig → 非树形数据，不传配置
    if (!cfg) return undefined;
    // 扁平结构转树 + 虚拟滚动
    if (props.virtualScroll && cfg.transform) {
        return {
            transform: cfg.transform, // 必传true
            parentField: cfg.parentField || "parentId",
            rowField: cfg.rowField || "id",
            childrenField: cfg.childrenField || "children",
            hasChildrenField: cfg.hasChildrenField || "hasChildren",
            expandAll: cfg.expandAll || false,
            accordion: cfg.accordion || false,
        };
    }

    // 嵌套树形数据
    // 注意：vxe 要求虚拟滚动时必须是 transform 模式，所以这里如果同时开启会报错
    // 需要给用户警告或者强制 transform
    if (props.virtualScroll) {
        console.warn(
            "[editable-table-vxe] 树形数据 + 虚拟滚动必须使用 transform=true，" +
            "当前 transform=false，已自动忽略 tree-config。建议改为扁平数据 + transform 模式。",
        );
        return undefined;
    }

    // 嵌套树形数据（无虚拟滚动）
    return {
        childrenField: cfg.childrenField || "children",
        hasChildrenField: cfg.hasChildrenField || "hasChildren",
        expandAll: cfg.expandAll || false,
        accordion: cfg.accordion || false,
    };
});

/**
 * 列配置
 */
const columnConfig = computed(() => ({
    resizable: props.resizable,
}));

/**
 * 聚合校验规则：全局 editRules + 列级 editRules
 * - 列级优先级更高，会覆盖同名字段的全局规则
 */
const computedEditRules: any = computed<Record<string, VxeValidatorRule[]>>(
    () => {
        const merged: Record<string, VxeValidatorRule[]> = { ...props.editRules };

        // 递归遍历列配置，把列级 editRules 挂到对应字段上
        const walk = (cols: EditableColumn[]) => {
            for (const c of cols) {
                // 只处理"有字段名 + 有规则 + 规则为非空数组"的列
                if (c.prop && Array.isArray(c.editRules) && c.editRules.length > 0) {
                    merged[c.prop] = c.editRules; // 列级覆盖全局
                }
                if (c.children?.length) walk(c.children);
            }
        };
        walk(props.columns);

        return merged;
    },
);
/** 统一解析 disabled：布尔直接用，函数用 row 求值 */
const resolveDisabled = (col: EditableColumn | undefined, row: any): boolean => {
    if (!col) return false;
    if (typeof col.disabled === "function") return !!col.disabled(row);
    return col.disabled === true;
};

/** 统一解析禁用提示文案 */
const resolveDisabledTip = (col: EditableColumn | undefined, row: any): string | null | undefined => {
    if (!col || !col.disabledTip) return null;
    return typeof col.disabledTip === "function" ? col.disabledTip(row) : col.disabledTip;
};

/**
 * 单元格禁用态样式类：
 * 对于「可编辑列但因为 disabled 被锁定」的单元格，返回 vxetable-cell-locked，
 */
const cellClassName = ({ row, column }: any): string => {
    const col = findColumnByField(props.columns, column.field);
    if (col && col.editable !== false && !props.readonly && resolveDisabled(col, row)) {
        return "vxetable-cell-locked";
    }
    return "";
};
/**
 * 是否存在需要禁用态样式的列。
 * 没有 disabled 配置时不挂 cellClassName，省掉每个单元格一次回调。
 */
const hasDisabledColumn = computed(() => {
    const walk = (cols: EditableColumn[]): boolean =>
        cols.some(
            (c) =>
                typeof c.disabled === "function" ||
                c.disabled === true ||
                (!!c.children?.length && walk(c.children)),
        );
    return walk(props.columns);
});
/**
 * 编辑配置
 */
const editConfig: any = computed(() => {
    if (props.readonly) {
        return { trigger: "manual", mode: props.editMode, showStatus: false };
    }
    return {
        trigger: props.editTrigger,
        enabled: true,
        showIcon: true,
        mode: props.editMode,
        showStatus: false,
        autoClear: true,
        showAsterisk: true,
        // 动态校验是否可编辑：由列配置的 disabled 决定
        beforeEditMethod: ({ row, column }: any) => {
            // 找到该列在原始 columns 里的配置
            const col = findColumnByField(props.columns, column.field);
            if (!col) return true;

            // 列级开关：editable === false 不允许编辑
            if (col.editable === false) return false;

            // 动态 disabled：函数调用，布尔直接用
            if (resolveDisabled(col, row)) {
                // 点击 disabledTip 弹窗
                const tip = resolveDisabledTip(col, row);
                if (tip) ElMessage.warning(tip);
                if (!tip) ElMessage.warning("当前单元格不可编辑");
                return false;
            }

            // 动态选项（getOptions / 函数式 options）：vxe 的下拉编辑器只读列级的静态数组，
            // 因此在激活编辑前，把当前行的选项写进该列的 editRender，编辑器随后的渲染即可读到。
            // cell 模式下同一时刻只有一个编辑器，写入即被消费；若改用 row 模式，同列多行会共用最后一次写入的选项。
            if (col.editType === "select" && !Array.isArray(col.options) && column.editRender) {
                column.editRender.options = getOptionCache(col, row).list;
            }

            // 默认允许
            return true;
        },
    };
});

/**
 * Tooltip 配置
 */
const tooltipConfig: any = computed(() => ({
    theme: "dark", // 主题颜色，dark/light
    enterable: false,
    showAll: true,
    contentMethod: ({ row, column }: any) => {
        // 悬停禁用单元格时，提前说明"为什么不能编辑"。
        // const col = findColumnByField(props.columns, column.field);
        // if (col && resolveDisabled(col, row)) {
        //     return resolveDisabledTip(col, row) || "当前单元格不可编辑";
        // }
        return undefined;
    },
}));

/**
 * 虚拟滚动配置
 */
const scrollYConfig = computed(() => {
    if (!props.virtualScroll) return undefined;
    return {
        enabled: true, // 启用虚拟滚动
        gt: props.virtualThreshold || 100, // 触发虚拟滚动的阈值
    };
});
/**
 * 是否为自适应高度模式：
 * 未显式传入 height、但传了 minHeight / maxHeight 时，
 * 表格高度随数据量变化，封顶 maxHeight、保底 minHeight
 */
const isAutoHeight = computed(() => {
    return !props.height && !!(props.maxHeight || props.minHeight);
});
/**
 * 表格高度
 * - 显式传入 height：固定高度（优先）
 * - 只传 minHeight / maxHeight：返回 undefined（不传 height），
 *   由 vxe-table 按内容自适应高度，封顶 maxHeight、保底 minHeight。
 *   注意：vxe-table 的 height="auto" 是"跟随父容器高度"，
 *   不能用于此场景，否则表格会被压成父容器高度
 * - 都不传：100%，撑满父容器
 */
const computedHeight = computed(() => {
    if (props.height) return props.height;
    if (isAutoHeight.value) return undefined;
    return "100%"; // 默认高度为 100%
});

/**
 * 基础 Grid 配置
 */
const gridOptions = computed<VxeGridProps>(() => ({
    border: props.border,
    // 禁用（被 locked）的单元格加样式类，做"点击前可见"的视觉提示
    cellClassName: hasDisabledColumn.value ? (cellClassName as any) : undefined,
    stripe: props.stripe,
    showOverflow: true, // 全局开启内容溢出显示 tooltip
    showHeaderOverflow: true, // 全局开启表头内容溢出显示 tooltip
    keepSource: false,
    // 工具栏配置：默认 undefined 不显示，由父组件按需传入（透传 vxe toolbar-config）
    toolbarConfig: props.toolbarConfig,
    // 合计行配置
    showFooter: props.showFooter,
    footerData:
        props.footerData && props.footerData.length > 0
            ? props.footerData
            : undefined,
    footerMethod:
        props.footerData && props.footerData.length > 0
            ? undefined
            : props.footerMethod || defaultFooterMethod,
    // 合并默认合计行样式，外部可覆盖
    footerRowConfig: props.footerRowConfig,
    // 把合并方法传给 vxe-grid
    spanMethod: props.spanMethod as any,
    // 展开行配置
    expandConfig: props.expandConfig,
}));

/**
 * 创建带提示图标的表头渲染函数
 * @param title 表头标题
 * @param tipConfig 提示配置
 * @returns VNode 渲染函数
 */
const createHeaderWithTip = (title: string, tipConfig: HeaderTipConfig, showEditIcon = false, showRequired = false) => {
    // 使用 h 函数创建自定义表头
    return () => {
        // 获取图标组件（默认 QuestionFilled）
        const iconName = tipConfig.icon || "QuestionFilled";
        const Icon = resolveComponent(iconName);

        // 获取 Tooltip 组件
        const Tooltip = resolveComponent("el-tooltip");

        const children: any[] = [];
        // 必填图标
        if (showRequired) {
            children.push(
                h("span", {
                    class: "header-required-icon",
                    style: {
                        width: "6px",
                        height: "15px",
                        color: "#f56c6c"
                    },
                }, "*"),
            );
        }
        // 可编辑铅笔图标（手动补回，替代被覆盖的 vxe 原生图标）
        if (showEditIcon) {
            children.push(
                h(Edit, {
                    class: "header-edit-icon",
                    style: {
                        width: "16px",
                        height: "16px",
                        flexShrink: 0,
                    },
                }),
            );
        }
        // 标题
        children.push(h("span", { class: "header-label" }, title));
        // 提示图标（使用 el-tooltip 包裹）
        children.push(
            h(
                Tooltip,
                {
                    content: tipConfig.content,
                    placement: tipConfig.placement || "top",
                    effect: "dark",
                    popperStyle: {
                        maxWidth: tipConfig.width || "300px",
                        wordBreak: "break-word",
                    },
                },
                {
                    default: () =>
                        h(
                            "span",
                            {
                                class: "header-tip-icon",
                                style: {
                                    display: "inline-flex",
                                    alignItems: "center",
                                    cursor: "help",
                                    color: "#909399",
                                    fontSize: "14px",
                                    flexShrink: 0,
                                },
                            },
                            [
                                h(Icon, {
                                    style: { width: "14px", height: "14px" },
                                }),
                            ],
                        ),
                },
            ),
        );

        // 返回包含标题和图标的 VNode
        return h(
            "div",
            {
                class: "header-with-tip",
                style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                    // marginTop: "5px",
                },
            },
            children,
        );
    };
};

/**
 * 级联编辑选项缓存：给选项节点补充 disabled（普通枚举 disabled === true 或数据字典 isEnabled === false 均视为禁用）
 * 以原始选项数组引用为 key，数据源不变时复用同一份映射结果
 */
const cascaderEditOptionsCache = new WeakMap<object, { childrenField: string; list: any[] }>();
const getCascaderEditOptions = (options: any[], childrenField: string): any[] => {
    const cached = cascaderEditOptionsCache.get(options);
    if (cached && cached.childrenField === childrenField) return cached.list;
    const mapNodes = (nodes: any[]): any[] =>
        nodes.map((opt) => {
            const children = opt[childrenField];
            return {
                ...opt,
                disabled: opt.disabled === true || opt.isEnabled === false,
                ...(Array.isArray(children)
                    ? { [childrenField]: mapNodes(children) }
                    : {}),
            };
        });
    const list = mapNodes(options);
    cascaderEditOptionsCache.set(options, { childrenField, list });
    return list;
};

/**
 * 获取编辑渲染配置
 * @param col 列配置
 * @returns vxe-table 的 editRender 配置对象
 */
const getEditRender = (col: EditableColumn): any => {
    const commonProps = {
        size: "small",
        placeholder: col.placeholder || "",
        disabled: false,
        clearable: true,
    };

    switch (col.editType) {
        case "select": {
            return {
                name: "ElSelect",
                options: getOptionCache(col).list,
                props: {
                    ...commonProps,
                    collapseTags: true,
                    collapseTagsTooltip: true,
                    multiple: col.multiple ?? false,
                    filterable: col.filterable ?? true,
                },
            };
        }

        case "number": {
            // 使用专门的数字输入组件，而非 VxeInput type="number"
            return {
                name: "VxeNumberInput",
                props: {
                    ...commonProps,
                    step: col.step ? col.step : 1, // 数字间隔
                    type: col.numberType || "float",
                    digits: col.digits ?? 2, // 控制小数位数,仅当 type='float' 时生效
                    min: col.min,
                    max: col.max,
                    controlConfig: {
                        enabled: false,
                    },
                },
            };
        }

        case "date": {
            return {
                name: "ElDatePicker",
                props: {
                    ...commonProps,
                    type: "date",
                    format: "YYYY-MM-DD",
                    valueFormat: "YYYY-MM-DD",
                    disabledDate: col.disabledDate || undefined,
                },
            };
        }

        case "datetime": {
            return {
                name: "ElDatePicker",
                props: {
                    ...commonProps,
                    type: "datetime",
                    format: "YYYY-MM-DD HH:mm:ss",
                    valueFormat: "YYYY-MM-DD HH:mm:ss",
                    disabledDate: col.disabledDate || undefined,
                },
            };
        }

        case "year": {
            return {
                name: "ElDatePicker",
                props: {
                    ...commonProps,
                    type: "year",
                    format: "YYYY",
                    valueFormat: "YYYY",
                    disabledDate: col.disabledDate || undefined,
                },
            };
        }

        case "month": {
            return {
                name: "ElDatePicker",
                props: {
                    ...commonProps,
                    type: "month",
                    format: "YYYY-MM",
                    valueFormat: "YYYY-MM",
                    disabledDate: col.disabledDate || undefined,
                },
            };
        }

        case "cascader": {
            const rawOptions = Array.isArray(col.options) ? col.options : [];
            const labelField = col.cascaderProps?.labelField || "label";
            const valueField = col.cascaderProps?.valueField || "value";
            const childrenField = col.cascaderProps?.childrenField || "children";
            return {
                name: "ElCascader",
                props: {
                    ...commonProps,
                    // 数据字典树用 isEnabled 标识启用状态，el-cascader 识别的是 disabled，这里统一补齐
                    options: getCascaderEditOptions(rawOptions, childrenField),
                    filterable: true,
                    showAllLevels: false, // 是否显示完整路径
                    collapseTags: true, // 多选时是否折叠tag
                    collapseTagsTooltip: true, // 多选时折叠tag是否显示tooltip
                    props: {
                        value: valueField,
                        label: labelField,
                        children: childrenField,
                        multiple: col.cascaderProps?.multiple ?? false, // 是否多选
                        checkStrictly: false, // 父子不互相关联
                        emitPath: (col.cascaderProps as any)?.emitPath ?? false, // 不返回整个路径，只返回叶子节点值
                    },
                },
                events: {
                    change: (params) => {
                        const { $table } = params;
                        $table?.updateStatus?.(params);
                    },
                },
            };
        }

        case "input":
        default: {
            return {
                name: "VxeInput",
                props: {
                    ...commonProps,
                    type: "text",
                },
            };
        }
    }
};

/**
 * 取列选项的原始数组
 * - 静态：`options: []`
 * - 动态：`getOptions(row)` / `options: (row) => []`（必须传 row）
 */
const getOptionSource = (col: EditableColumn, row?: any): any[] => {
    if (Array.isArray(col.options)) return col.options;
    const dynamic =
        col.getOptions ?? (typeof col.options === "function" ? col.options : null);
    return (row && dynamic ? dynamic(row) : []) || [];
};

/**
 * 选项缓存：{ list: [{label, value}], labels: 值 → 文本 }
 * 以"选项源数组引用"为 key —— 静态列只构建一次；动态列按行各自的数组各一份，
 * 数组被替换（如重新拉取楼栋）时自动失效，且不残留内存。
 */
const optionCache = new WeakMap<object, { list: any[]; labels: Map<string, any> }>();
const getOptionCache = (col: EditableColumn, row?: any) => {
    const source = getOptionSource(col, row);
    let cache = optionCache.get(source);
    if (!cache) {
        const labelField = col.optionLabelField || "label";
        const valueField = col.optionValueField || "value";
        const list = source.map((opt) => ({
            label: opt[labelField] || opt,
            value: opt[valueField] !== undefined ? opt[valueField] : opt,
            // 兼容普通枚举的 disabled 与数据字典的 isEnabled === false（禁用项置灰不可选）
            disabled: opt.disabled === true || opt.isEnabled === false,
        }));
        const labels = new Map<string, any>();
        list.forEach((o) => {
            if (!labels.has(String(o.value))) labels.set(String(o.value), o.label);
        });
        cache = { list, labels };
        optionCache.set(source, cache);
    }
    return cache;
};
// 级联选项 value → label 缓存
const cascaderLabelMapCache = new WeakMap<object, Map<any, string>>();
// 递归构建 Map
const buildCascaderLabelMap = (
    options: any[],
    valueField: string,
    labelField: string,
    childrenField: string,
    map = new Map<any, string>(),
): Map<any, string> => {
    for (const opt of options) {
        // 同一 value 只存一次（后面的不覆盖前面的，保持首次出现）
        if (!map.has(opt[valueField])) {
            map.set(opt[valueField], opt[labelField]);
        }
        const children = opt[childrenField];
        if (Array.isArray(children) && children.length) {
            buildCascaderLabelMap(
                children,
                valueField,
                labelField,
                childrenField,
                map,
            );
        }
    }
    return map;
};
// 获取 Map
const getCascaderLabelMap = (
    options: any[],
    valueField: string,
    labelField: string,
    childrenField: string,
): Map<any, string> => {
    const cached = cascaderLabelMapCache.get(options);
    if (cached) return cached;
    const map = buildCascaderLabelMap(
        options,
        valueField,
        labelField,
        childrenField,
    );
    cascaderLabelMapCache.set(options, map);
    return map;
};
/**
 * 转换列配置为 vxe-table 格式
 * @param col 自定义列配置
 * @returns vxe-table 列配置对象
 */
const convertColumn = (col: EditableColumn): any => {
    // ===== 特殊列类型 =====
    //   展开列
    if (col.type === "expand") {
        return {
            type: "expand",
            width: col.width || 50,
            align: col.align || "center",
            fixed: col.fixed,
            slots: col.slots || { content: "expandContent" },
        };
    }
    if (col.type === "checkbox") {
        return {
            type: "checkbox",
            width: col.width || 50,
            align: col.align || "center",
            fixed: col.fixed,
        };
    }
    if (col.type === "index") {
        return {
            type: "seq",
            width: col.width || 60,
            align: col.align || "center",
            fixed: col.fixed,
            title: col.label || "序号",
        };
    }
    if (col.type === "radio") {
        return {
            type: "radio",
            width: col.width || 50,
            align: col.align || "center",
            fixed: col.fixed,
        };
    }

    const baseCol: any = {
        field: col.prop,
        title: col.label,
        width: col.width,
        minWidth: col.minWidth,
        align: col.align || "center",
        sortable: col.sortable || false,
        fixed: col.fixed,
        showOverflow: col.showOverflow !== false,
        slots: { ...(col.slots || {}) },
        resizable: true,
        treeNode: col.treeNode || false,
    };

    // ===== 递归处理子列（多级表头） =====
    if (col.children && col.children.length > 0) {
        baseCol.children = col.children.map((c) => convertColumn(c));
        return baseCol;
    }

    // 如果配置了 headerTip，使用自定义表头渲染
    if (col.headerTip && col.label) {
        // 如果用户已经自定义了 slots.header，则不覆盖
        if (!baseCol.slots.header) {
            // 非只读 + 列未显式关闭编辑
            const showEditIcon = !props.readonly && col.editable !== false;
            // 非只读 + 列显示设置了必填校验
            const required = col.editRules?.some((r) => r.required);
            const showRequired = !props.readonly && required;
            baseCol.slots.header = createHeaderWithTip(col.label, col.headerTip, showEditIcon, showRequired);
        }
    }

    // 只有 editable !== false 且未禁用时才启用编辑
    if (col.editable !== false && !props.readonly) {
        baseCol.editRender = getEditRender(col);
    }

    // 当配置了 dict 且 dictData 中存在对应字典时，自动进行值到文本的映射
    if (col.dict && props.dictData[col.dict]) {
        const dictOptions = props.dictData[col.dict] || [];
        const labelField = col.optionLabelField || "label";
        const valueField = col.optionValueField || "value";
        baseCol.formatter = (params: any) => {
            const item = dictOptions.find(
                (d: any) => d[valueField] === params.cellValue,
            );
            return item ? item[labelField] : params.cellValue;
        };
        // 如果可编辑，将字典选项同步到编辑组件
        if (baseCol.editRender) {
            baseCol.editRender.options = dictOptions.map((d: any) => ({
                label: d[labelField],
                value: d[valueField],
                // 数据字典禁用项：置灰不可选
                disabled: d.disabled === true || d.isEnabled === false,
            }));
        }
    }

    //  ===== cascader 值 → label 自动映射（预构建 Map）=====
    if (
        col.editType === "cascader" &&
        Array.isArray(col.options) && // 只处理静态数组，函数式 options 无法缓存
        !col.formatter // 用户自定义 formatter 优先，不覆盖
    ) {
        const valueField = col.cascaderProps?.valueField || "value";
        const labelField = col.cascaderProps?.labelField || "label";
        const childrenField = col.cascaderProps?.childrenField || "children";
        // 默认 false（单值），只有显式传 true 才走数组分支
        const emitPath = (col.cascaderProps as any)?.emitPath === true;
        const isMultiple = col.cascaderProps?.multiple === true; // 多选时，值是数组，需要特殊处理

        const options = col.options as any[];

        baseCol.formatter = (params: any) => {
            const raw = params.cellValue;
            // 惰性获取 Map：第一次渲染时构建，之后全部命中缓存
            const labelMap = getCascaderLabelMap(
                options,
                valueField,
                labelField,
                childrenField,
            );
            // 多选：值是数组，逐个映射后拼接
            if (isMultiple) {
                if (!Array.isArray(raw) || raw.length === 0) return "";
                if (emitPath) {
                    // raw 是二维数组，每条路径取最后一级
                    return raw
                        .map((path) => {
                            if (!Array.isArray(path) || path.length === 0) return "";
                            return labelMap.get(path[path.length - 1]) ?? "";
                        })
                        .filter(Boolean)
                        .join("、");
                }
                // 一维数组：直接映射
                return raw.map((v: any) => labelMap.get(v) ?? v).join("、");
            }
            if (emitPath) {
                // 值是路径数组，只显示最后一级
                if (!Array.isArray(raw) || raw.length === 0) return "";
                return labelMap.get(raw[raw.length - 1]) ?? "";
            }
            // 值是单值
            if (raw === null || raw === undefined || raw === "") return "";
            return labelMap.get(raw) ?? "";
        };
    }

    // ===== select 值 → label 自动映射（只读态显示用，静态/动态选项统一走这里）=====
    // 编辑态由 ElSelect 编辑器接管显示 label，formatter 不影响编辑器内的数据（始终存 value）
    if (
        col.editType === "select" &&
        !col.formatter && // 用户自定义 formatter 优先
        !baseCol.formatter // 已由 dict 映射时不覆盖
    ) {
        baseCol.formatter = (params: any) => {
            const raw = params.cellValue;
            if (raw === null || raw === undefined || raw === "") return ""; // 0 是合法枚举值
            // 动态选项按行取，静态选项命中同一份缓存
            const { labels } = getOptionCache(col, params.row);
            const toLabel = (v: any) => labels.get(String(v)) ?? v;
            // 多选：逐项映射后拼接
            if (col.multiple && Array.isArray(raw)) {
                return raw.map(toLabel).filter((v) => v !== "" && v != null).join("、");
            }
            return toLabel(raw);
        };
    }

    // ===== 自定义格式化 =====
    if (col.formatter) {
        baseCol.formatter = (params: any) =>
            col.formatter!(params.cellValue, params.row);
    }

    // 添加点击样式：仅当单元格有内容时才加类，避免空单元格也出现下划线与手型光标
    if (col.clickable) {
        baseCol.className = (params: any) => {
            if (!col.prop) return "clickable-cell";
            const raw = (params.row || {})[col.prop];
            const text = typeof col.formatter === "function" ? col.formatter(raw, params.row) : raw;
            return text === null || text === undefined || text === "" ? "" : "clickable-cell";
        };
    }

    return baseCol;
};

/**
 * 计算列配置
 */
const computedColumns = computed(() => {
    const cols = props.columns.map((col) => convertColumn(col));
    return cols;
});


/**
 * 递归获取所有叶子列（用于合计计算）
 */
const leafColumnsCache = new WeakMap<EditableColumn[], EditableColumn[]>();
const getAllLeafColumns = (cols: EditableColumn[]): EditableColumn[] => {
    const cached = leafColumnsCache.get(cols);
    if (cached) return cached;
    let leaves: EditableColumn[] = [];
    cols.forEach((col) => {
        if (col.children?.length) {
            leaves = leaves.concat(getAllLeafColumns(col.children));
        } else {
            leaves.push(col);
        }
    });
    leafColumnsCache.set(cols, leaves);
    return leaves;
};

/**
 * 默认合计方法
 *
 * 仅对配置了 `showSummary: true` 的叶子列求和，并按 `decimalPlaces` 格式化。
 * 如需 avg / count / 自定义算法，请通过组件的 `footerMethod` 接管。
 *
 * 注意：合计行仅对叶子列（没有 children 的列）生效，多级表头会自动展平。
 */
const defaultFooterMethod = ({ data }: { data: any[] }) => {
    // ✅ 优先使用外部传入的全量数据源（适配前端分页），未传则用当前页数据
    const calcData = props.footerSourceData ?? data;

    const leafColumns = getAllLeafColumns(props.columns);

    // 找到第一个可作为合计标签的列
    const labelColumnIndex = leafColumns.findIndex(
        (col) => col.type && ["checkbox", "index", "radio", "expand"].includes(col.type || ""),
    );

    // 按列顺序生成合计值
    const sumRow = leafColumns.map((col, index) => {
        // 如果是第一个标签列，显示“合计”
        if (index === labelColumnIndex) {
            return "合计";
        }

        // 未开启合计的列留空
        if (!col.showSummary) return "";

        // 单次遍历累加，避免每列 map + filter 产生中间数组
        let sum = new BigNumber(0);
        for (const row of calcData) {
            const bn = toBig(row[col.prop] ?? 0);
            if (!bn.isFinite() || bn.isNaN()) continue;
            sum = sum.plus(bn);
        }

        // 统一格式化：千分位 + decimalPlaces（默认 2 位）
        return formatThousandWithPlaces(sum.toNumber(), col.decimalPlaces || 2);
    });

    return [sumRow]; // 返回二维数组，支持多行合计
};


// 编辑快照：以行对象为 key 的 WeakMap，避免污染业务数据、避免多实例共享同一快照
const editSnapshotMap = new WeakMap<any, Record<string, any>>();
/**
 * 空值归一化：null / undefined → ''，避免同一"空"值因类型不同被判为变更
 */
const normalizeEmpty = (v: any) => (v === null || v === undefined ? "" : v);

/**
 * 下拉 / 级联编辑器进入编辑后自动展开面板
 * 背景：filterable 的 el-select 聚焦不会展开、el-cascader 聚焦也不展开，
 * 导致用户第一次点击只是进入编辑态，还要再点一次才能看到选项。
 * 这里在编辑器渲染完成后补一次点击，让首次点击即可展开。
 */
const autoOpenEditorPicker = (row: any, column: any) => {
    const col = findColumnByField(props.columns, column.field);
    if (!col || (col.editType !== "select" && col.editType !== "cascader")) return;
    if (col.editable === false || resolveDisabled(col, row)) return;
    nextTick(() => {
        // 再等一帧，确保编辑器已完成挂载
        requestAnimationFrame(() => {
            const cell = (gridRef.value as any)?.getCellElement?.(row, column) as HTMLElement | null;
            if (!cell) return;
            const trigger = cell.querySelector(
                ".el-select__wrapper, .el-cascader, .el-input__wrapper",
            ) as HTMLElement | null;
            if (!trigger) return;
            // 已展开时不重复触发，避免"刚展开又被点关"
            const expanded =
                trigger.getAttribute("aria-expanded") === "true" ||
                !!trigger.querySelector('input[aria-expanded="true"]');
            if (expanded) return;
            // 模拟一次鼠标点击，触发展开（不改变已有焦点）
            trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
            trigger.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
            trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        });
    });
};

/**
 * 单元格进入编辑状态：记录旧值
 */
const handleEditActived = ({ row, column }: any) => {
    if (!column?.field) return;
    const value = row[column.field];

    // 惰性创建快照对象（WeakMap 隔离到当前表格实例）
    let snapshot = editSnapshotMap.get(row);
    if (!snapshot) {
        snapshot = Object.create(null);
        editSnapshotMap.set(row, snapshot);
    }

    snapshot[column.field] =
        value !== null && typeof value === "object"
            ? JSON.parse(JSON.stringify(value))
            : value;

    // 下拉 / 级联：进入编辑后自动展开，避免需要点击两次
    autoOpenEditorPicker(row, column);
};

/**
 * 编辑关闭事件处理
 * @param params 事件参数，包含行、列、新值、旧值等
 */
const handleEditClosed = (params: any) => {
    const { row, rowIndex, column, columnIndex, $event } = params; // 获取单元格的值
    if (!column?.field) return;

    const field = column.field;
    const snapshot = editSnapshotMap.get(row);
    const oldValue = snapshot ? snapshot[field] : undefined;

    // 清掉当前字段的快照；没有待处理字段时整块释放
    if (snapshot) {
        delete snapshot[field];
        if (Object.keys(snapshot).length === 0) {
            editSnapshotMap.delete(row);
        }
    }

    const newValue = row[field];
    // 如果新旧值相等，则不触发更新（避免不必要的更新）
    // 深度比较（对象类型需要）
    const isEqual =
        normalizeEmpty(newValue) === normalizeEmpty(oldValue) ||
        (newValue !== null &&
            oldValue !== null &&
            typeof newValue === "object" &&
            typeof oldValue === "object" &&
            JSON.stringify(newValue) === JSON.stringify(oldValue));

    // 当值发生变化时才触发更新
    if (!isEqual) {
        // 更新数据
        emit("update:modelValue", internalData.value);

        // data-change 事件
        emit("data-change", { row, field, newValue, oldValue });

        // 合计行刷新
        scheduleFooterUpdate();
    }
};

/**
 * 同步勾选结果：跨页模式下合并「当前页已勾选」与「其他页保留勾选」
 */
const syncSelection = () => {
    const grid = gridRef.value;
    if (!grid) {
        selectedRows.value = [];
        return;
    }
    const current = grid.getCheckboxRecords?.() || [];
    const reserves = isCrossPageSelection.value
        ? grid.getCheckboxReserveRecords?.() || []
        : [];
    selectedRows.value = [...current, ...reserves];
    emit("selection-change", selectedRows.value);
};

/**
 * 复选框选择变化
 */
const handleCheckboxChange = (params: any) => {
    syncSelection();
    emit("checkbox-change", params);
};

/**
 * 全选变化（仅作用于当前页）
 */
const handleCheckboxAll = (params: any) => {
    syncSelection();
    emit("checkbox-all", params);
};

/**
 * 单选框选择变化
 */
const handleRadioChange = (_params: any) => {
    const record = gridRef.value?.getRadioRecord?.() || null;
    selectedRows.value = record ? [record] : [];
    emit("selection-change", selectedRows.value);
};

// 以 columns 数组引用为 key，缓存「字段名 → 列配置」的索引
const fieldIndexCache = new WeakMap<
    EditableColumn[],
    Map<string, EditableColumn>
>();
/**
 * 获取所有叶子节点列
 * （支持多级表头）
 */
const getFieldIndex = (
    columns: EditableColumn[],
): Map<string, EditableColumn> => {
    const cached = fieldIndexCache.get(columns);
    if (cached) return cached;
    const map = new Map<string, EditableColumn>();
    const walk = (cols: EditableColumn[]) => {
        for (const c of cols) {
            if (c.prop) map.set(c.prop, c);
            if (c.children?.length) walk(c.children);
        }
    };
    walk(columns);
    fieldIndexCache.set(columns, map);
    return map;
};
const findColumnByField = (
    columns: EditableColumn[],
    field: string,
): EditableColumn | undefined => {
    return getFieldIndex(columns).get(field);
};

/**
 * 单元格点击事件
 */
const handleCellClick = (params: any) => {
    // 根据点击列的 field 匹配原始列配置
    const field = params.column.field;
    let col: EditableColumn | undefined;
    if (field) {
        col = findColumnByField(props.columns, field);
        if (col?.clickable && typeof col.onClick === 'function') {
            col.onClick(params.row, col);
        }
    }
    emit("cell-click", {
        row: params.row,
        column: col || params.column, // ✅ 优先传递原始列，找不到时兜底
        event: params.$event,
    });
    // 触发行点击事件
    emit("row-click", {
        row: params.row,
        event: params.$event,
    });
};

/**
 * 分页变化事件
 */
const handlePageSizeChange = (val: number): void => {
    emit("update:pageSize", val);
    emit("pagination-change", { pageSize: val, currentPage: props.currentPage });
};

const handleCurrentChange = (val: number): void => {
    emit("update:currentPage", val);
    emit("pagination-change", { pageSize: props.pageSize, currentPage: val });
};

/**
 * 刷新按钮点击
 */
const handleRefresh = () => {
    emit("refresh");
};

/**
 * 清空选中
 */
const clearSelection = () => {
    gridRef.value?.clearCheckboxRow();
    gridRef.value?.clearCheckboxReserve(); // 跨页保留的勾选记录
    gridRef.value?.clearRadioRow?.();
    selectedRows.value = [];
    emit("selection-change", selectedRows.value);
};
/**
 * 校验表格（全量校验）
 * @param full true = 校验全部行；false = 只校验有修改的行（需 keepSource: true）
 * @returns errMap：校验失败返回错误映射；通过返回 null/undefined
 */
const validateTable = async (full = true) => {
    const grid = gridRef.value;
    if (!grid) return null;
    // 关键：先退出当前正在编辑的单元格，把最新值落到数据上
    await (grid as any).clearEdit?.();
    return await grid.validate(full);
};

/**
 * 校验并弹消息（对齐官方示例的行为）
 * @returns { valid: boolean; errMap: any }
 */
const validateWithMessage = async (options?: {
    successMsg?: string;
    errorMsg?: string;
    /** 校验失败后是否定位到第一个错误行 */
    focusFirstError?: boolean;
}) => {
    const errMap = await validateTable(true);

    if (errMap) {
        ElMessage.error(options?.errorMsg ?? "校验不通过，请检查标红单元格");

        // 可选：自动定位到第一个错误行
        // if (options?.focusFirstError) {
        //   const firstKey = Object.keys(errMap)[0];
        //   const errRow: any = errMap[firstKey];
        //   if (errRow?.row) {
        //     (gridRef.value as any)?.scrollToRow?.(errRow.row);
        //     gridRef.value?.setActiveRow?.(errRow.row);
        //   }
        // }
        return { valid: false, errMap };
    }

    ElMessage.success(options?.successMsg ?? "校验成功");
    return { valid: true, errMap: null };
};

// 外部替换数据（数组引用变化）时处理树形展开；合计刷新统一由 scheduleFooterUpdate 负责
watch(
    () => internalData.value,
    (newData, oldData) => {
        // 树形数据 + expandAll：当数据从“空”重新加载为“有数据”时，
        // vxe-grid 不会再次应用 expandAll，需要手动重新展开全部。
        // 注意：仅“空 → 非空”时触发，避免用户手动收起/展开后被勾选变化重置。
        const isReloadFromEmpty =
            Array.isArray(newData) &&
            newData.length > 0 &&
            (!Array.isArray(oldData) || oldData.length === 0);
        if (props.treeConfig?.expandAll && isReloadFromEmpty) {
            nextTick(() => {
                gridRef.value?.setAllTreeExpand?.(true);
            });
        }
    },
    { deep: false },
);

onMounted(() => {
    // 合计行数据更新（若显示合计）
    scheduleFooterUpdate();
});

/**
 * 展开到指定层级（提取为独立方法，便于 defineExpose 引用 / 组件内部复用）
 * @param level 目标层级，根节点深度为 0
 */
const expandToLevel = async (level: number) => {
    // 等待 DOM 更新
    await nextTick();
    const grid = gridRef.value;
    if (!grid) {
        console.warn("表格实例未就绪");
        return;
    }

    // 先全部收起，避免之前展开状态干扰
    grid.setAllTreeExpand(false);

    // 获取树形数据（internalData 是响应式数据）
    const data = internalData.value;
    if (!data || data.length === 0) return;

    // 递归展开节点
    const expandNode = (node: any, currentDepth: number) => {
        // currentDepth 从 0 开始（根节点深度为 0）
        if (currentDepth < level) {
            // 展开当前节点（v4 支持 setTreeExpand(row, expand)）
            grid.setTreeExpand(node, true);
            // 获取子节点
            const childrenField = props.treeConfig?.childrenField || "children";
            const children = node[childrenField];
            if (Array.isArray(children) && children.length) {
                children.forEach((child: any) => expandNode(child, currentDepth + 1));
            }
        }
    };

    // 从所有根节点开始展开
    data.forEach((root: any) => expandNode(root, 0));

    // 可选：强制刷新表格（部分版本需要）
    // grid.reloadData?.();
};
/**
 * 暴露给父组件的方法
 */
defineExpose({
    /** 获取当前编辑后的数据 */
    getData: () => internalData.value,
    /** 获取原始数据（未编辑的版本） */
    getOriginalData: () => {
        return gridRef.value?.getTableData?.()?.fullData ?? internalData.value;
    },
    /** 刷新数据（从外部重新加载） */
    refresh: () => {
        if (actualData.value !== internalData.value) {
            internalData.value = Array.isArray(actualData.value)
                ? actualData.value
                : [];
        }
    },
    /** 更新合计行数据（手动触发重新计算） */
    updateFooter: () => gridRef.value?.updateFooter?.(),
    /** 获取 vxe-grid 实例，用于高级操作 */
    getGridRef: () => gridRef.value,
    /** 清空所有选中 */
    clearSelection,
    /** 获取当前选中的行数据 */
    getSelection: () => selectedRows.value,
    /** 展开所有树节点 */
    expandAll: () => gridRef.value?.setAllTreeExpand(true),
    /** 收起所有树节点 */
    collapseAll: () => gridRef.value?.setAllTreeExpand(false),
    /** 展开到指定层级  在 defineExpose 中替换 expandToLevel */
    expandToLevel: expandToLevel,
    /**
     * 手动触发编辑
     * @param row 要编辑的行数据
     * @param field 要编辑的字段名（可选）
     */
    startEdit: (row: any, field?: string) => {
        gridRef.value?.setActiveRow(row);
        if (field) {
            gridRef.value?.setEditCell(row, field);
        }
    },
    /** 保存当前正在编辑的单元格（触发校验） */
    saveEdit: () => {
        (gridRef.value as any)?.validateEditCell();
    },
    /** 取消编辑 */
    cancelEdit: () => gridRef.value?.clearEdit(),
    /** 设置所有行的展开状态 */
    setAllRowExpand: (expand: boolean) => gridRef.value?.setAllRowExpand(expand),
    /** 设置指定行的展开状态 */
    setRowExpand: (row: any, expand: boolean) =>
        gridRef.value?.setRowExpand(row, expand),
    /** 只校验，返回 errMap */
    validate: validateTable,
    /** 校验 + 消息提示 + 返回是否通过 */
    validateEvent: validateWithMessage,
});
</script>

<style lang="scss" scoped>
.editable-table-vxe-wrapper {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #fff;
    // padding: 12px 12px;
    box-sizing: border-box;
    overflow: hidden;
}

.action-bar {
    margin-bottom: 10px;
    flex-shrink: 0;
}

// 工具栏样式
.toolbar {
    height: 32px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    flex-shrink: 0;

    .left {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .right {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .selected-count {
        font-size: 14px;
        color: #409eff;
        display: flex;
        align-items: center;
        gap: 8px;
    }
}

.table-wrapper {
    flex: 1;
    min-height: 150px;
    overflow: hidden;

    :deep(.vxe-grid) {
        height: 100%;

        .vxe-table {
            .vxe-table--header-wrapper {
                background-color: #f8f8f9;

                .vxe-header--column {
                    .vxe-cell {
                        color: #515a6e !important;
                        font-weight: 600;
                        font-size: 14px;
                        padding: 0 8px;
                    }

                    // 表头提示图标样式
                    .header-with-tip {
                        display: inline-flex !important;
                        align-items: center;
                        justify-content: center;
                        gap: 4px;

                        .header-tip-icon {
                            display: inline-flex !important;
                            align-items: center;
                            color: #414242;
                            font-size: 14px;
                            cursor: help;
                            transition: color 0.2s;

                            &:hover {
                                color: #409eff;
                            }
                        }
                    }
                }
            }

            //   可点击单元格样式
            .clickable-cell {
                cursor: pointer;
                color: #1890ff !important;

                &:hover {
                    text-decoration: underline;
                }
            }

            // 调整body单元格样式
            .vxe-table--body {

                // 调整展开行图标的位置
                .col--expand {
                    .vxe-body-cell--wrapper {
                        display: flex;
                        justify-content: center;
                    }
                }

                tr td {
                    .vxe-cell {
                        padding: 0 8px !important; // 去掉单元格默认的内边距

                        .vxe-cell--wrapper {

                            .el-input,
                            .el-select .el-select__wrapper {
                                height: 28px; // 设置可编辑表单的高度
                            }
                        }
                    }
                }
            }
        }

        // 空数据提示样式
        .vxe-table--empty-content {
            .el-empty {
                padding: 0;

                .el-empty__description {
                    margin-top: 6px;
                }
            }
        }
    }
}

// 合计行统一样式（覆盖 vxe-table 默认）
.table-wrapper {
    :deep(.vxe-table--footer-wrapper) {
        .vxe-footer--row {
            background: #f5f7fa !important;

            .vxe-footer--column {
                .vxe-cell {
                    padding: 0 8px !important;
                    font-weight: 500;
                    // color: #303841;
                }
            }
        }
    }
}

// 禁用（被锁定）单元格：点击前即可见，避免"点了才发现不能编辑"
.table-wrapper {
    :deep(.vxetable-cell-locked) {
        .vxe-cell {
            position: relative; // 作为锁图标的定位上下文
            color: #8a8989; // 禁用单元格文字颜色
            cursor: not-allowed; // 禁用单元格鼠标样式
        }

        // 锁图标：绝对定位脱离 flex 流，避免影响单元格内文字的居中
        .vxe-cell::after {
            content: "";
            position: absolute;
            top: 50%;
            right: 6px;
            transform: translateY(-50%);
            width: 12px;
            height: 12px;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1024 1024' fill='%23909399'%3E%3Cpath d='M832 464h-68V240c0-123.712-100.288-224-224-224H384c-123.712 0-224 100.288-224 224v224h-68C59.216 464 32 491.216 32 524v352c0 32.784 27.216 60 60 60h800c32.784 0 60-27.216 60-60V524c0-32.784-27.216-60-60-60zM332 240c0-57.44 46.56-104 104-104h152c57.44 0 104 46.56 104 104v224H332V240z'/%3E%3C/svg%3E");
            background-repeat: no-repeat;
            background-size: contain;
            background-position: center;
            opacity: 0.7;
        }
    }
}

.pagination {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;
    flex-shrink: 0;

    // 穿透修改 el-pagination 样式
    :deep(.el-pagination) {
        background: #fff;
        padding: 4px 4px;
        box-sizing: border-box;
        border-radius: 6px;
        // 可加轻微边框或阴影
        // border: 1px solid #e2e8f0;
        // box-shadow: 0 1px 3px rgba(0,0,0,0.04);

        // 上一页、下一页按钮
        .btn-prev,
        .btn-next {
            border-radius: 4px;
            border: 1px solid #dcdfe6;
            background: #fff;
            margin: 0 2px;
            transition: all 0.2s;

            &:hover:not(.is-disabled):not([disabled]) {
                color: #409eff;
                border-color: #409eff;
                background: #ecf5ff;
            }

            &.is-disabled,
            &[disabled] {
                opacity: 0.9;
                cursor: not-allowed;
            }
        }

        // 页码列表容器
        .el-pager {
            display: flex;
            gap: 4px; // 按钮间距

            li {
                border-radius: 4px;
                border: 1px solid transparent;
                transition: all 0.2s;
                text-align: center;
                cursor: pointer;

                &:hover:not(.is-active):not(.more) {
                    background: #f0f5ff;
                    color: #409eff;
                    border-color: #c6e2ff;
                }

                &.is-active {
                    background: linear-gradient(135deg, #05456e 0%, #4096cc 100%);
                    color: #fff;
                    box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
                    border-color: transparent;
                    cursor: default;
                }

                // 省略号（more）样式
                &.more {
                    border: none;
                    background: transparent;
                    cursor: pointer;
                    color: #606266;

                    &:hover {
                        color: #409eff;
                    }
                }
            }
        }
    }
}

// ============================================================================
// 自适应高度模式（传了 minHeight / maxHeight 但未传 height 时生效）：
// 解除容器与 grid 的 100% 高度限制，让表格随数据量伸缩
// ============================================================================
.editable-table-vxe-wrapper.is-auto-height {
    height: auto;

    .table-wrapper {
        flex: none;
        min-height: 0; // 覆盖默认的 150px，交给 vxe 的 min-height 控制

        :deep(.vxe-grid) {
            height: auto;
        }
    }
}

// 滚动条美化
.table-wrapper ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}

.table-wrapper ::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 6px;
}

.table-wrapper ::-webkit-scrollbar-thumb:hover {
    background: #909399;
}

.table-wrapper ::-webkit-scrollbar-track {
    background: transparent;
}
</style>

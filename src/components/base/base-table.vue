<!-- 基础表格组件 -->
<template>
  <div class="pro-table-container" ref="containerRef">
    <!-- 操作栏 -->
    <div class="action-bar" v-if="$slots.actionBar || showActionBar">
      <slot name="actionBar"></slot>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar" v-if="$slots.toolbar || showToolbar">
      <div class="left">
        <slot name="toolbar-left">
          <!-- 批量操作 -->
          <div class="batch-actions" v-if="selectedRows.length > 0">
            <span class="selected-count">
              已选择 {{ selectedRows.length }} 项
            </span>
            <el-button link type="primary" @click="handleClearSelection">
              清空
            </el-button>
          </div>
        </slot>
      </div>
      <div class="right">
        <slot name="toolbar-right">
          <!-- 列设置 -->
          <el-tooltip content="列设置">
            <el-button size="small" @click="handleColumnSetting">
              <el-icon>
                <Setting />
              </el-icon>
            </el-button>
          </el-tooltip>

          <!-- 刷新 -->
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

    <!-- 表格部分 -->
    <div class="table-wrapper" :style="tableWrapperStyle">
      <el-table ref="tableRef" :row-key="rowKey" v-bind="getTableProps" :data="tableData" v-loading="loading"
        :show-summary="showSummary" :summary-method="props.summaryMethod || defaultSummaryMethod"
        :default-expand-all="isExpandAll" :row-class-name="getRowClassName" element-loading-text="数据加载中..."
        element-loading-background="rgba(255, 255, 255, 0.8)" @selection-change="handleSelectionChange"
        @sort-change="handleSortChange" @row-click="handleRowClick">
        <!-- 递归渲染多级表头 -->
        <template v-for="(item, index) in visibleColumns" :key="item.prop ?? item.type ?? index">
          <component :is="TableColumn" :column="item" :slots="$slots" :dict-data="dictData"
            @cell-click="handleTableCellClick" @cell-event="handleTableCellEvent" />
        </template>

        <!-- 空状态 -->
        <template #empty>
          <div :class="compactEmpty ? 'empty-container compact' : 'empty-container'
            ">
            <slot name="empty">
              <el-empty :image-size="60" description="暂无数据" />
            </slot>
          </div>
        </template>
      </el-table>
    </div>

    <!-- 分页部分 -->
    <div class="pagination" v-if="pagination">
      <el-pagination :size="'small'" :current-page="currentPage" :page-size="pageSize" :page-sizes="pageSizes"
        :total="total" :layout="paginationLayout" :background="paginationBackground" @size-change="handlePageSizeChange"
        @current-change="handleCurrentChange" />
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  nextTick,
  ref,
  computed,
  useAttrs,
  watch,
  onMounted,
  onUnmounted,
  h,
  resolveComponent,
  useSlots,
  type VNode,
  type Slots,
} from "vue";
import { Setting, Refresh, ArrowDown } from "@element-plus/icons-vue";
import type { TableInstance, Sort } from "element-plus";
import { formatNumber, formatNumberDisplay } from "@/utils/common";

// ============ 类型定义 ============

// 操作按钮配置接口
export interface TableActionItem<T = any> {
  /** 按钮名称/标识，用于事件回调区分 */
  name: string;
  /** 按钮显示文本 */
  label: string;
  /** 按钮类型 */
  type?: "primary" | "success" | "warning" | "danger" | "info" | "text";
  /** 是否为主要按钮（显示在外面），默认 false */
  main?: boolean;
  /** 是否显示分割线（下拉菜单中），默认 false */
  divided?: boolean;
  /** 是否禁用 */
  disabled?: boolean | ((row: T) => boolean);
  /** 是否显示 */
  visible?: boolean | ((row: T) => boolean);
  /** 按钮图标（暂未使用，预留） */
  icon?: string;
  /** 点击处理函数（也可以使用事件监听方式） */
  handler?: (row: T) => void;
  /** 按钮大小 */
  size?: "large" | "default" | "small";
}

// 定义列接口
export interface TableColumnItem<T = any> {
  /** 字段属性名，对应数据中的键 */
  prop?: string;
  /** 表头显示的文本内容 */
  label?: string;
  /** 列类型：selection（多选列）、index（序号列）、expand（可展开列）、action（操作列） */
  type?: "selection" | "index" | "expand" | "action" | 'string';
  /** 列宽度，支持像素(px)或百分比(%) */
  width?: string | number;
  /** 列最小宽度，支持像素(px)或百分比(%) */
  minWidth?: string | number;
  /** 列对齐方式：left（左对齐）、center（居中）、right（右对齐） */
  align?: "left" | "center" | "right";
  /** 是否可排序，true为开启排序，'custom'为自定义排序 */
  sortable?: boolean | "custom";
  /** 是否固定列：true、'left'（固定在左侧）、'right'（固定在右侧） */
  fixed?: boolean | "left" | "right";
  /** 是否在内容溢出时显示 tooltip 提示 */
  showOverflowTooltip?: boolean;
  /** 单元格插槽名称，用于自定义单元格内容渲染 */
  slot?: string;
  /** 表头插槽名称，用于自定义表头内容渲染 */
  headerSlot?: string;
  /** 数据字典键名，用于从 dictData 中获取选项映射 */
  dict?: string;
  /** 是否显示该列，false 时隐藏 */
  visible?: boolean;
  /** 单元格是否可点击，开启后会添加点击样式和事件 */
  clickable?: boolean;
  /** 单元格点击事件名称，会触发 cell-event 事件 */
  clickEvent?: string;
  /** 单元格点击事件处理函数 */
  clickHandler?: (row: T, column: TableColumnItem<T>, index: number) => void;
  /** 子列配置，用于多级表头 */
  children?: TableColumnItem<T>[];
  /** 单元格内容格式化函数 */
  formatter?: (row: T, column: TableColumnItem<T>, index: number) => any;
  /** 表头提示配置 */
  headerTip?: {
    /** 提示图标组件名，默认使用 QuestionFilled */
    icon?: string;
    /** 提示文本内容 */
    content?: string;
    /** 提示框显示位置：top/top-start/top-end/bottom/bottom-start/bottom-end/left/left-start/left-end/right/right-start/right-end */
    placement?: string;
    /** 提示框宽度，支持像素(px)或百分比(%) */
    width?: string;
  };
  /** 是否显示合计行 */
  showSummary?: boolean;
  /** 是否为必填列，表头显示红色星号 */
  required?: boolean;
  /** 选择列专用：判断该行是否可选，优先级高于 disabledField */
  selectable?: (row: T, index: number) => boolean;
  /** 选择列专用：根据行数据的字段名判断是否可选，值为 true 表示不可选 */
  disabledField?: string;
  /** 格式化类型 */
  formatType?: 'd%' | '100*d%' | '0.00%' | '#,##0.00%' | 'fixed2' | 'thousand' | '0.00' | '#,##0.00';
  /** 操作列配置：按钮列表（仅当 type 为 'action' 时生效） */
  actions?: TableActionItem<T>[];
  /** 其他自定义属性 */
  [key: string]: any;
}

// 定义字典数据类型
interface DictItem {
  label: string;
  value: string | number;
  [key: string]: any;
}

export interface DictData {
  [key: string]: DictItem[];
}

// 定义组件属性
interface Props<T = any> {
  /** 列配置数组，定义表格的列结构、表头、属性和行为 */
  columns: TableColumnItem<T>[] | any[];
  /** 表格数据数组，每行数据对应一个对象 */
  tableData: T[];
  /** 行数据的唯一标识字段，用于行选择和展开状态跟踪，默认为 'id' */
  rowKey?: string;
  /** 是否显示表格纵向边框 */
  border?: boolean;
  /** 是否为斑马纹表格，交替显示不同背景色 */
  stripe?: boolean;
  /** 表格尺寸：large（大）、default（默认）、small（小） */
  size?: "large" | "default" | "small";
  /** 表格固定高度，支持数字（像素）或字符串（如 '100%'、'200px'） */
  height?: string | number;
  /** 表格最大高度，超出将出现滚动条 */
  maxHeight?: string | number;
  /** 是否自动计算高度，开启后会根据容器剩余空间自适应高度 */
  autoHeight?: boolean;
  /** 是否显示加载状态，true 时显示加载动画 */
  loading?: boolean;
  /** 是否显示分页组件 */
  pagination?: boolean;
  /** 数据总条数 */
  total?: number;
  /** 每页显示条数 */
  pageSize?: number;
  /** 当前页码 */
  currentPage?: number;
  /** 每页显示条数选项数组 */
  pageSizes?: number[];
  /** 分页组件布局，组件间用逗号分隔，可选值：total, sizes, prev, pager, next, jumper */
  paginationLayout?: string;
  /** 分页按钮是否显示背景色 */
  paginationBackground?: boolean;
  /** 是否显示工具栏区域（包含刷新、列设置等按钮） */
  showToolbar?: boolean;
  /** 是否显示操作栏区域（通常用于放置搜索表单、新增按钮等） */
  showActionBar?: boolean;
  /** 数据字典对象，用于选项值到显示文本的映射 */
  dictData?: DictData;
  /** 是否默认展开所有行，适用于可展开行或树形表格 */
  isExpandAll?: boolean;
  /** 是否在表格底部显示合计行 */
  showSummary?: boolean;
  /** 自定义合计计算方法，接收列信息和数据，返回每列的合计值数组 */
  summaryMethod?: (params: { columns: any[]; data: any[] }) => string[];
  /** 是否开启行点击高亮效果，点击行时背景色变化 */
  highlightCurrentRow?: boolean;
  /** 选择模式：single 单选、multiple 多选 */
  selectionMode?: "single" | "multiple";
  /** 树形表格配置，直接传递给 el-table 的 tree-props 属性 */
  treeProps?: {
    hasChildren?: string;
    children?: string;
    checkStrictly?: boolean;
  };
  /** 是否启用紧凑型空状态样式，适用于小高度容器（如弹窗内的表格） */
  compactEmpty?: boolean;
}

// 定义组件事件
interface Emits {
  /** 当选择项发生变化时触发，返回当前选中的行数据数组 */
  (event: "selection-change", value: any[]): void;
  /** 当表格排序条件发生变化时触发，返回排序配置对象 */
  (event: "sort-change", value: Sort): void;
  /** 更新每页显示条数的 v-model 事件 */
  (event: "update:pageSize", value: number): void;
  /** 更新当前页码的 v-model 事件 */
  (event: "update:currentPage", value: number): void;
  /** 分页参数变化时触发，包含页大小和当前页码信息 */
  (
    event: "pagination-change",
    value: { pageSize: number; currentPage: number },
  ): void;
  /** 点击刷新按钮时触发 */
  (event: "refresh"): void;
  /** 点击列设置按钮时触发 */
  (event: "column-setting"): void;
  /** 点击表格行时触发，返回点击的行数据和原生事件对象 */
  (event: "row-click", value: { row: any; event: Event }): void;
  /** 点击表格单元格时触发，返回点击的行数据、列配置和原生事件对象 */
  (
    event: "cell-click",
    value: { row: any; column: TableColumnItem; event: Event },
  ): void;
  /** 自定义单元格事件，可用于处理单元格内按钮点击等自定义交互 */
  (
    event: "cell-event",
    value: {
      /** 事件名称，用于区分不同类型的单元格事件 */
      eventName: string;
      /** 行数据对象 */
      row: any;
      /** 列配置对象 */
      column: TableColumnItem;
      /** 行索引位置 */
      index: number;
    },
  ): void;
}

// ============ 根据 formatType 格式化值 ============
const formatValueByType = (value: any, formatType: string): string => {
  // 处理空值
  if (value === null || value === undefined || value === '') return '-';

  const num = Number(value);
  if (isNaN(num)) return String(value);

  switch (formatType) {
    case 'd%':
      // 整数百分比：13 → 13%
      return `${Math.floor(num)}%`;

    case '0.00%':
      // 保留原始小数位数百分比：0.131234 → 0.131234%
      return `${num}%`;

    case '#,##0.00%':
      // 千分位两位小数百分比：12345.678 → 12,345.68%
      const percentage = num * 100;
      const formatted = percentage.toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return `${formatted}%`;

    case 'fixed2':
    case '0.00':
      // 固定保留两位小数：13.4567 → 13.46
      return num.toFixed(2);

    case 'thousand':
      // 千分位格式化，保留原始小数位数
      return num.toLocaleString('zh-CN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 20,
      });

    case '#,##0.00':
      // 千分位固定保留两位小数：1234567.89 → 1,234,567.89
      return num.toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    case '100*d%':
      // 整数百分比：13 → 13%
      return `${Math.floor(num * 100)}%`;
    default:
      return String(value);
  }
};
// ============ 递归列组件 ============

// 递归列组件的 Props
interface TableColumnProps {
  column: TableColumnItem;
  slots: Record<string, any>;
  dictData: DictData;
}

// 递归列组件
const TableColumn = {
  name: "TableColumn",
  props: {
    column: {
      type: Object as () => TableColumnItem,
      required: true,
    },
    slots: {
      type: Object,
      default: () => ({}),
    },
    dictData: {
      type: Object as () => DictData,
      default: () => ({}),
    },
  },
  emits: ["cell-click", "cell-event"],
  setup(props: TableColumnProps, { emit }) {
    const getDictLabel = (dictKey: string, value: any): string => {
      const dict = props.dictData[dictKey];
      if (!dict) return String(value);
      const item = dict.find((item: DictItem) => item.value === value);
      return item ? item.label : String(value);
    };

    // 处理单元格点击
    const handleColumnCellClick = (
      row: any,
      column: TableColumnItem,
      index: number,
      event: Event,
    ) => {
      // 如果有 clickEvent，则触发特定事件
      if (column.clickable && column.clickEvent) {
        event.stopPropagation();
        emit("cell-event", {
          eventName: column.clickEvent,
          row,
          column,
          index,
        });
        return;
      }
      // 默认单元格点击事件
      emit("cell-click", { row, column, event });
    };

    // ============ 新增：渲染操作按钮 ============
    const renderActionButtons = (
      row: any,
      actions: TableActionItem[],
      index: number,
    ) => {
      // 过滤出可见的按钮
      const visibleActions = actions.filter((action) => {
        if (action.visible === false) return false;
        if (typeof action.visible === "function") return action.visible(row);
        return true;
      });

      // 如果没有按钮，返回空
      if (visibleActions.length === 0) {
        return h("span", "--");
      }

      // 分离主要按钮和次要按钮
      const mainActions = visibleActions.filter(
        (action) => action.main === true,
      );
      const moreActions = visibleActions.filter(
        (action) => action.main !== true,
      );

      const children: VNode[] = [];

      // 渲染主要按钮
      mainActions.forEach((action, idx) => {
        const isDisabled =
          typeof action.disabled === "function"
            ? action.disabled(row)
            : action.disabled || false;

        children.push(
          h(
            resolveComponent("el-button"),
            {
              key: action.name,
              link: true,
              type: action.type || "primary",
              size: action.size || "default",
              disabled: isDisabled,
              onClick: () => handleActionClick(action, row, index),
            },
            () => action.label,
          ),
        );

        // 添加分隔符（除了最后一个）
        if (idx < mainActions.length - 1 || moreActions.length > 0) {
          children.push(
            h(
              "span",
              { key: `divider-${action.name}`, class: "action-divider" },
              "|",
            ),
          );
        }
      });

      // 如果有更多操作，渲染下拉菜单
      if (moreActions.length > 0) {
        const dropdownItems = moreActions.map((action) => {
          const isDisabled =
            typeof action.disabled === "function"
              ? action.disabled(row)
              : action.disabled || false;

          return h(
            resolveComponent("el-dropdown-item"),
            {
              key: action.name,
              command: action.name,
              disabled: isDisabled,
              divided: action.divided || false,
            },
            () => action.label,
          );
        });

        children.push(
          h(
            resolveComponent("el-dropdown"),
            {
              key: "more-actions",
              onCommand: (command: string) => {
                const action = visibleActions.find((a) => a.name === command);
                if (action) handleActionClick(action, row, index);
              },
            },
            {
              default: () =>
                h(
                  resolveComponent("el-button"),
                  {
                    link: true,
                    type: "primary",
                    size: "default",
                  },
                  () => [
                    h("span", "更多"),
                    h(
                      resolveComponent("el-icon"),
                      { style: { marginLeft: "4px" } },
                      () => h(resolveComponent("ArrowDown")),
                    ),
                  ],
                ),
              dropdown: () =>
                h(
                  resolveComponent("el-dropdown-menu"),
                  {},
                  () => dropdownItems,
                ),
            },
          ),
        );
      }

      return h("div", { class: "action-buttons" }, () => children);
    };

    // 处理操作按钮点击
    const handleActionClick = (
      action: TableActionItem,
      row: any,
      index: number,
    ) => {
      // 如果有 handler，直接调用
      if (action.handler) {
        action.handler(row);
        return;
      }

      // 否则触发事件，让父组件处理
      emit("cell-event", {
        eventName: `action:${action.name}`,
        row,
        column: props.column,
        index,
      });
    };
    // ============ 新增结束 ============

    const renderColumn = (column: TableColumnItem): VNode => {
      // 选择列
      if (column.type === "selection") {
        const selectionColumnProps: any = {
          type: "selection",
          width: "55",
          align: column.align || "center",
        };
        // 添加 fixed 属性支持
        if (column.fixed) {
          selectionColumnProps.fixed = column.fixed;
        }
        // 支持两种方式：优先使用 selectable 回调，其次使用 disabledField 字段
        if (column.selectable) {
          selectionColumnProps.selectable = column.selectable;
        } else if (column.disabledField) {
          selectionColumnProps.selectable = (row: any) => {
            return !row[column.disabledField!]; // 字段值为 true 时不可选
          };
        }

        return h(resolveComponent("el-table-column"), selectionColumnProps);
      }

      // 序号列
      if (column.type === "index") {
        const indexColumnProps: any = {
          type: "index",
          align: column.align || "center",
          width: column.width || "80",
          label: column.label || "序号",
        };
        // 添加 fixed 属性支持
        if (column.fixed) {
          indexColumnProps.fixed = column.fixed;
        }
        return h(resolveComponent("el-table-column"), indexColumnProps);
      }

      // 可展开列
      if (column.type === "expand") {
        const expandSlot = props.slots[column.slot || "expand"];
        return h(
          resolveComponent("el-table-column"),
          {
            type: "expand",
            width: column.width,
          },
          {
            default: (scope: any) =>
              expandSlot
                ? expandSlot(scope)
                : h(
                  "span",
                  `Expand content for ${scope.row.id || scope.$index}`,
                ),
          },
        );
      }

      // ============ 新增：操作列 ============
      if (column.type === "action" && column.actions) {
        return h(
          resolveComponent("el-table-column"),
          {
            prop: column.prop,
            label: column.label || "操作",
            width: column.width || "160",
            minWidth: column.minWidth,
            align: column.align || "center",
            fixed: column.fixed || "right",
          },
          {
            default: (scope: any) =>
              renderActionButtons(scope.row, column.actions!, scope.$index),
          },
        );
      }
      // ============ 新增结束 ============

      // 普通列或多级表头
      const columnProps: any = {
        prop: column.prop,
        label: column.label,
        width: column.width,
        minWidth: column.minWidth,
        align: column.align || "center",
        sortable: column.sortable || false,
        fixed: column.fixed,
        // 空值合并运算符，value ?? defaultValue，当 value 为 null 或 undefined 时，返回 defaultValue，否则返回 value 本身
        showOverflowTooltip: column.showOverflowTooltip ?? true, // 鼠标移入显示全部内容
      };

      // 如果有子列，递归渲染
      if (column.children && column.children.length > 0) {
        return h(resolveComponent("el-table-column"), columnProps, () =>
          column.children!.map((child) => renderColumn(child)),
        );
      }

      // 普通列
      return h(resolveComponent("el-table-column"), columnProps, {
        // 自定义表头
        header: (scope: any) => {
          // 如果有表头插槽
          if (column.headerSlot) {
            const headerSlotFunc = props.slots[column.headerSlot];
            if (headerSlotFunc) {
              return headerSlotFunc(scope);
            }
          }
          // 构建带星号的 label 节点
          const labelNode = h('span', { class: 'header-label' }, [
            column.required ? h('span', { style: { color: 'red', marginRight: '4px' } }, '*') : null,
            column.label || '',
          ]);

          // 如果有表头提示配置
          if (column.headerTip) {
            return h("div", { class: "header-with-tip" }, [
              labelNode,
              // h("span", { class: "header-label" }, column.label || ""),
              h(
                resolveComponent("el-tooltip"),
                {
                  content: column.headerTip.content || "",
                  placement: column.headerTip.placement || "top",
                  width: column.headerTip.width || "200px",
                },
                {
                  default: () => {
                    // 获取图标组件，默认icon QuestionFilled
                    const iconName = column.headerTip?.icon || "QuestionFilled";
                    const Icon = resolveComponent(iconName);
                    // 返回 el-icon 包裹的图标
                    return h(
                      resolveComponent("el-icon"),
                      { class: "header-tip-icon" },
                      // 确保返回一个渲染函数
                      () => h(Icon),
                    );
                  },
                },
              ),
            ]);
          }
          // 默认表头
          // return h("span", column.label || "");
          return labelNode;
        },
        // 单元格内容
        default: (scope: any) => {
          // 自定义列内容
          if (column.slot) {
            const slotFunc = props.slots[column.slot];
            if (slotFunc) {
              return slotFunc({
                row: scope.row,
                column: column,
                $index: scope.$index,
              });
              // return slotFunc(scope);
            }
          }

          // 创建内容元素
          let contentValue: any;

          // 格式化显示
          if (column.formatter) {
            contentValue = column.formatter(scope.row, column, scope.$index);
          } else if (column.dict) {
            contentValue = getDictLabel(column.dict, scope.row[column.prop!]);
          } else if (column.formatType) {
            // 3. 使用 formatType 格式化（新增逻辑）
            const rawValue = scope.row[column.prop!];
            contentValue = formatValueByType(rawValue, column.formatType);
          } else {
            // 4. 显示原始值
            contentValue = scope.row[column.prop!];
          }

          const content = h(
            "span",
            {
              class: {
                "clickable-cell": column.clickable,
              },
              style: {
                cursor: column.clickable ? "pointer" : "default",
                color: column.clickable ? "#1890ff" : "inherit",
              },
              onClick: (event: Event) =>
                handleColumnCellClick(scope.row, column, scope.$index, event),
            },
            [contentValue],
          );

          return content;
        },
      });
    };

    return () => renderColumn(props.column);
  },
};

// ============ 组件主体 ============

const attrs = useAttrs();
const slots = useSlots();

const props = withDefaults(defineProps<Props>(), {
  rowKey: "id",
  border: true,
  stripe: false,
  size: "default",
  autoHeight: true,
  loading: false,
  pagination: true,
  total: 0,
  pageSize: 10,
  currentPage: 1,
  pageSizes: () => [10, 20, 30, 50, 100],
  paginationLayout: "total, sizes, prev, pager, next, jumper",
  paginationBackground: true,
  showToolbar: false,
  showActionBar: false,
  dictData: () => ({}),
  isExpandAll: false,
  showSummary: false,
  highlightCurrentRow: true,
  selectionMode: "multiple",
  treeProps: () => ({
    hasChildren: "hasChildren",
    children: "children",
    checkStrictly: false,
  }),
  compactEmpty: false,
});

const emit = defineEmits<Emits>();

// ============ 列配置映射表 ============
const columnConfigMap = ref<Map<string, TableColumnItem>>(new Map());

const buildColumnConfigMap = (columns: TableColumnItem[]) => {
  const map = new Map<string, TableColumnItem>();

  const traverse = (cols: TableColumnItem[]) => {
    for (const col of cols) {
      if (col.prop) {
        map.set(String(col.prop), col);
      }
      if (col.children && col.children.length > 0) {
        traverse(col.children);
      }
    }
  };

  traverse(columns);
  return map;
};

watch(
  () => props.columns,
  (newColumns) => {
    columnConfigMap.value = buildColumnConfigMap(newColumns);
  },
  {
    immediate: true,
    deep: true,
  },
);
// ============ 列配置映射表 结束 ============

const tableRef = ref<TableInstance>();
const containerRef = ref<HTMLElement | null>(null);
const selectedRows = ref([]);
const currentRowKey = ref<string | number>(""); // 当前选中行的key
const isProgrammaticSelection = ref(false);

const columnSettings = computed(() => {
  return props.columns.map((col) => ({
    ...col,
    visible: col.visible !== false,
  }));
});

// 计算表格高度
const tableHeight = ref<number | string | null>(null);
let resizeObserver: ResizeObserver | null = null;

const calculateTableHeight = (): number | null => {
  if (!props.autoHeight) return props.height as number | null;

  const container = containerRef.value;
  if (!container) return null;

  const containerRect = container.getBoundingClientRect();
  let height = containerRect.height;

  // 减去操作栏高度
  const searchBar = container.querySelector(".action-bar");
  if (
    searchBar &&
    searchBar instanceof HTMLElement &&
    searchBar.offsetHeight > 0
  ) {
    const searchBarStyles = window.getComputedStyle(searchBar);
    height -=
      searchBar.offsetHeight + parseFloat(searchBarStyles.marginBottom || "0");
  }

  // 减去工具栏高度
  const toolbar = container.querySelector(".toolbar");
  if (toolbar && toolbar instanceof HTMLElement && toolbar.offsetHeight > 0) {
    const toolbarStyles = window.getComputedStyle(toolbar);
    height -=
      toolbar.offsetHeight + parseFloat(toolbarStyles.marginBottom || "0");
  }

  // 减去分页高度
  const pagination = container.querySelector(".pagination");
  if (
    pagination &&
    props.pagination &&
    pagination instanceof HTMLElement &&
    pagination.offsetHeight > 0
  ) {
    const paginationStyles = window.getComputedStyle(pagination);
    height -=
      pagination.offsetHeight + parseFloat(paginationStyles.marginTop || "0");
  }

  // 减去表格容器的内边距
  const tableWrapper = container.querySelector(".table-wrapper");
  if (tableWrapper) {
    const styles = window.getComputedStyle(tableWrapper);
    height -= parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
  }

  // 额外减去一些边距，确保有滚动空间
  height -= 12;

  return Math.max(height, 180); // 最小高度 180px
};

// 计算表格容器样式
const tableWrapperStyle = computed<Record<string, any>>(() => {
  // 如果设置了 maxHeight，不设置 wrapper 高度，让表格自己管理滚动
  if (props.maxHeight) {
    return {};
  }
  if (!props.autoHeight) return {};
  if (tableHeight.value === null) return {};
  return {
    height: `${tableHeight.value}px`,
    overflow: "hidden", // 确保容器本身不产生滚动
  };
});

// 计算属性
const visibleColumns = computed(() =>
  columnSettings.value.filter((col) => col.visible),
);

const getTableProps = computed(() => {
  const baseProps: Record<string, any> = {
    ...attrs, // 正确使用 attrs
    border: props.border,
    stripe: props.stripe,
    size: props.size,
    highlightCurrentRow: props.highlightCurrentRow,
  };

  // 优先使用用户显式设置的 height/maxHeight
  if (props.height) {
    baseProps.height = props.height;
  } else if (props.maxHeight) {
    baseProps.maxHeight = props.maxHeight;
  } else if (props.autoHeight && tableHeight.value) {
    // 只有 autoHeight 为 true 且没有设置 height/maxHeight 时，才使用自动计算的高度
    baseProps.height = tableHeight.value;
  }

  // 传递 tree-props 属性
  baseProps["tree-props"] = props.treeProps;

  return baseProps;
});

// 获取行类名
const getRowClassName = ({ row }: { row: any }): string => {
  if (!props.highlightCurrentRow) return "";

  const rowKeyValue = row[props.rowKey];
  if (
    rowKeyValue !== undefined &&
    rowKeyValue !== null &&
    rowKeyValue === currentRowKey.value
  ) {
    return "current-row";
  }
  return "";
};

// 更新表格高度
const updateTableHeight = async (): Promise<void> => {
  if (!props.autoHeight) return;
  await nextTick();
  requestAnimationFrame(() => {
    tableHeight.value = calculateTableHeight();
  });
};

// 实现默认的合计方法
const defaultSummaryMethod = ({
  columns,
  data,
}: {
  columns: any[];
  data: any[];
}) => {
  const sums: string[] = [];
  const configMap = columnConfigMap.value; // 使用映射表

  columns.forEach((column, index) => {
    // 第一列显示"合计"
    if (index === 0) {
      sums[index] = "合计";
      return;
    }

    // 跳过特殊列
    if (
      column.type === "selection" ||
      column.type === "index" ||
      column.type === "expand"
    ) {
      sums[index] = "--";
      return;
    }

    // 检查是否有属性名（跳过没有property的列）
    const property = column.property;

    if (!property) {
      sums[index] = "--";
      return;
    }

    // 使用映射表查找
    const colConfig = configMap.get(String(property));

    // 判断是否需要合计
    if (!colConfig || colConfig.showSummary !== true) {
      sums[index] = "--";
      return;
    }

    // 计算合计（使用 formatMoney 处理每个值）
    let sum = 0;
    data.forEach((item) => {
      const value = item[property];
      // 使用 formatMoney 获取处理后的数值
      const numValue = formatNumber(value, 2);
      sum += numValue;
    });

    // 根据列的 formatType 格式化合计值
    if (colConfig?.formatType) {
      sums[index] = formatValueByType(sum, colConfig.formatType);
    } else {
      // 默认使用金额格式化
      sums[index] = formatNumberDisplay(sum, 2);
    }
  });
  return sums;
};

// 监听相关变化
watch(
  () => [props.autoHeight, props.tableData, props.pagination, props.loading],
  () => {
    updateTableHeight();
  },
  {
    immediate: true,
    flush: "post", // flush: 'post' 确保 DOM 更新后再执行
  },
);

// 监听窗口大小变化
const handleWindowResize = (): void => {
  updateTableHeight();
};

// 监听父容器大小变化
const observeResize = (): void => {
  if (!props.autoHeight) return;

  const container = containerRef.value;
  if (!container) return;

  resizeObserver = new ResizeObserver(() => {
    updateTableHeight();
  });

  resizeObserver.observe(container);
};

// 默认单元格点击事件
const handleTableCellClick = ({
  row,
  column,
  event,
}: {
  row: any;
  column: TableColumnItem;
  event: Event;
}) => {
  // console.log("默认单元格点击事件");
  emit("cell-click", { row, column, event });
};
// 单元格特定事件name方法回调
const handleTableCellEvent = (payload: {
  eventName: string;
  row: any;
  column: TableColumnItem;
  index: number;
}) => {
  emit("cell-event", payload);
};

// 处理选择变化（修复单选模式事件重复触发问题）
const handleSelectionChange = (val: any[]): void => {
  if (isProgrammaticSelection.value) {
    selectedRows.value = val;
    return;
  }

  if (props.selectionMode === "single" && val.length > 1) {
    const last = val[val.length - 1];
    selectedRows.value = [last];
    isProgrammaticSelection.value = true;
    // 使用 nextTick 确保在下一个 tick 重置标志
    tableRef.value?.clearSelection();
    tableRef.value?.toggleRowSelection(last, true);
    nextTick(() => {
      isProgrammaticSelection.value = false;
    });
    emit("selection-change", selectedRows.value);
    return;
  }

  selectedRows.value = val;
  emit("selection-change", val);
};

// 清除多选
const handleClearSelection = (): void => {
  tableRef.value?.clearSelection();
  selectedRows.value = [];
};

// 排序事件触发
const handleSortChange = (val: Sort): void => {
  emit("sort-change", val);
};

// 行点击事件
const handleRowClick = (row: any, column: any, event: Event): void => {
  if (!props.highlightCurrentRow) return;

  const rowKeyValue = row[props.rowKey];
  if (rowKeyValue !== undefined && rowKeyValue !== null) {
    if (currentRowKey.value === rowKeyValue) {
      currentRowKey.value = "";
    } else {
      currentRowKey.value = rowKeyValue;
    }
  }

  emit("row-click", { row, event });
};

const handlePageSizeChange = (val: number): void => {
  emit("update:pageSize", val);
  emit("pagination-change", { pageSize: val, currentPage: props.currentPage });
};

const handleCurrentChange = (val: number): void => {
  emit("update:currentPage", val);
  emit("pagination-change", { pageSize: props.pageSize, currentPage: val });
};

// 表格刷新
const handleRefresh = (): void => {
  emit("refresh");
};

// 表格列设置
const handleColumnSetting = (): void => {
  emit("column-setting");
};

// 清除当前选中行
const clearCurrentRow = (): void => {
  currentRowKey.value = "";
};

onMounted(() => {
  // 初始化高度计算
  updateTableHeight();

  // 监听窗口大小变化
  window.addEventListener("resize", handleWindowResize);

  // 监听容器大小变化
  observeResize();
});

onUnmounted(() => {
  // 清理事件监听
  window.removeEventListener("resize", handleWindowResize);
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});

// 暴露方法给父组件
defineExpose({
  clearSelection: handleClearSelection,
  clearCurrentRow,
  getTableRef: () => tableRef.value,
  updateTableHeight,
});
</script>

<style lang="scss" scoped>
.pro-table-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding-bottom: 5px;
  box-sizing: border-box;
}

.action-bar {
  margin-bottom: 10px;
  flex-shrink: 0;
}

.toolbar {
  height: 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  flex-wrap: wrap;
  gap: 8px;
  flex-shrink: 0;
}

.toolbar .left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toolbar .right {
  display: flex;
  align-items: center;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  background-color: #f0f9ff;
  border-radius: 4px;
}

.selected-count {
  font-size: 14px;
  color: #409eff;
}

.table-wrapper {
  flex: 1;
  min-height: 150px;

  :deep(.el-table) {
    .el-table__header-wrapper {
      background-color: #f8f8f9 !important;

      .el-table__header {
        background-color: #f8f8f9 !important;

        .el-table__cell {
          padding: 0; // 调整内边距来控制高度

          // 固定内容区高度，确保行高一致
          .cell {
            height: 28px;
            line-height: 28px;
          }
        }

        thead {
          background-color: #f8f8f9 !important;

          tr {
            background-color: #f8f8f9 !important;

            th {
              background-color: #f8f8f9 !important;
              color: #515a6e !important;

              .cell {
                color: #515a6e !important;
              }
            }
          }
        }
      }
    }

    .el-table__body {
      .el-table__cell {
        padding: 0; // 调整内边距来控制高度

        // 固定内容区高度，确保行高一致
        .cell {
          height: 28px;
          line-height: 28px;
        }

        // 可点击单元格样式
        .clickable-cell {
          cursor: pointer;
          color: #1890ff;

          &:hover {
            text-decoration: underline;
          }
        }
      }

      // 添加点击行高亮样式
      .current-row {
        &>.el-table__cell {
          background-color: #e0ecfc !important;
        }
      }

      // 鼠标悬停效果
      .el-table__row {
        &:hover {
          &>.el-table__cell {
            background-color: #f0f5ff !important;
          }
        }
      }
    }

    // 表格空数据时的高度调整
    .el-table__empty-block {
      height: 100% !important;
    }
  }

  // 新调整的table列表的样式=======开始
  :deep(.el-table) {
    border-radius: 8px;
    font-size: 14px;

    .el-table__header-wrapper {
      th.el-table__cell {
        background-color: #f7f8fa;
        // color: #4a5568;
        // font-weight: 600;
        font-size: 14px;
        border-bottom: 1px solid #edf2f7;
        // padding: 12px 0;

        .cell {
          // padding: 0 12px;
        }
      }
    }

    .el-table__body-wrapper {
      tr.el-table__row {
        transition: background 0.15s;

        td.el-table__cell {
          border-bottom: 1px solid #f0f2f5;
          // padding: 10px 0;
          // color: #2d3748;

          .cell {
            // padding: 0 12px;
          }
        }

        &:hover td.el-table__cell {
          background-color: #f7fafc;
        }

        &:nth-child(even) td.el-table__cell {
          background-color: #fafbfc;
        }

        &:nth-child(even):hover td.el-table__cell {
          background-color: #f7fafc;
        }
      }
    }
  }

  :deep(.el-table__empty-block) {
    padding: 40px 0;
    color: #a0aec0;
    font-size: 14px;
  }

  // 新调整的table列表的样式=======结束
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

.empty-container {
  padding: 40px 0;

  // 紧凑型空状态样式，适用于小高度容器（如弹窗内的表格）
  &.compact {
    padding: 8px 0;

    :deep(.el-empty) {

      // padding: 8px 0;
      .el-empty__image {
        width: 60px;
        height: 60px;
        margin-bottom: 4px;
      }

      .el-empty__description {
        margin-top: 4px;

        p {
          font-size: 12px;
          line-height: 1.2;
        }
      }
    }
  }
}

/* 调整合计行高度 */
.pro-table-container {
  :deep(.el-table) {
    .el-table__footer-wrapper {

      // 调整整个合计行区域的高度
      .el-table__cell {
        padding: 0; // 调整内边距来控制高度

        .cell {
          line-height: 1.5; // 调整行高
          min-height: 32px; // 最小高度
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
        }
      }
    }
  }
}

/* ============ 新增：操作按钮样式 ============ */
.action-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex-wrap: wrap;

  .action-divider {
    color: #dcdfe6;
    margin: 0 2px;
    font-size: 12px;
  }

}

@media (max-width: 768px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar .left,
  .toolbar .right {
    justify-content: space-between;
  }
}
</style>

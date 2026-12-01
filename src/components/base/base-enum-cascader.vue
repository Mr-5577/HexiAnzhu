<!-- ============ EnumCascader 通用级联选择 ============ -->
<!-- 统一封装基于树形数据的 el-cascader，支持单选/多选、自定义键名 -->
<template>
  <el-cascader ref="cascaderRef" :model-value="modelValue" :options="options" :placeholder="placeholder"
    :disabled="disabled" :clearable="clearable" :filterable="filterable" :collapse-tags="collapseTags"
    :collapse-tags-tooltip="collapseTagsTooltip" :max-collapse-tags="maxCollapseTags" :show-all-levels="showAllLevels"
    :props="cascaderProps" :style="wrapperStyle" @update:model-value="handleChange" />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";

interface Option {
  [key: string]: any;
}

interface Props {
  /** 绑定值，单选为单个值，多选为数组 */
  modelValue?: any;
  /** 树形数据源 */
  options: readonly Option[];
  /** placeholder */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否可清空 */
  clearable?: boolean;
  /** 是否可搜索 */
  filterable?: boolean;

  /** ===== 级联核心配置（内部拼成 el-cascader 的 :props） ===== */
  /** 数据 value 字段名 */
  valueKey?: string;
  /** 数据 label 字段名 */
  labelKey?: string;
  /** 数据 children 字段名 */
  childrenKey?: string;
  /** 是否多选 */
  multiple?: boolean;
  /** 是否返回完整路径（false 只返回选中节点的值） */
  emitPath?: boolean;
  /** 是否允许选中任意一级（false 只能选叶子） */
  checkStrictly?: boolean;
  /** 展开方式：click | hover */
  expandTrigger?: "click" | "hover";
  /** 是否禁用父节点选择（多选/checkStrictly 下可用） */
  checkOnClickNode?: boolean;
  /**
   * 自定义叶子节点判定，返回 true 表示该节点为叶子（不可再展开）
   * 节点没有 children 字段、或 children 为空时，el-cascader 默认已视为叶子，
   * 只有在「数据结构无法用 children 判断」时才需要传，例如按业务字段判断：
   * :leaf="(data) => data.dataType === 0"
   */
  leaf?: (data: Option) => boolean;

  /** ===== 多选标签折叠 ===== */
  /** 是否折叠标签（多选） */
  collapseTags?: boolean;
  /** 折叠标签 tooltip */
  collapseTagsTooltip?: boolean;
  /** 折叠标签显示数量 */
  maxCollapseTags?: number;
  /** 是否显示完整路径 */
  showAllLevels?: boolean;

  /** 组件宽度 */
  width?: string | number;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  options: () => [],
  placeholder: "请选择",
  disabled: false,
  clearable: true,
  filterable: true,

  valueKey: "value",
  labelKey: "label",
  childrenKey: "children",
  multiple: false,
  emitPath: false,
  checkStrictly: false,
  expandTrigger: "click",
  checkOnClickNode: undefined,

  collapseTags: true,
  collapseTagsTooltip: true,
  maxCollapseTags: 1,
  showAllLevels: false,

  width: "100%",
});

const emit = defineEmits<{
  (e: "update:modelValue", val: any): void;
  (e: "change", val: any): void;
}>();

const handleChange = (val: any) => {
  emit("update:modelValue", val);
  emit("change", val);
};

/** 内部 el-cascader 实例，通过 defineExpose 暴露给调用方 */
const cascaderRef = ref();

/** 拼装 el-cascader 的 props 配置 */
const cascaderProps = computed(() => ({
  value: props.valueKey,
  label: props.labelKey,
  children: props.childrenKey,
  multiple: props.multiple,
  emitPath: props.emitPath,
  checkStrictly: props.checkStrictly,
  expandTrigger: props.expandTrigger,
  ...(props.checkOnClickNode !== undefined
    ? { checkOnClickNode: props.checkOnClickNode }
    : {}),
  ...(props.leaf ? { leaf: props.leaf } : {}),
}));

/** 宽度样式计算 */
const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// 对外暴露内部实例，便于调用方获取 el-cascader 的能力（focus / blur / togglePopperVisible / getCheckedNodes 等）
defineExpose({ cascaderRef });
</script>
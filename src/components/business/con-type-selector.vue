<!--
  合同分类选择器
  职责：展示合同分类下拉。
  - linkSeg=false（默认）：加载全部；
  - linkSeg=true：只加载 segIds 指定板块下的分类，未传 segIds 则不加载。
-->

<script lang="ts">
export default {
  name: 'ConTypeSelector',
  inheritAttrs: false
}
</script>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { conTypeApi } from "@/api/cost/master-data/contract-category-api";
import { buildTree } from "@/utils/tree";

// Props定义
interface Props {
  /** 选中值（支持v-model双向绑定），单选为string/number，多选为数组 */
  modelValue?: string | number | (string | number)[];
  /** 占位提示文本 */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否可清空 */
  clearable?: boolean;
  /** 是否可搜索 */
  filterable?: boolean;
  /** 是否显示完整路径 */
  showAllLevels?: boolean;
  /** 组件宽度 */
  width?: string | number;
  /** 是否多选（默认单选） */
  multiple?: boolean;
  /** 是否关联板块：false(默认)不关联、加载全部；true 时只加载 segIds 指定板块下的分类 */
  linkSeg?: boolean;
  /** 业务板块 id，支持单个或数组；仅 linkSeg=true 时生效 */
  segIds?: string | number | (string | number)[];
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  placeholder: "请选择合同分类",
  disabled: false,
  clearable: true,
  filterable: true,
  showAllLevels: false,
  width: "180px",
  multiple: false,
  linkSeg: false,
  segIds: undefined,
});

// Emits定义
const emit = defineEmits<{
  (e: "update:modelValue", value: string | number | (string | number)[]): void;
  (e: "change", value: string | number | (string | number)[]): void;
}>();

// 级联选项数据
const options = ref<any[]>([]);
// 加载状态
const loading = ref(false);
let reqSeq = 0;

/**
 * 级联组件核心配置
 */
const cascaderProps = computed(() => ({
  expandTrigger: "click" as const,
  emitPath: false,       // 只返回最后一级的值，不需要完整路径数组
  checkStrictly: false,  // 只能选最后一级，不允许选父节点
  value: "id",           // 值字段（提交用）
  label: "conTypeName",  // 显示名称字段
  children: "children",  // 子节点字段
  multiple: props.multiple
}));

/** 板块入参归一化：单值/数组统一转成 number 数组 */
const normalizeSegIds = (val: string | number | (string | number)[] | undefined): number[] => {
  if (val === undefined || val === null || val === "") return [];
  const arr = Array.isArray(val) ? val : [val];
  return arr.map((v) => Number(v)).filter((v) => !Number.isNaN(v) && v !== 0);
};

/** 按当前配置加载分类：不关联加载全部；关联则按 segIds，未传板块则不加载 */
const loadOptions = async () => {
  const segIdList = props.linkSeg ? normalizeSegIds(props.segIds) : [];
  // 关联但未传板块：不加载数据
  if (props.linkSeg && segIdList.length === 0) {
    options.value = [];
    return;
  }
  const seq = ++reqSeq;
  loading.value = true;
  try {
    const res = await conTypeApi.getConTypeList({ segIdList: segIdList });
    if (seq !== reqSeq) return; // 丢弃过期请求
    if (res.code === 200) {
      options.value = buildTree(res.data || []);
    }
  } catch (error) {
    if (seq !== reqSeq) return;
    console.error("加载合同分类失败:", error);
    options.value = [];
  } finally {
    if (seq === reqSeq) loading.value = false;
  }
};

/** 关联状态或板块变化：按新条件重新加载分类 */
watch(
  () => [props.linkSeg, JSON.stringify(normalizeSegIds(props.segIds))].join("|"),
  () => loadOptions(),
);

onMounted(loadOptions);

// 宽度样式计算
const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// 处理值变化
const handleUpdate = (value: string | number | (string | number)[]) => {
  emit("update:modelValue", value);
  emit("change", value);
};
</script>

<template>
  <el-cascader :model-value="modelValue" :options="options" :props="cascaderProps" :placeholder="placeholder"
    :disabled="disabled" :clearable="clearable" :filterable="filterable" :show-all-levels="showAllLevels"
    :collapse-tags="multiple" :style="wrapperStyle" popper-class="con-type-selector-popper"
    @update:model-value="handleUpdate">
    <!-- 空状态插槽 -->
    <template #empty>
      <span v-if="loading" style="color: #909399;">加载中...</span>
      <span v-else style="color: #909399;">暂无合同分类</span>
    </template>
  </el-cascader>
</template>

<style lang="scss">
/* 全局样式：确保级联弹窗不被遮挡 */
.con-type-cascader-popper {
  z-index: 9999 !important;
}
</style>

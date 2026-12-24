<!-- ============ FinaSubjectCascader 费用科目级联选择 ============ -->
<!--
  业务说明：
  - 费用科目依赖「业务板块」查询，本组件封装了：按板块拉取 → 建树 → 级联选择 的完整逻辑。
  - 底层直接使用 Element Plus 的 el-cascader，数据键名固定为 id / subName / children（费用科目专用，不对外暴露覆盖）。
  - 通过 segId 驱动（单个板块，必传）：板块变化时自动清空已选并重新拉取选项。
  - 值形态：对外 v-model 恒为数组（多选场景）。父组件如需按后端契约转换为字符串（如 .join(",")），自行处理。
  使用方式：
    <FinaSubjectCascader v-model="queryParams.finaSubjectIds" :seg-id="queryParams.segId" />
    <FinaSubjectCascader v-model="queryParams.subjectIds" :seg-id="form.segId" :multiple="false" />
-->
<template>
  <el-cascader :model-value="normalizedValue" :options="options" :props="cascaderProps" :placeholder="placeholder"
    :disabled="disabled" :clearable="clearable" :filterable="filterable" :collapse-tags="collapseTags"
    :collapse-tags-tooltip="collapseTagsTooltip" :max-collapse-tags="maxCollapseTags" :show-all-levels="showAllLevels"
    :style="wrapperStyle" @update:model-value="handleChange" />
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";
import { buildTree } from "@/utils/tree";

interface Props {
  /** 绑定值（v-model），多选场景为数组 */
  modelValue?: any;
  /** 业务板块 id（必传，只能传一个）。变化即重新拉取选项并清空已选 */
  segId?: number;
  /** 是否多选，默认 true（列表查询场景） */
  multiple?: boolean;
  placeholder?: string;
  width?: string | number;
  disabled?: boolean;
  clearable?: boolean;
  filterable?: boolean;
  /** 是否允许选中任意一级（false 只能选叶子） */
  checkStrictly?: boolean;
  /** 是否返回完整路径（false 只返回选中节点的值） */
  emitPath?: boolean;
  collapseTags?: boolean;
  collapseTagsTooltip?: boolean;
  maxCollapseTags?: number;
  showAllLevels?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  segId: undefined,
  multiple: true,
  placeholder: "请选择费用科目",
  width: "100%",
  disabled: false,
  clearable: true,
  filterable: true,
  checkStrictly: false,
  emitPath: false,
  collapseTags: true,
  collapseTagsTooltip: true,
  maxCollapseTags: 1,
  showAllLevels: false,
});

const emit = defineEmits<{
  (e: "update:modelValue", val: any): void;
  (e: "change", val: any): void;
}>();

// ---------- 选项状态 ----------
const options = ref<any[]>([]);
let reqSeq = 0;

// el-cascader 的 props 配置（费用科目字段固定，硬编码）
const cascaderProps = computed(() => ({
  value: "id",
  label: "subName",
  children: "children",
  multiple: props.multiple,
  emitPath: props.emitPath,
  checkStrictly: props.checkStrictly,
}));

const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// 多选模式下保证传入 el-cascader 的值为数组，避免父组件传空字符串/undefined 时异常
const normalizedValue = computed(() => {
  if (props.multiple) {
    return Array.isArray(props.modelValue) ? props.modelValue : [];
  }
  return props.modelValue ?? "";
});

const handleChange = (val: any) => {
  emit("update:modelValue", val);
  emit("change", val);
};

// ---------- 选项加载 ----------
const fetchOptions = async (segId: number) => {
  const seq = ++reqSeq;
  try {
    const res = await dictionaryApi.getFinaSubjectList({ segId });
    if (seq !== reqSeq) return; // 丢弃过期请求
    if (res.code === 200) {
      options.value = buildTree(res.data || []) || [];
    }
  } catch (error) {
    console.error("获取费用科目失败:", error);
  }
};

// 板块变化时清空已选，避免选中已不存在的选项
const resetValue = () => {
  emit("update:modelValue", props.multiple ? [] : "");
};

// 板块变化时清空并重新拉取；segId 为空时清空选项、不发请求
let isFirst = true;
watch(
  () => props.segId,
  (segId) => {
    if (!isFirst) resetValue();
    isFirst = false;

    if (segId === undefined || segId === null || (segId as any) === "") {
      options.value = [];
      return;
    }
    fetchOptions(segId);
  },
  { immediate: true },
);
</script>
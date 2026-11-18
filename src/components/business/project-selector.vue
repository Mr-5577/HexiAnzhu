<!--
  项目选择器（板块-公司-项目 三级树）
  职责：展示项目下拉。
  - linkSeg=false（默认）：展示全部项目；
  - linkSeg=true：只展示 segIds 指定板块下的项目，未传 segIds 则不展示。
-->
<template>
  <el-cascader :model-value="modelValue" :options="options" :props="cascaderProps" :placeholder="placeholder"
    :disabled="disabled" :clearable="clearable" :filterable="filterable" :show-all-levels="showAllLevels"
    :collapse-tags="multiple ? collapseTags : false" :collapse-tags-tooltip="multiple ? collapseTagsTooltip : false"
    :style="wrapperStyle" popper-class="con-type-selector-popper" @update:model-value="handleUpdate">
    <template #empty>
      <span v-if="loading" style="color: #909399;">加载中...</span>
      <span v-else style="color: #909399;">暂无项目数据</span>
    </template>
  </el-cascader>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { projectAreaApi } from "@/api/cost/master-data/project-area-api";

interface Props {
  /** 选中值：单选时 string|number，多选时数组 */
  modelValue?: string | number | (string | number)[];
  /** 占位符文字 */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否可清空 */
  clearable?: boolean;
  /** 是否可搜索 */
  filterable?: boolean;
  /** 是否显示完整路径 */
  showAllLevels?: boolean;
  /** 宽度 */
  width?: string | number;
  /** 是否多选 */
  multiple?: boolean;
  /** 多选时是否折叠 tag */
  collapseTags?: boolean;
  /** 多选折叠时是否悬浮显示全部 */
  collapseTagsTooltip?: boolean;
  /** 是否关联板块：false(默认)不关联、展示全部；true 时只展示 segIds 指定板块下的项目 */
  linkSeg?: boolean;
  /** 业务板块 id，支持单个或数组；仅 linkSeg=true 时生效 */
  segIds?: string | number | (string | number)[];
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  placeholder: "请选择项目",
  disabled: false,
  clearable: true,
  filterable: true,
  showAllLevels: false,
  width: "180px",
  multiple: false,
  collapseTags: true,
  collapseTagsTooltip: true,
  linkSeg: false,
  segIds: undefined,
});

const emit = defineEmits<{
  (e: "update:modelValue", value: any): void;
  (e: "change", value: any): void;
}>();

/** 接口返回的全量项目树（板块-公司-项目），只加载一次 */
const allOptions = ref<any[]>([]);
const loading = ref(false);

const cascaderProps = computed(() => ({
  expandTrigger: "click" as const,
  emitPath: false,
  checkStrictly: false,
  value: "orgId",
  label: "orgName",
  children: "children",
  multiple: props.multiple,
}));

/** 展示的项目树：不关联则全量；关联则按首层 orgId 过滤，未传板块则为空 */
const options = computed(() => {
  if (!props.linkSeg) return allOptions.value;
  const val = props.segIds;
  if (val === undefined || val === null || val === "") return [];
  const ids = (Array.isArray(val) ? val : [val]).map(Number);
  return allOptions.value.filter((node: any) => ids.includes(Number(node.orgId)));
});

const loadOptions = async () => {
  loading.value = true;
  try {
    // const res = await largeScreenApi.getProjList(); // 扁平结构数据
    // const res = await projectAreaApi.getMguProjList(); // 公司-项目 结构数据
    const res = await projectAreaApi.getSegMguProjList(); // 板块-公司-项目 结构数据
    if (res.code === 200) allOptions.value = res.data || [];
  } catch (e) {
    console.error("获取项目列表失败:", e);
  } finally {
    loading.value = false;
  }
};

onMounted(loadOptions);

const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

const handleUpdate = (value: any) => {
  emit("update:modelValue", value);
  emit("change", value);
};
</script>
<style lang="scss">
/* 全局样式：确保级联弹窗不被遮挡 */
.con-type-cascader-popper {
  z-index: 9999 !important;
}
</style>

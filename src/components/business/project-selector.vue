<!-- 板块-公司-项目 树形结构数据通用组件 -->
<template>
  <el-cascader :model-value="modelValue" :options="options" :props="cascaderProps" :placeholder="placeholder"
    :disabled="disabled" :clearable="clearable" :filterable="filterable" :show-all-levels="showAllLevels"
    :collapse-tags="multiple ? collapseTags : false" :collapse-tags-tooltip="multiple ? collapseTagsTooltip : false"
    :style="wrapperStyle" popper-class="con-type-selector-popper" @update:model-value="handleUpdate">
    <template #empty>
      <span v-if="loading" style="color: #909399;">加载中...</span>
      <span v-else style="color: #909399;">暂无项目，请检查权限</span>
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
});

const emit = defineEmits<{
  (e: "update:modelValue", value: any): void;
  (e: "change", value: any): void;
}>();

const options = ref<any[]>([]);
const loading = ref(false);

// ✅ 根据 multiple 动态生成 props
const cascaderProps = computed(() => ({
  expandTrigger: "hover" as const,
  emitPath: false,
  checkStrictly: false,
  value: "orgId",
  label: "orgName",
  children: "children",
  multiple: props.multiple,   // 👈 关键
}));

const loadOptions = async () => {
  if (options.value.length > 0) return;
  loading.value = true;
  try {
    // const res = await largeScreenApi.getProjList(); // 扁平结构数据
    // const res = await projectAreaApi.getMguProjList(); // 公司-项目 结构数据
    const res = await projectAreaApi.getSegMguProjList(); // 板块-公司-项目 结构数据
    if (res.code === 200) options.value = res.data || [];
  } catch (e) {
    console.error("获取项目列表失败:", e);
    options.value = [];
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
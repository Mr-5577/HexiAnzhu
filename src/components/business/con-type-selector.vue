<script lang="ts">
export default {
  name: 'ConTypeSelector',
  inheritAttrs: false
}
</script>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { useMDStore } from "@/stores/md-store";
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
  /** 业务板块 */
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
  segIds: undefined,
});

// Emits定义
const emit = defineEmits<{
  (e: "update:modelValue", value: string | number | (string | number)[]): void;
  (e: "change", value: string | number | (string | number)[]): void;
}>();

// 初始化store
const mdStore = useMDStore();
// 级联选项数据
const options = ref<any[]>([]);
// 加载状态
const loading = ref(false);

/**
 * 级联组件核心配置
 * 👇 这里设置显示的名称字段，必须和接口返回的字段名一致
 */
const cascaderProps = computed(() => ({
  expandTrigger: "click" as const,
  emitPath: false,       // 只返回最后一级的值，不需要完整路径数组
  checkStrictly: false,  // 只能选最后一级，不允许选父节点
  value: "id",           // 值字段（提交用）
  label: "conTypeName",  // ✅ 显示名称字段（就是你接口里的分类名称字段）
  children: "children",  // 子节点字段
  multiple: props.multiple
}));

// 加载分类数据
const loadOptions = async () => {
  // 已有数据则不重复请求
  // if (options.value.length > 0) return;

  // 判断传入的segIds是否为空，是否是数组，空数组或者是空字符串则不传
  let querySegIds = []
  if (!props.segIds || (Array.isArray(props.segIds) && props.segIds.length === 0)) {
    querySegIds = [];
  } else {
    querySegIds = Array.isArray(props.segIds) ? props.segIds : [props.segIds];
  }
  // 请求接口
  loading.value = true;
  try {
    // 直接调用公共函数，接口已返回树形结构数据，无需二次处理
    // const data = await mdStore.getConTypeTree(querySegIds);
    // options.value = data || [];
    const res = await conTypeApi.getConTypeList({ segIdList: querySegIds });
    if (res.code === 200) {
      options.value = buildTree(res.data || []);
    }
  } catch (error) {
    console.error("加载合同分类失败:", error);
    options.value = [];
  } finally {
    loading.value = false;
  }
};

// 宽度样式计算
const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// 处理值变化
const handleUpdate = (value: string | number | (string | number)[]) => {
  emit("update:modelValue", value);
  emit("change", value);
};

// watch(
//   () => props.segIds,
//   () => {
//     loadOptions();
//   },
//   { immediate: true, deep: true },
// );

// 组件挂载时自动加载数据
onMounted(() => {
  loadOptions();
});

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
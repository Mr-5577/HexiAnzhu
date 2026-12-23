<!-- ============ EnumSelect 枚举下拉 ============ -->
<!-- 统一封装基于枚举数组的 el-select，支持单选/多选 -->
<template>
  <el-select :model-value="modelValue" :placeholder="placeholder" :disabled="disabled" :multiple="multiple"
    :clearable="clearable" :collapse-tags="multiple" :collapse-tags-tooltip="multiple" :filterable="filterable"
    @update:model-value="handleChange" :style="wrapperStyle">
    <!-- 选项disabled需要考虑常量下拉是否禁用或者数据字典是否启用 -->
    <el-option v-for="item in options" :key="item[valueKey]" :label="item[labelKey]" :value="item[valueKey]"
      :disabled="item.disabled || item.isEnabled === false" />
  </el-select>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Option {
  value?: any;
  label?: string;
  [key: string]: any;
}
interface Props {
  modelValue?: any;
  options: readonly Option[];
  placeholder?: string;
  disabled?: boolean;
  multiple?: boolean;
  clearable?: boolean;
  filterable?: boolean;
  /** 组件宽度 */
  width?: string | number;
  /** 数据 value 字段名 */
  valueKey?: string;
  /** 数据 label 字段名 */
  labelKey?: string;
}
const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  options: () => [],
  placeholder: "请选择",
  disabled: false,
  multiple: false,
  clearable: true,
  filterable: true,
  width: "100%",
  valueKey: "value",
  labelKey: "label",
});
const emit = defineEmits<{
  (e: "update:modelValue", val: any): void;
  (e: "change", val: any): void;
}>();
const handleChange = (val: any) => {
  emit("update:modelValue", val);
  emit("change", val);
};
// 宽度样式计算
const wrapperStyle = computed(() => ({
  width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));
</script>
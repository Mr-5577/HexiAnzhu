<!-- 业务板块 通用组件 -->
<template>
    <el-select v-bind="$attrs" :model-value="modelValue" :placeholder="placeholder" :disabled="disabled"
        :clearable="clearable" :filterable="filterable" :multiple="multiple"
        :collapse-tags="multiple ? collapseTags : false" :collapse-tags-tooltip="multiple ? collapseTagsTooltip : false"
        :loading="loading" :style="wrapperStyle" @update:model-value="handleUpdate">
        <el-option v-for="item in options" :key="item.id" :label="item.segName" :value="item.id" />
    </el-select>
</template>
<script lang="ts">
export default {
    name: "SegmentSelector",
    inheritAttrs: false,
};
</script>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { dictionaryApi } from "@/api/cost/master-data/dictionary-api";

// ==================== Props ====================
interface Props {
    /** 选中值（支持 v-model 双向绑定；多选时为数组） */
    modelValue?: string | number | (string | number)[] | undefined;
    /** 占位提示文本 */
    placeholder?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 是否可清空 */
    clearable?: boolean;
    /** 是否可搜索 */
    filterable?: boolean;
    /** 是否多选 */
    multiple?: boolean;
    /** 多选时是否折叠 tag（超出显示 +N） */
    collapseTags?: boolean;
    /** 多选折叠时是否悬浮显示全部 */
    collapseTagsTooltip?: boolean;
    /** 组件宽度 */
    width?: string | number;
    /** 是否按权限过滤业务板块（透传给接口） */
    isAuth?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: undefined,
    placeholder: "请选择业务板块",
    disabled: false,
    clearable: true,
    filterable: false,
    multiple: false,
    collapseTags: true,
    collapseTagsTooltip: true,
    width: "220px",
    isAuth: false,
});

// ==================== Emits ====================
const emit = defineEmits<{
    (e: "update:modelValue", value: any): void;
    (e: "change", value: any): void;
    (e: "loaded", list: any[]): void;
}>();

// ==================== 状态 ====================
const options = ref<any[]>([]);
const loading = ref(false);

// ==================== 核心配置（字段映射，按需修改） ====================
// 显示名称字段：item.segName
// 值字段：item.id
// 接口：dictionaryApi.getsegmentList({ isAuth })

// ==================== 加载数据 ====================
const loadOptions = async () => {
    loading.value = true;
    try {
        const res = await dictionaryApi.getsegmentList({ isAuth: props.isAuth });
        if (res.code === 200) {
            options.value = res.data || [];
            emit("loaded", options.value);
        } else {
            options.value = [];
        }
    } catch (error) {
        console.error("获取业务板块列表失败:", error);
        options.value = [];
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    loadOptions();
});

// isAuth 变化时重新拉取
watch(
    () => props.isAuth,
    () => {
        options.value = [];
        loadOptions();
    }
);

// ==================== 宽度样式 ====================
const wrapperStyle = computed(() => ({
    width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// ==================== 值变化 ====================
const handleUpdate = (value: any) => {
    emit("update:modelValue", value);
    emit("change", value);
};

// ==================== 暴露方法（父组件可通过 ref 调用刷新） ====================
defineExpose({
    reload: loadOptions,
    getOptions: () => options.value,
});
</script>

<!--
  EmpCascader 人员选择级联组件

  功能：
    1. 拉取人员树（组织 + 人员）并渲染为 el-cascader，仅人员节点可选
    2. 通过 isIncludeLeave 控制是否查询离职人员
    3. 支持 v-model、change 事件、清空、搜索、手动刷新

  用法：
    <EmpCascader v-model="createId" :is-include-leave="true" @change="onChange" />
-->
<template>
    <el-cascader ref="cascaderRef" v-model="innerValue" :options="empTreeData" :loading="loading"
        :show-all-levels="false" :props="cascaderProps" :placeholder="placeholder" :clearable="clearable"
        :filterable="filterable" :style="wrapperStyle" @change="handleChange" />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { roleApi } from "@/api/system/role-api.ts";

defineOptions({ name: "emp-cascader" });

const props = defineProps({
    // 当前选中值（v-model），开启 emitPath: false 后为人员节点的 orgId
    modelValue: {
        type: [String, Number],
        default: undefined
    },
    // 是否包含离职人员，变化时会重新请求树数据
    isIncludeLeave: {
        type: Boolean,
        default: false
    },
    // 输入框占位提示
    placeholder: {
        type: String,
        default: '请选择'
    },
    // 组件宽度，支持数字（按 px 处理）或字符串（如 '200px'、'50%'）
    width: {
        type: [String, Number],
        default: '100%'
    },
    // 是否可清空
    clearable: {
        type: Boolean,
        default: true
    },
    // 是否可搜索
    filterable: {
        type: Boolean,
        default: true
    }
})

// update:modelValue 用于 v-model 双向绑定；change 透传选中值给父组件
const emit = defineEmits(['update:modelValue', 'change'])

const cascaderRef = ref()      // el-cascader 实例引用
const empTreeData = ref([])    // 人员树数据
const loading = ref(false)     // 加载状态

// v-model 双向绑定：读取父组件传入值，选中时回传 update:modelValue
const innerValue = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

// 统一宽度格式：数字按 px 处理，字符串原样使用
const wrapperStyle = computed(() => ({
    width: typeof props.width === "number" ? `${props.width}px` : props.width,
}));

// 级联配置：
//   emitPath: false      —— v-model 只返回最后一级的值（人员 orgId），而非完整路径数组
//   checkStrictly: false —— 只能选择叶子节点（人员），不能选中间的组织节点
//   leaf                 —— 通过 dataType === 0 标识人员为叶子节点，组织节点可继续展开
const cascaderProps = {
    expandTrigger: 'click',
    emitPath: false,
    checkStrictly: false,
    value: 'orgId',
    label: 'orgName',
    children: 'children',
    leaf: (data) => data.dataType === 0 // dataType: 0 表示人员
}

// 获取人员树数据，isIncludeLeave 由父组件 prop 决定
const getEmpTreeData = async () => {
    loading.value = true
    try {
        const res = await roleApi.getEmpTree({
            isIncludeLeave: props.isIncludeLeave
        })
        if (res.code === 200) {
            empTreeData.value = res.data || []
        }
    } finally {
        loading.value = false
    }
}

// 选中值变化时透传给父组件（父组件可通过 @change 处理）
const handleChange = (val) => {
    emit('change', val)
}

// isIncludeLeave 变化时重新拉取数据，并清空已选值
// （避免原选中的人员因被过滤掉而在新树中找不到，导致显示异常）
watch(
    () => props.isIncludeLeave,
    () => {
        innerValue.value = undefined
        getEmpTreeData()
    }
)

// 挂载时首次加载树数据
onMounted(() => {
    getEmpTreeData()
})

// 暴露给父组件：
defineExpose({
    getEmpTreeData,
    refresh: getEmpTreeData,
    cascaderRef
})
</script>